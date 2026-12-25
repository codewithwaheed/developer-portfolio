import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Post } from '@/content/types';
import { siteConfig } from '@/config/site';
import { resetOS, useOS } from '../store';
import { PensieveApp } from './PensieveApp';
import { ContactApp } from './ContactApp';
import { SettingsApp } from './SettingsApp';
import { ConsultApp } from './ConsultApp';

const post = (slug: string): Post => ({
  slug,
  title: `T-${slug}`,
  description: 'd',
  date: '2024-01-01',
  tags: [],
  html: `<p>body-${slug}</p>`,
});

beforeEach(() => resetOS());
afterEach(() => cleanup());

describe('utility apps', () => {
  it('pensieve syncs selection with openPostSlug', () => {
    render(<PensieveApp posts={[post('a'), post('b')]} />);
    expect(screen.getByText('body-a')).toBeInTheDocument();
    act(() => useOS.getState().openPost('b'));
    expect(screen.getByText('body-b')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /T-a/ }));
    expect(useOS.getState().openPostSlug).toBe('a');
  });

  it('contact leads with LinkedIn and email, with safe links', () => {
    render(<ContactApp />);
    const li = screen.getByRole('link', { name: /Message on LinkedIn/ });
    expect(li.getAttribute('href')).toMatch(/linkedin\.com/);
    expect(li).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: /Send an email/ })).toHaveAttribute(
      'href',
      `mailto:${siteConfig.email}`,
    );
    const gh = screen.getByRole('link', { name: 'GitHub' });
    expect(gh).toHaveAttribute('target', '_blank');
    expect(gh).toHaveAttribute('rel', 'noopener noreferrer');
    // LinkedIn is not repeated under Elsewhere.
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/resume.pdf');
  });

  it('contact copies the email and opens the booking app', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<ContactApp />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy email address' }));
    expect(writeText).toHaveBeenCalledWith(siteConfig.email);
    expect(await screen.findByRole('button', { name: 'Email copied' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Book a call' }));
    expect(useOS.getState().windows.map((w) => w.id)).toContain('consult');
  });

  it('settings switches default on and toggle', () => {
    render(<SettingsApp skills={['TypeScript', 'Go']} />);
    const sw = screen.getByRole('switch', { name: 'Go' });
    expect(sw).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'false');
  });

  it('settings changes the wallpaper and theme for real, and remembers them', () => {
    render(<SettingsApp skills={[]} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Ember' }));
    expect(document.documentElement.dataset.wallpaper).toBe('ember');
    expect(window.localStorage.getItem('agentos.wallpaper')).toBe('"ember"');
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByRole('radio', { name: 'System' }));
    expect(window.localStorage.getItem('agentos.theme')).toBe('null');
    fireEvent.click(screen.getByRole('radio', { name: 'Aurora' }));
    expect(document.documentElement.dataset.wallpaper).toBeUndefined();
  });

  it('consult always offers a direct link, and hides the blank frame until it loads', () => {
    render(<ConsultApp />);
    expect(screen.getByRole('link', { name: /new tab/ })).toHaveAttribute(
      'href',
      siteConfig.bookingUrl,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    fireEvent.load(screen.getByTitle('Book a free consultation'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('consult iframe is titled and lazy', () => {
    render(<ConsultApp />);
    const f = screen.getByTitle('Book a free consultation');
    expect(f).toHaveAttribute('loading', 'lazy');
    expect(f).toHaveAttribute('src', siteConfig.bookingUrl);
  });
});
