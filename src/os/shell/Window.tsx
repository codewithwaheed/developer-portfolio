'use client';

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { animate, motion, useDragControls, useMotionValue, useReducedMotion } from 'motion/react';
import {
  IconArrowsDiagonal,
  IconArrowsDiagonalMinimize2,
  IconMinus,
  IconX,
} from '@tabler/icons-react';
import { MIN_SIZE, useOS, windowRect, type Rect } from '../store';
import { play } from '@/sound/sound';
import { appMeta, type AppId } from '../apps/registry';
import { AppGlyph } from '../apps/icons';

const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 } as const;
const SETTLE = { type: 'spring', stiffness: 300, damping: 30 } as const;
const Z_BASE = 10;

/** Which sides a resize handle moves. The top edge is the title bar, so it only drags. */
const HANDLES = [
  { key: 'e', cls: 'top-3 -right-1 bottom-3 w-2.5 cursor-ew-resize' },
  { key: 'w', cls: 'top-3 bottom-3 -left-1 w-2.5 cursor-ew-resize' },
  { key: 's', cls: 'right-4 -bottom-1 left-4 h-2.5 cursor-ns-resize' },
  { key: 'se', cls: '-right-1 -bottom-1 size-5 cursor-nwse-resize' },
  { key: 'sw', cls: '-bottom-1 -left-1 size-5 cursor-nesw-resize' },
] as const;
type HandleKey = (typeof HANDLES)[number]['key'];

/** The rectangle after dragging `handle` by (dx, dy), never below the minimum size. */
export function resizeRect(from: Rect, handle: HandleKey, dx: number, dy: number): Rect {
  const next = { ...from };
  if (handle.includes('e')) next.w = Math.max(MIN_SIZE.w, from.w + dx);
  if (handle.includes('w')) {
    next.w = Math.max(MIN_SIZE.w, from.w - dx);
    next.x = from.x + from.w - next.w;
  }
  if (handle.includes('s')) next.h = Math.max(MIN_SIZE.h, from.h + dy);
  return next;
}

