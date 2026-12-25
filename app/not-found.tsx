/* eslint-disable @next/next/no-html-link-for-pages -- see app/error.tsx: next/link here would load on every page */
import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';

export const metadata: Metadata = {
  title: `Page not found · ${siteConfig.name}`,
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16 text-[var(--fg)]">
      <p className="font-mono text-sm text-[var(--fg-muted)]">
        <span className="text-[var(--accent)]">waheed@agentos ~ %</span> open this page
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em]">Nothing lives here</h1>
      <p className="mt-3 leading-relaxed text-[var(--fg-muted)]">
        The page may have moved when the site became AgentOS. Everything is still a click away.
      </p>
      <ul className="mt-8 flex flex-wrap gap-3 text-sm font-medium">
        <li>
          <a
            href="/"
            className="block rounded-full bg-[var(--accent-solid)] px-5 py-2.5 text-white hover:brightness-110"
          >
            Open AgentOS
          </a>
        </li>
        <li>
          <a
            href="/?app=projects"
            className="block rounded-full bg-[var(--control)] px-5 py-2.5 hover:bg-[var(--hover)]"
          >
            See projects
          </a>
        </li>
        <li>
          <a
            href="/classic"
            className="block rounded-full bg-[var(--control)] px-5 py-2.5 hover:bg-[var(--hover)]"
          >
            Classic view
          </a>
        </li>
      </ul>
    </main>
  );
}
