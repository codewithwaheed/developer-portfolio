'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import { siteConfig } from '@/config/site';
import { formatClock } from './clock';
import { StatusDot, useAvailability } from './AvailabilityPill';

const DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

export function Lock({ onWake }: { onWake: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    ref.current?.focus();
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const info = useAvailability(now);
  const busy = siteConfig.availability === 'busy';

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onWake();
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Lock screen"
      tabIndex={-1}
      onClick={onWake}
      onKeyDown={onKeyDown}
      className="glass fixed inset-0 z-[2000] flex cursor-pointer flex-col items-center justify-center rounded-none text-center outline-none"
    >
      <div className="absolute top-[12vh] flex flex-col items-center">
        <div className="text-[15px] font-medium text-[var(--fg-muted)]">{DAY.format(now)}</div>
        <div className="mt-1 text-[clamp(72px,16vw,112px)] leading-none font-medium tracking-[-0.05em] tabular-nums">
          {formatClock(undefined, now)}
        </div>
      </div>
      <div className="mt-[16vh] flex flex-col items-center">
        <Image
          src="/me.jpg"
          alt=""
          width={96}
          height={96}
          priority
          className="size-24 rounded-full object-cover shadow-[0_18px_40px_-14px_rgba(20,10,60,0.55)]"
        />
        <div className="mt-4 text-[22px] font-semibold tracking-[-0.02em]">{siteConfig.name}</div>
        <div className="mt-0.5 text-[14px] text-[var(--fg-muted)]">{siteConfig.title}</div>
        <div className="mt-3 flex items-center gap-1.5 text-[13px] text-[var(--fg-muted)]">
          <StatusDot state={busy ? 'offline' : (info?.state ?? 'offline')} />
          {busy ? 'Currently busy' : info?.label}
        </div>
        <button
          type="button"
          className="mt-7 rounded-full bg-[var(--accent-solid)] px-6 py-2.5 text-[14px] font-medium text-white hover:brightness-110"
        >
          Enter
        </button>
      </div>
      <a
        href="/classic"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="absolute bottom-6 py-2 text-[13px] text-[var(--fg-muted)] underline underline-offset-2 hover:text-[var(--fg)]"
      >
        Prefer a plain page? Classic view
      </a>
    </div>
  );
}
