'use client';

import dynamic from 'next/dynamic';

/**
 * Apps nobody needs for the first paint. Each is its own chunk; preloadApps() fetches them
 * shortly after load, so opening one still feels instant.
 */
const loaders = {
  consult: () => import('./ConsultApp').then((m) => m.ConsultApp),
  pensieve: () => import('./PensieveApp').then((m) => m.PensieveApp),
  contact: () => import('./ContactApp').then((m) => m.ContactApp),
  settings: () => import('./SettingsApp').then((m) => m.SettingsApp),
  terminal: () => import('./TerminalApp').then((m) => m.TerminalApp),
  arcade: () => import('./FourInARowApp').then((m) => m.FourInARowApp),
  resume: () => import('./ResumeApp').then((m) => m.ResumeApp),
};

export const ConsultApp = dynamic(loaders.consult);
export const PensieveApp = dynamic(loaders.pensieve);
export const ContactApp = dynamic(loaders.contact);
export const SettingsApp = dynamic(loaders.settings);
export const TerminalApp = dynamic(loaders.terminal);
export const FourInARowApp = dynamic(loaders.arcade);
export const ResumeApp = dynamic(loaders.resume);

/** How long after the page has loaded the rest of the apps are fetched. */
const PRELOAD_DELAY_MS = 2500;

/**
 * Waits for the page to finish loading first: fetched any sooner, these chunks compete with
 * startup on a slow connection. An app opened before then loads on demand. Returns a cancel function.
 */
export function preloadApps(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => Object.values(loaders).forEach((load) => void load().catch(() => {}));
  const schedule = () => {
    timer = setTimeout(run, PRELOAD_DELAY_MS);
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
  return () => {
    window.removeEventListener('load', schedule);
    clearTimeout(timer);
  };
}