export function Window({ id, children }: { id: AppId; children: ReactNode }) {
  const live = useOS((s) => s.windows.find((w) => w.id === id));
  // Keep the last known state so AnimatePresence can play the exit animation
  // after the window has left the store.
  const last = useRef(live);
  if (live) last.current = live;
  const win = live ?? last.current;
  const closing = !live;
  const focused = useOS((s) => s.focused === id);
  const viewport = useOS((s) => s.viewport);
  const { focusApp, closeApp, minimizeApp, moveWindow, resizeWindow, toggleMaximize } =
    useOS.getState();

  const reduce = useReducedMotion();
  const drag = useDragControls();
  const ref = useRef<HTMLDivElement>(null);
  const meta = appMeta[id];
  const rect = win ? windowRect(win, viewport) : { x: 0, y: 0, ...meta.defaultSize };
  const { x: wx, y: wy, w: width, h: height } = rect;
  const x = useMotionValue(wx);
  const y = useMotionValue(wy);
  const w = useMotionValue(width);
  const h = useMotionValue(height);
  const maximized = win?.maximized ?? false;

  // Follow the store's rectangle (agent moves, viewport re-clamps, resize, maximise).
  useEffect(() => {
    const t = reduce ? { duration: 0 } : SETTLE;
    const running = [
      animate(x, wx, t),
      animate(y, wy, t),
      animate(w, width, t),
      animate(h, height, t),
    ];
    return () => running.forEach((a) => a.stop());
  }, [wx, wy, width, height, reduce, x, y, w, h]);

  const resize = useRef<{ handle: HandleKey; px: number; py: number; from: Rect } | null>(null);

  useEffect(() => {
    play(closing ? 'close' : 'open');
  }, [closing]);

  // Move keyboard focus into the window when it becomes the focused one,
  // unless the visitor is typing in the agent bar (the agent opened it).
  useEffect(() => {
    if (!focused || win?.minimized) return;
    if (document.activeElement?.closest('[data-agent-bar]')) return;
    ref.current?.focus({ preventScroll: true });
  }, [focused, win?.minimized]);

  if (!win) return null;

  const onDragEnd = () => {
    moveWindow(id, x.get(), y.get());
    const next = useOS.getState().windows.find((w) => w.id === id);
    if (next) {
      animate(x, next.x, SETTLE);
      animate(y, next.y, SETTLE);
    }
  };

  const resizeHandlers = (handle: HandleKey) => ({
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      focusApp(id);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const from = { x: x.get(), y: y.get(), w: w.get(), h: h.get() };
      resize.current = { handle, px: e.clientX, py: e.clientY, from };
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const r = resize.current;
      if (!r) return;
      const next = resizeRect(r.from, r.handle, e.clientX - r.px, e.clientY - r.py);
      x.set(next.x);
      w.set(next.w);
      h.set(next.h);
    },
    onLostPointerCapture: () => {
      if (!resize.current) return;
      resize.current = null;
      resizeWindow(id, { x: x.get(), y: y.get(), w: w.get(), h: h.get() });
    },
  });

  // Genie target: shrink towards the dock at the bottom centre.
  const toDock = {
    x: viewport.w / 2 - (wx + width / 2),
    y: viewport.h - 36 - (wy + height / 2),
  };

  return (
    <motion.div
      drag
      dragControls={drag}
      dragListener={false}
      dragMomentum={false}
      onDragEnd={onDragEnd}
      style={{
        x,
        y,
        zIndex: Z_BASE + win.z,
        width: w,
        height: h,
        // A minimised or closing window must not block clicks underneath.
        pointerEvents: win.minimized || closing ? 'none' : undefined,
      }}
      className="absolute top-0 left-0"
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-label={meta.title}
        aria-hidden={win.minimized || closing || undefined}
        inert={win.minimized || closing}
        tabIndex={-1}
        data-window={id}
        data-focused={focused}
        onPointerDown={() => focusApp(id)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            closeApp(id);
          }
        }}
        initial={reduce ? false : { opacity: 0, scale: 0.94, y: 14 }}
        animate={
          win.minimized
            ? { opacity: 0, scale: 0.16, x: toDock.x, y: toDock.y }
            : { opacity: 1, scale: 1, x: 0, y: 0 }
        }
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
        transition={reduce ? { duration: 0 } : SPRING}
        className="glass flex h-full w-full flex-col overflow-hidden rounded-[18px] outline-none"
        style={{
          pointerEvents: win.minimized || closing ? 'none' : 'auto',
          boxShadow: focused ? 'var(--glass-shadow-focus)' : undefined,
        }}
      >
        <div
          onPointerDown={(e) => !maximized && drag.start(e)}
          onDoubleClick={() => toggleMaximize(id)}
          className={`flex h-11 shrink-0 touch-none items-center gap-2.5 pr-2.5 pl-3.5 select-none ${
            maximized ? '' : 'cursor-grab active:cursor-grabbing'
          }`}
        >
          <AppGlyph id={id} className="size-[18px]" />
          <h2
            className={`flex-1 truncate text-[13px] font-medium tracking-[-0.005em] transition-colors ${
              focused ? 'text-[var(--fg)]' : 'text-[var(--fg-faint)]'
            }`}
          >
            {meta.title}
          </h2>
          <div
            className="flex items-center gap-1.5"
            onPointerDown={(e) => {
              e.stopPropagation();
              focusApp(id);
            }}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={`Minimize ${meta.title}`}
              className="win-control"
              data-kind="minimize"
              onClick={() => {
                play('click');
                minimizeApp(id);
              }}
            >
              <IconMinus size={13} stroke={2.2} />
            </button>
            <button
              type="button"
              aria-label={`${maximized ? 'Restore' : 'Maximize'} ${meta.title}`}
              className="win-control"
              data-kind="maximize"
              onClick={() => {
                play('click');
                toggleMaximize(id);
              }}
            >
              {maximized ? (
                <IconArrowsDiagonalMinimize2 size={13} stroke={2.2} />
              ) : (
                <IconArrowsDiagonal size={13} stroke={2.2} />
              )}
            </button>
            <button
              type="button"
              aria-label={`Close ${meta.title}`}
              className="win-control"
              data-kind="close"
              onClick={() => closeApp(id)}
            >
              <IconX size={13} stroke={2.2} />
            </button>
          </div>
        </div>
        <div className="mx-1.5 mb-1.5 min-h-0 flex-1 overflow-auto rounded-[13px] bg-[var(--surface)]">
          {children}
        </div>
      </motion.div>
      {/* Pointer-only; the keyboard route is the Maximize button and the Window menu. */}
      {!maximized &&
        !win.minimized &&
        !closing &&
        HANDLES.map((edge) => (
          <div
            key={edge.key}
            aria-hidden
            data-resize={edge.key}
            className={`absolute touch-none ${edge.cls}`}
            {...resizeHandlers(edge.key)}
          />
        ))}
    </motion.div>
  );
}
