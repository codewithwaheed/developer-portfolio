'use client';

import { useEffect, useRef } from 'react';
import { useOS, type WindowState } from '../store';

const MARK = 'agentosDepth';

/**
 * How many "back" steps the phone is away from the home screen:
 * 0 = home, 1 = an app is open, 2 = an app is showing a detail inside it.
 */
export function backDepth(
  top: WindowState | null,
  openProjectId: string | undefined,
  openPostSlug?: string,
): number {
  if (!top) return 0;
  if (top.id === 'projects' && openProjectId) return 2;
  if (top.id === 'pensieve' && openPostSlug) return 2;
  return 1;
}

/** One step back: leave the detail inside the app if there is one, otherwise close the app. */
export function stepBack(): void {
  const { windows, openProjectId, openPostSlug, closeProject, closePost, closeApp } =
    useOS.getState();
  const top = topOf(windows);
  if (!top) return;
  if (top.id === 'projects' && openProjectId) closeProject();
  else if (top.id === 'pensieve' && openPostSlug) closePost();
  else closeApp(top.id);
}

function topOf(windows: WindowState[]): WindowState | null {
  let best: WindowState | null = null;
  for (const w of windows) if (!w.minimized && (!best || w.z > best.z)) best = w;
  return best;
}

/**
 * Keeps the browser's history in step with the phone's back depth, so the system back
 * gesture (Safari's edge swipe, Android's back) steps back inside AgentOS instead of
 * leaving the site. Returns `goBack`, which every in-app back should call.
 *
 * `goBack(since)` does nothing if a system back already happened after `since` (a
 * performance.now() time): on iOS Safari one edge swipe can be both the browser's own
 * back gesture and ours, and it must only count once.
 */
export function useMobileHistory(): { goBack(since?: number): void } {
  const depth = useRef(0);
  const ignoreNextPop = useRef(false);
  const lastPop = useRef(-Infinity);

  useEffect(() => {
    const current = () => {
      const s = useOS.getState();
      return backDepth(topOf(s.windows), s.openProjectId, s.openPostSlug);
    };

    const sync = () => {
      const want = current();
      if (want > depth.current) {
        for (let d = depth.current + 1; d <= want; d++) {
          window.history.pushState({ ...(window.history.state ?? {}), [MARK]: d }, '');
        }
        depth.current = want;
      } else if (want < depth.current) {
        // Closed from inside the page (a Back button, the agent): drop our extra entries.
        const steps = depth.current - want;
        depth.current = want;
        ignoreNextPop.current = true;
        window.history.go(-steps);
      }
    };

    const onPop = () => {
      if (ignoreNextPop.current) {
        ignoreNextPop.current = false;
        return;
      }
      lastPop.current = performance.now();
      if (depth.current === 0) return;
      // The browser already moved back one entry; mirror it without touching history again.
      depth.current -= 1;
      stepBack();
    };

    sync();
    window.addEventListener('popstate', onPop);
    const off = useOS.subscribe((s, prev) => {
      if (
        s.windows !== prev.windows ||
        s.openProjectId !== prev.openProjectId ||
        s.openPostSlug !== prev.openPostSlug
      )
        sync();
    });
    return () => {
      window.removeEventListener('popstate', onPop);
      off();
    };
  }, []);

  return {
    goBack(since = -Infinity) {
      if (lastPop.current > since) return;
      if (depth.current > 0) window.history.back();
      else stepBack();
    },
  };
}
