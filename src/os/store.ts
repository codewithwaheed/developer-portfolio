import { create } from 'zustand';
import type { ProjectTag } from '@/content/types';
import { appMeta, type AppId } from './apps/registry';
import { tileLayout } from './tile';

export interface WindowState {
  id: AppId;
  x: number;
  y: number;
  z: number;
  minimized: boolean;
  /** Size override; the app's default size when absent. */
  w?: number;
  h?: number;
  /** Fills the space between the menu bar and the prompt; x/y/w/h keep the size to restore. */
  maximized?: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProjectFilter {
  tag?: ProjectTag;
  company?: string;
}

export interface OSState {
  windows: WindowState[];
  focused: AppId | null;
  viewport: { w: number; h: number };
  projectFilter: ProjectFilter;
  openProjectId?: string;
  openPostSlug?: string;
}

export interface OSActions {
  openApp(id: AppId, opts?: { x?: number; y?: number; w?: number; h?: number }): void;
  closeApp(id: AppId): void;
  focusApp(id: AppId): void;
  minimizeApp(id: AppId): void;
  moveWindow(id: AppId, x: number, y: number): void;
  resizeWindow(id: AppId, rect: Rect): void;
  toggleMaximize(id: AppId): void;
  minimizeAll(): void;
  /** Spread every open window out side by side. */
  tidyWindows(): void;
  setViewport(w: number, h: number): void;
  setProjectFilter(f: ProjectFilter): void;
  openProject(id: string): void;
  closeProject(): void;
  openPost(slug: string): void;
  closePost(): void;
}

const MENU_BAR = 28;
const MIN_VISIBLE_X = 120;
const MIN_VISIBLE_Y = 40;
const EDGE = 8;
/** Prompt bar and dock. A maximised window stops above them and the suggestions. */
const BOTTOM_CHROME = 164;
/** The suggestion row above the prompt. */
const CHIPS = 40;
/** Where the first window opens. */
const FIRST_Y = 60;
const MIN_READABLE_H = 400;
export const MIN_SIZE = { w: 320, h: 240 };

const initialState = (): OSState => ({
  windows: [],
  focused: null,
  viewport: { w: 1280, h: 800 },
  projectFilter: {},
});

const topZ = (windows: WindowState[]) => windows.reduce((m, w) => Math.max(m, w.z), 0);

function topVisible(windows: WindowState[]): AppId | null {
  let best: WindowState | null = null;
  for (const w of windows) {
    if (!w.minimized && (!best || w.z > best.z)) best = w;
  }
  return best ? best.id : null;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

function clampPos(id: AppId, x: number, y: number, viewport: { w: number; h: number }, w?: number) {
  const width = w ?? appMeta[id].defaultSize.w;
  return {
    x: clamp(x, MIN_VISIBLE_X - width, viewport.w - MIN_VISIBLE_X),
    y: clamp(y, MENU_BAR, viewport.h - MIN_VISIBLE_Y),
  };
}

/** Where a maximised window goes. */
export function maximizedRect(viewport: { w: number; h: number }): Rect {
  const y = MENU_BAR + EDGE;
  return {
    x: EDGE,
    y,
    w: Math.max(MIN_SIZE.w, viewport.w - 2 * EDGE),
    h: Math.max(MIN_SIZE.h, viewport.h - y - BOTTOM_CHROME - CHIPS),
  };
}

/** The rectangle a window is drawn at: its own, or the maximised one. */
export function windowRect(win: WindowState, viewport: { w: number; h: number }): Rect {
  if (win.maximized) return maximizedRect(viewport);
  const d = appMeta[win.id].defaultSize;
  return { x: win.x, y: win.y, w: win.w ?? d.w, h: win.h ?? d.h };
}

/** Default size, shrunk only when the screen is too small to show all of it. */
function fitDefault(id: AppId, viewport: { w: number; h: number }): { w?: number; h?: number } {
  const d = appMeta[id].defaultSize;
  const w = Math.max(MIN_SIZE.w, Math.min(d.w, viewport.w - 2 * EDGE));
  // Clear of the prompt and its suggestions where there is room, so the bottom edge can be grabbed.
  const clear = Math.max(MIN_READABLE_H, viewport.h - FIRST_Y - BOTTOM_CHROME - CHIPS);
  const h = Math.max(MIN_SIZE.h, Math.min(d.h, clear, viewport.h - MENU_BAR - 2 * EDGE));
  return w === d.w && h === d.h ? {} : { w, h };
}

export const useOS = create<OSState & OSActions>()((set) => ({
  ...initialState(),

  openApp: (id, opts) =>
    set((s) => {
      const z = topZ(s.windows) + 1;
      if (s.windows.some((w) => w.id === id)) {
        // Opening an app that is already open raises it, and moves it when told where.
        return {
          windows: s.windows.map((w) =>
            w.id === id
              ? {
                  ...w,
                  z,
                  minimized: false,
                  ...(opts ? { maximized: false } : {}),
                  ...(opts?.x !== undefined && opts?.y !== undefined
                    ? { x: opts.x, y: opts.y }
                    : {}),
                  ...(opts?.w !== undefined && opts?.h !== undefined
                    ? { w: opts.w, h: opts.h }
                    : {}),
                }
              : w,
          ),
          focused: id,
        };
      }
      const n = s.windows.length;
      const win: WindowState = {
        id,
        x: opts?.x ?? 80 + 28 * n,
        y: opts?.y ?? FIRST_Y + 28 * n,
        z,
        minimized: false,
        ...(opts?.w !== undefined && opts?.h !== undefined
          ? { w: opts.w, h: opts.h }
          : fitDefault(id, s.viewport)),
      };
      return { windows: [...s.windows, win], focused: id };
    }),

  closeApp: (id) =>
    set((s) => {
      const windows = s.windows.filter((w) => w.id !== id);
      return {
        windows,
        focused: s.focused === id ? topVisible(windows) : s.focused,
        // Reopening an app starts at its list, not at the item it last showed.
        ...(id === 'projects' ? { openProjectId: undefined } : {}),
        ...(id === 'pensieve' ? { openPostSlug: undefined } : {}),
      };
    }),

  focusApp: (id) =>
    set((s) => {
      if (!s.windows.some((w) => w.id === id)) return s;
      const z = topZ(s.windows) + 1;
      return {
        windows: s.windows.map((w) => (w.id === id ? { ...w, z, minimized: false } : w)),
        focused: id,
      };
    }),

  minimizeApp: (id) =>
    set((s) => {
      const windows = s.windows.map((w) => (w.id === id ? { ...w, minimized: true } : w));
      return {
        windows,
        focused: s.focused === id ? topVisible(windows) : s.focused,
      };
    }),

  moveWindow: (id, x, y) =>
    set((s) => {
      const pos = clampPos(id, x, y, s.viewport, s.windows.find((w) => w.id === id)?.w);
      return {
        windows: s.windows.map((w) => (w.id === id ? { ...w, ...pos } : w)),
      };
    }),

  resizeWindow: (id, rect) =>
    set((s) => {
      const w = Math.round(clamp(rect.w, MIN_SIZE.w, Math.max(MIN_SIZE.w, s.viewport.w)));
      const h = Math.round(
        clamp(rect.h, MIN_SIZE.h, Math.max(MIN_SIZE.h, s.viewport.h - MENU_BAR)),
      );
      const pos = clampPos(id, Math.round(rect.x), Math.round(rect.y), s.viewport, w);
      return {
        windows: s.windows.map((win) =>
          win.id === id ? { ...win, ...pos, w, h, maximized: false } : win,
        ),
      };
    }),

  toggleMaximize: (id) =>
    set((s) => ({
      windows: s.windows.map((w) =>
        w.id === id ? { ...w, maximized: !w.maximized, minimized: false } : w,
      ),
    })),

  minimizeAll: () =>
    set((s) => ({ windows: s.windows.map((w) => ({ ...w, minimized: true })), focused: null })),

  tidyWindows: () =>
    set((s) => {
      if (s.windows.length === 0) return s;
      const slots = tileLayout(
        s.windows.map((w) => w.id),
        s.viewport,
      );
      return {
        windows: s.windows.map((w) => ({
          ...w,
          ...(slots[w.id] ?? { x: 80, y: 60 }),
          minimized: false,
          maximized: false,
        })),
        focused: s.focused ?? topVisible(s.windows.map((w) => ({ ...w, minimized: false }))),
      };
    }),

  setViewport: (w, h) =>
    set((s) => {
      const viewport = { w, h };
      return {
        viewport,
        windows: s.windows.map((win) => ({
          ...win,
          ...clampPos(win.id, win.x, win.y, viewport, win.w),
        })),
      };
    }),
  setProjectFilter: (f) => set({ projectFilter: f }),
  openProject: (id) => set({ openProjectId: id }),
  closeProject: () => set({ openProjectId: undefined }),
  openPost: (slug) => set({ openPostSlug: slug }),
  closePost: () => set({ openPostSlug: undefined }),
}));

export function resetOS(): void {
  useOS.setState(initialState());
}
