'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { safeStorage } from '@/lib/safeStorage';
import { THEME_KEY, WALLPAPER_KEY, WALLPAPERS, type Wallpaper } from './themeScript';

export type Theme = 'light' | 'dark';
export type ThemeMode = Theme | 'system';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function storedTheme(): Theme | null {
  const t = safeStorage.get<unknown>(THEME_KEY, null);
  return t === 'light' || t === 'dark' ? t : null;
}

function systemTheme(): Theme {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
    ? 'dark'
    : 'light';
}

function applyTheme(t: Theme): void {
  const el = document.documentElement;
  el.dataset.theme = t;
  el.style.colorScheme = t;
}

/** Pick a theme, or go back to following the system. */
export function setThemeMode(mode: ThemeMode): void {
  safeStorage.set(THEME_KEY, mode === 'system' ? null : mode);
  applyTheme(mode === 'system' ? systemTheme() : mode);
  modeListeners.forEach((l) => l());
}

const modeListeners = new Set<() => void>();

/** What the visitor chose, as opposed to the theme it resolves to. */
export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(
    (cb) => {
      modeListeners.add(cb);
      return () => modeListeners.delete(cb);
    },
    () => storedTheme() ?? 'system',
    () => 'system' as ThemeMode,
  );
}

const isWallpaper = (w: unknown): w is Wallpaper => (WALLPAPERS as readonly unknown[]).includes(w);

export function setWallpaper(w: Wallpaper): void {
  safeStorage.set(WALLPAPER_KEY, w);
  if (w === 'aurora') delete document.documentElement.dataset.wallpaper;
  else document.documentElement.dataset.wallpaper = w;
}

export function useWallpaper(): Wallpaper {
  return useSyncExternalStore(
    (cb) => {
      const observer = new MutationObserver(cb);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-wallpaper'],
      });
      return () => observer.disconnect();
    },
    () => {
      const w = document.documentElement.dataset.wallpaper;
      return isWallpaper(w) ? w : 'aurora';
    },
    () => 'aurora' as Wallpaper,
  );
}

function getSnapshot(): Theme {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : (storedTheme() ?? systemTheme());
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mql = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null;
  const onSystem = () => {
    if (storedTheme() === null) applyTheme(systemTheme());
  };
  mql?.addEventListener('change', onSystem);
  return () => {
    observer.disconnect();
    mql?.removeEventListener('change', onSystem);
  };
}

/** Follows the system colour scheme until the visitor toggles; the choice is remembered. */
export function useTheme(): { theme: Theme; toggle(): void } {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => 'dark' as Theme);
  const toggle = useCallback(() => {
    setThemeMode(getSnapshot() === 'dark' ? 'light' : 'dark');
  }, []);
  return { theme, toggle };
}
