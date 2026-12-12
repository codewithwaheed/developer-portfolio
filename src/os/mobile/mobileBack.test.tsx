import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AgentOS } from '../shell/AgentOS';
import { resetOS, useOS } from '../store';
import { resetAgent } from '@/agent/agentStore';
import type { PortfolioContent } from '@/content/types';

const content: PortfolioContent = {
  about: { html: '<p>hi</p>', skills: [], photo: '/me.jpg' },
  jobs: [],
  projects: [],
  posts: [],
};

const state = () => useOS.getState();
const openIds = () => state().windows.map((w) => w.id);

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('agentos.booted', 'true');
  window.localStorage.setItem('agentos.autoIntro', 'false');
  window.history.replaceState(null, '', '/');
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query === '(max-width: 767px)',
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        onchange: null,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
});
afterEach(() => {
  cleanup();
  resetOS();
  resetAgent();
  vi.unstubAllGlobals();
});

async function wake() {
  render(<AgentOS content={content} />);
  fireEvent.keyDown(await screen.findByRole('dialog', { name: 'Lock screen' }), { key: 'Enter' });
}

/** What the browser does on a system back gesture: move back one entry, then fire popstate. */
const systemBack = () => act(() => window.dispatchEvent(new PopStateEvent('popstate')));

describe('phone back gestures', () => {
  it('the system back gesture closes the open app instead of leaving the site', async () => {
    await wake();
    const before = window.history.length;
    act(() => state().openApp('experience'));
    expect(window.history.length).toBe(before + 1);
    systemBack();
    expect(openIds()).toEqual([]);
  });

  it('steps out of a project detail first, then closes projects', async () => {
    await wake();
    act(() => state().openApp('projects'));
    act(() => state().openProject('p1'));
    systemBack();
    expect(openIds()).toEqual(['projects']);
    expect(state().openProjectId).toBeUndefined();
    systemBack();
    expect(openIds()).toEqual([]);
  });

  it('steps out of a blog post first, then closes pensieve', async () => {
    await wake();
    act(() => state().openApp('pensieve'));
    act(() => state().openPost('some-post'));
    systemBack();
    expect(openIds()).toEqual(['pensieve']);
    expect(state().openPostSlug).toBeUndefined();
    systemBack();
    expect(openIds()).toEqual([]);
  });

  it('swiping in from either edge steps back', async () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => systemBack());
    await wake();
    for (const side of ['left', 'right'] as const) {
      act(() => state().openApp('experience'));
      const strip = document.querySelector(`[data-edge-swipe="${side}"]`)!;
      const from = side === 'left' ? 2 : window.innerWidth - 2;
      const to = side === 'left' ? from + 300 : from - 300;
      fireEvent.pointerDown(strip, {
        pointerId: 1,
        pointerType: 'touch',
        clientX: from,
        clientY: 300,
      });
      fireEvent.pointerMove(strip, {
        pointerId: 1,
        pointerType: 'touch',
        clientX: to,
        clientY: 305,
      });
      fireEvent.pointerUp(strip, { pointerId: 1, pointerType: 'touch', clientX: to, clientY: 305 });
      await waitFor(() => expect(openIds()).toEqual([]));
    }
    expect(back).toHaveBeenCalledTimes(2);
  });

  it('a short drag from the edge does nothing', async () => {
    await wake();
    act(() => state().openApp('experience'));
    const strip = document.querySelector('[data-edge-swipe="left"]')!;
    fireEvent.pointerDown(strip, {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 2,
      clientY: 300,
      timeStamp: 0,
    });
    fireEvent.pointerUp(strip, {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 30,
      clientY: 300,
      timeStamp: 500,
    });
    await new Promise((r) => setTimeout(r, 300));
    expect(openIds()).toEqual(['experience']);
  });

  it("counts Safari's own edge swipe once, not twice", async () => {
    const back = vi.spyOn(window.history, 'back');
    await wake();
    act(() => state().openApp('projects'));
    act(() => state().openProject('p1'));
    const strip = document.querySelector('[data-edge-swipe="left"]')!;
    fireEvent.pointerDown(strip, { pointerId: 1, pointerType: 'touch', clientX: 2, clientY: 300 });
    // Safari runs its own back for the same swipe while the finger is down.
    systemBack();
    fireEvent.pointerUp(strip, { pointerId: 1, pointerType: 'touch', clientX: 302, clientY: 305 });
    await new Promise((r) => setTimeout(r, 300));
    expect(back).not.toHaveBeenCalled();
    expect(openIds()).toEqual(['projects']);
  });
});
