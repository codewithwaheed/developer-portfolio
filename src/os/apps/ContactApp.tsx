'use client';

import { useEffect, useRef, useState } from 'react';
import {
  IconArrowUpRight,
  IconBrandLinkedin,
  IconCalendarEvent,
  IconCheck,
  IconCopy,
  IconDownload,
  IconMail,
} from '@tabler/icons-react';
import { siteConfig } from '@/config/site';
import { useOS } from '../store';

const isLinkedin = (name: string) => name.toLowerCase() === 'linkedin';
const linkedin = siteConfig.socials.find((s) => isLinkedin(s.name));
const others = siteConfig.socials.filter((s) => !isLinkedin(s.name));

/** contact: LinkedIn and email first (the fastest routes), then a call, the resume, the rest. */
export function ContactApp() {
  const openApp = useOS((s) => s.openApp);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(siteConfig.email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: the address is on screen and the mail link still works.
    }
  }

  return (
    <div className="h-full overflow-auto px-[max(20px,calc(50%-340px))] py-5">
      <h1 className="text-lg font-semibold text-[var(--fg)]">Get in touch</h1>
      <p className="mt-1 text-sm text-[var(--fg-muted)]">
        LinkedIn and email are the fastest ways to reach me.
      </p>

      <div className="mt-4 grid gap-2.5">
        {linkedin && (
          <a
            href={linkedin.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-2xl bg-[var(--control)] p-3.5 hover:bg-[var(--hover)]"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0a66c2] text-white">
              <IconBrandLinkedin aria-hidden size={22} stroke={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-[var(--fg)]">
                Message on LinkedIn
              </span>
              <span className="block truncate text-xs text-[var(--fg-muted)]">
                {linkedin.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
              </span>
            </span>
            <IconArrowUpRight aria-hidden size={16} className="shrink-0 text-[var(--fg-faint)]" />
          </a>
        )}

        <div className="flex items-center gap-3 rounded-2xl bg-[var(--control)] p-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-solid)] text-white">
            <IconMail aria-hidden size={22} stroke={1.8} />
          </span>
          <a href={`mailto:${siteConfig.email}`} className="min-w-0 flex-1 hover:underline">
            <span className="block text-sm font-medium text-[var(--fg)]">Send an email</span>
            <span className="block truncate text-xs text-[var(--fg-muted)]">
              {siteConfig.email}
            </span>
          </a>
          <button
            type="button"
            onClick={copyEmail}
            aria-label={copied ? 'Email copied' : 'Copy email address'}
            className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--fg-muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
          >
            {copied ? (
              <IconCheck aria-hidden size={17} className="text-[var(--ok)]" />
            ) : (
              <IconCopy aria-hidden size={17} />
            )}
          </button>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openApp('consult')}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--control)] px-3 py-2.5 text-sm font-medium text-[var(--fg)] hover:bg-[var(--hover)]"
        >
          <IconCalendarEvent aria-hidden size={17} className="text-[var(--accent)]" />
          Book a call
        </button>
        <a
          href="/resume.pdf"
          download
          className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--control)] px-3 py-2.5 text-sm font-medium text-[var(--fg)] hover:bg-[var(--hover)]"
        >
          <IconDownload aria-hidden size={17} className="text-[var(--accent)]" />
          Resume
        </a>
      </div>

      {others.length > 0 && (
        <>
          <h2 className="mt-6 text-xs font-medium tracking-wide text-[var(--fg-faint)] uppercase">
            Elsewhere
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {others.map((s) => (
              <li key={s.name}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-full bg-[var(--control)] px-3.5 py-1.5 text-sm text-[var(--fg)] hover:bg-[var(--hover)]"
                >
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
