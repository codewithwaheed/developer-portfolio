import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetOS, useOS } from '../store';
import { MenuBar } from './MenuBar';

beforeEach(() => resetOS());
afterEach(() => cleanup());

const trigger = (name: string) => screen.getByRole('button', { name });
const item = (name: string) => screen.getByRole('menuitem', { name });

describe('<MenuBar> keyboard', () => {
  it('opens with ArrowDown, moves with arrows and wraps', async () => {
    const user = userEvent.setup();
    render(<MenuBar />);
    act(() => trigger('File').focus());
    await user.keyboard('{ArrowDown}');
    expect(item('Open me.md')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Open resume.pdf')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Open me.md')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(item('Open resume.pdf')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(useOS.getState().focused).toBe('resume');
  });

  it('left and right switch menus; Escape closes and returns focus', async () => {
    const user = userEvent.setup();
    render(<MenuBar />);
    act(() => trigger('AgentOS').focus());
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(item('Open me.md')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger('File')).toHaveFocus();
    expect(trigger('File')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('<MenuBar> Window menu', () => {
  it('lists open windows and acts on the focused one', async () => {
    const user = userEvent.setup();
    act(() => {
      useOS.getState().openApp('me');
      useOS.getState().openApp('projects');
    });
    render(<MenuBar />);
    await user.click(trigger('Window'));
    await user.click(item('me.md'));
    expect(useOS.getState().focused).toBe('me');
    await user.click(trigger('Window'));
    await user.click(item('Maximize'));
    expect(useOS.getState().windows.find((w) => w.id === 'me')?.maximized).toBe(true);
    await user.click(trigger('Window'));
    await user.click(item('Show desktop'));
    expect(useOS.getState().windows.every((w) => w.minimized)).toBe(true);
  });
});
