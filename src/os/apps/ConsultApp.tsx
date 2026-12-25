'use client';

import { useEffect, useState } from 'react';
import { IconArrowUpRight } from '@tabler/icons-react';
import { siteConfig } from '@/config/site';

/** After this long without a calendar, assume it is blocked and point at the direct link. */
const SLOW_MS = 6000;

export function ConsultApp() {
  const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading');

  useEffect(() => {
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), SLOW_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="flex h-full flex-col overflow-auto p-5">
      <h1 className="text-xl font-semibold text-[var(--fg)]">Book a Free Consultation</h1>
      <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--fg-muted)]">
        Have an idea, or need an estimate for a project? Pick a time and we’ll work out how to bring
        it to life in a 20-minute strategy session.
      </p>
      <a
        href={siteConfig.bookingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1 self-start text-sm font-medium text-[var(--accent)] hover:underline"
      >
        Open the calendar in a new tab
        <IconArrowUpRight aria-hidden size={15} />
      </a>
      <div className="relative mt-4 min-h-[420px] w-full flex-1 overflow-hidden rounded-lg bg-[var(--control)]">
        {state !== 'ready' && (
          <p
            role="status"
            className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-[var(--fg-muted)]"
          >
            {state === 'loading'
              ? 'Loading the calendar…'
              : 'The calendar is slow to load here. The link above opens it directly.'}
          </p>
        )}
        <iframe
          title="Book a free consultation"
          src={siteConfig.bookingUrl}
          loading="lazy"
          onLoad={() => setState('ready')}
          className={`absolute inset-0 size-full border-0 bg-white transition-opacity duration-300 ${
            state === 'ready' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  );
}
