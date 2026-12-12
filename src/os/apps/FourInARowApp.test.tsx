import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { resetOS, useOS } from '../store';
import { FourInARowApp } from './FourInARowApp';

// Lets a test pin the agent to one column; otherwise it plays for real.
const forced = vi.hoisted(() => ({ col: null as number | null }));
vi.mock('./fourInARow', async (orig) => {
  const real = await orig<typeof import('./fourInARow')>();
  return {
    ...real,
    chooseMove: (...args: Parameters<typeof real.chooseMove>) =>
      forced.col ?? real.chooseMove(...args),
  };
});

beforeEach(() => {
  resetOS();
  window.localStorage.clear();
  forced.col = null;
});
afterEach(() => cleanup());

const pieces = (who: 'you' | 'agent') => document.querySelectorAll(`[data-piece="${who}"]`).length;

describe('FourInARowApp', () => {
  it('drops the visitor piece, then the agent answers', async () => {
    render(<FourInARowApp />);
    fireEvent.click(screen.getByRole('button', { name: 'Drop in column 4' }));
    expect(pieces('you')).toBe(1);
    expect(screen.getByText('Thinking…')).toBeInTheDocument();
    // Columns are locked while the agent plays.
    expect(screen.getByRole('button', { name: 'Drop in column 1' })).toBeDisabled();
    await waitFor(() => expect(pieces('agent')).toBe(1), { timeout: 3000 });
    expect(screen.getByRole('button', { name: 'Drop in column 1' })).toBeEnabled();
  });

  it('remembers the chosen difficulty', () => {
    render(<FourInARowApp />);
    fireEvent.click(screen.getByRole('radio', { name: 'hard' }));
    expect(screen.getByRole('radio', { name: 'hard' })).toHaveAttribute('aria-checked', 'true');
    expect(JSON.parse(window.localStorage.getItem('agentos.fourInARow')!).difficulty).toBe('hard');
  });

  it('offers the projects link after the visitor wins', async () => {
    forced.col = 6;
    render(<FourInARowApp />);
    const col1 = () => screen.getByRole('button', { name: 'Drop in column 1' });
    for (let i = 0; i < 4; i++) {
      await waitFor(() => expect(col1()).toBeEnabled(), { timeout: 3000 });
      fireEvent.click(col1());
    }
    expect(screen.getByText("You beat me. Want to see how I'm built?")).toBeInTheDocument();
    expect(screen.getByTestId('score-you')).toHaveTextContent('1');
    fireEvent.click(screen.getByRole('button', { name: "See how I'm built" }));
    expect(useOS.getState().windows.some((w) => w.id === 'projects')).toBe(true);
  }, 15000);
});
