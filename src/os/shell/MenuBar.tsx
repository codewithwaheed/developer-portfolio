'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { IconCheck, IconMoon, IconSun, IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { siteConfig } from '@/config/site';
import { isMuted, setMuted, subscribeMuted } from '@/sound/sound';
import { memory } from '@/agent/memory';
import { appMeta } from '../apps/registry';
import { useOS } from '../store';
import { useTheme } from '../theme';
import { formatClock, tzCity, visitorTimeZone } from './clock';
import { AvailabilityPill } from './AvailabilityPill';
import { useNow } from './useNow';

type MenuItem =
  | { label: string; onSelect: () => void; disabled?: boolean; checked?: boolean }
  | { label: string; href: string }
  | { separator: true };

interface Props {
  agentStatus?: 'idle' | 'thinking';
  onRestart?: () => void;
}

export function MenuBar({ agentStatus = 'idle', onRestart = () => {} }: Props) {
  const { theme, toggle } = useTheme();
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => true);
  const now = useNow();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu && !aboutOpen) return;
    const close = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) {
        setOpenMenu(null);
        setAboutOpen(false);
      }
    };
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setAboutOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [openMenu, aboutOpen]);

  const toggleMute = () => setMuted(!muted);

  const os = useOS.getState;
  const windows = useOS((s) => s.windows);
  const focused = useOS((s) => s.focused);
  const focusedWindow = windows.find((w) => w.id === focused && !w.minimized);

  // Arrow keys: up/down move inside a menu, left/right move between menus.
  const navRef = useRef<HTMLElement>(null);
  const focusFirst = useRef(false);
  useEffect(() => {
    if (!openMenu || !focusFirst.current) return;
    focusFirst.current = false;
    // Scoped to the opened menu: the one being left is still in the DOM, animating out.
    navRef.current
      ?.querySelector(`[data-menu="${openMenu}"]`)
      ?.parentElement?.querySelector<HTMLElement>('[role="menuitem"]')
      ?.focus();
  }, [openMenu]);

  const onMenuKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const triggers = [...(navRef.current?.querySelectorAll<HTMLElement>('[data-menu]') ?? [])];
    const at = triggers.findIndex((t) => t.parentElement?.contains(e.target as Node));
    if (at < 0) return;
    const items = [
      ...(triggers[at].parentElement?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
    ];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const go = (el?: HTMLElement) => {
      e.preventDefault();
      el?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
        if (!openMenu) {
          focusFirst.current = true;
          setOpenMenu(triggers[at].dataset.menu ?? null);
          return go();
        }
        return go(items[(i + 1) % items.length]);
      case 'ArrowUp':
        if (openMenu) go(items[(i <= 0 ? items.length : i) - 1]);
        return;
      case 'Home':
        if (openMenu) go(items[0]);
        return;
      case 'End':
        if (openMenu) go(items.at(-1));
        return;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const step = e.key === 'ArrowRight' ? 1 : -1;
        const next = triggers[(at + step + triggers.length) % triggers.length];
        go(next);
        if (openMenu) {
          focusFirst.current = true;
          setOpenMenu(next.dataset.menu ?? null);
        }
        return;
      }
      case 'Escape':
        if (openMenu) go(triggers[at]);
        return;
      case 'Tab':
        setOpenMenu(null);
    }
  };
  const menus: { id: string; label: ReactNode; name: string; items: MenuItem[] }[] = [
    {
      id: 'os',
      name: 'AgentOS',
      label: (
        <span className="flex items-center gap-1.5 font-semibold">
          <span className="text-[var(--accent)]">◆</span> AgentOS
        </span>
      ),
      items: [
        { label: 'About this OS', onSelect: () => setAboutOpen(true) },
        { label: 'Classic view', href: '/classic' },
        { separator: true },
        { label: 'Restart', onSelect: onRestart },
      ],
    },
    {
      id: 'file',
      name: 'File',
      label: 'File',
      items: [
        { label: 'Open me.md', onSelect: () => os().openApp('me') },
        { label: 'Open resume.pdf', onSelect: () => os().openApp('resume') },
      ],
    },
    {
      id: 'window',
      name: 'Window',
      label: 'Window',
      items: [
        {
          label: focusedWindow?.maximized ? 'Restore' : 'Maximize',
          disabled: !focusedWindow,
          onSelect: () => focusedWindow && os().toggleMaximize(focusedWindow.id),
        },
        {
          label: 'Minimize',
          disabled: !focusedWindow,
          onSelect: () => focusedWindow && os().minimizeApp(focusedWindow.id),
        },
        {
          label: 'Close',
          disabled: !focusedWindow,
          onSelect: () => focusedWindow && os().closeApp(focusedWindow.id),
        },
        { separator: true },
        {
          label: 'Tidy up windows',
          disabled: windows.length < 2,
          onSelect: () => os().tidyWindows(),
        },
        {
          label: 'Show desktop',
          disabled: windows.every((w) => w.minimized),
          onSelect: () => os().minimizeAll(),
        },
        ...(windows.length ? [{ separator: true } as const] : []),
        ...windows.map((w) => ({
          label: appMeta[w.id].title,
          checked: w.id === focused,
          onSelect: () => os().focusApp(w.id),
        })),
      ],
    },
    {
      id: 'agents',
      name: 'Agents',
      label: 'Agents',
      items: [{ label: 'Open agent.log', onSelect: () => os().openApp('agentlog') }],
    },
    {
      id: 'memory',
      name: 'Memory',
      label: 'Memory',
      items: [{ label: 'Clear memory', onSelect: () => memory.clear() }],
    },
    {
      id: 'help',
      name: 'Help',
      label: 'Help',
      items: [
        { label: 'Contact Waheed', onSelect: () => os().openApp('messages') },
        { label: 'Classic view', href: '/classic' },
      ],
    },
  ];

  // His clock first, then the visitor's own, labelled with their city (from the browser).
  const [visitorTz, setVisitorTz] = useState<string | null>(null);
  useEffect(() => setVisitorTz(visitorTimeZone()), []);
  const clocks: { label: string; tz: string | undefined }[] = [
    siteConfig.homeTimezone,
    // A visitor in his own time zone needs only one clock.
    ...(visitorTz === siteConfig.homeTimezone.tz
      ? []
      : [{ label: visitorTz ? tzCity(visitorTz) : 'Local', tz: undefined }]),
  ];

  return (
    <header
      aria-label="Status bar"
      ref={barRef}
      className="glass fixed inset-x-0 top-0 z-[1100] flex h-7 items-center justify-between rounded-none border-x-0 border-t-0 px-2 text-[13px] select-none"
    >
      <nav
        ref={navRef}
        aria-label="Menu bar"
        className="flex items-center"
        onKeyDown={onMenuKeyDown}
      >
        {menus.map((m) => (
          <div key={m.id} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              data-menu={m.id}
              aria-expanded={openMenu === m.id}
              aria-label={m.name}
              onClick={() => setOpenMenu((o) => (o === m.id ? null : m.id))}
              onPointerEnter={() => openMenu && openMenu !== m.id && setOpenMenu(m.id)}
              className={`h-[22px] rounded-md px-2.5 transition-colors ${
                openMenu === m.id ? 'bg-[var(--hover)]' : 'hover:bg-[var(--hover)]'
              }`}
            >
              {m.label}
            </button>
            <AnimatePresence>
              {openMenu === m.id && (
                <motion.ul
                  role="menu"
                  aria-label={m.name}
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -2, transition: { duration: 0.1 } }}
                  transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                  className="glass glass-strong glass-solid absolute top-[26px] left-0 min-w-52 origin-top-left rounded-xl p-1.5"
                >
                  {m.items.map((item, i) => (
                    <MenuRow key={i} item={item} onDone={() => setOpenMenu(null)} />
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-1 text-[12.5px] text-[var(--fg)]">
        <IconButton label={muted ? 'Unmute sounds' : 'Mute sounds'} onClick={toggleMute}>
          {muted ? <IconVolumeOff size={15} stroke={1.8} /> : <IconVolume size={15} stroke={1.8} />}
        </IconButton>
        <IconButton
          label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={toggle}
        >
          {theme === 'dark' ? (
            <IconSun size={15} stroke={1.8} />
          ) : (
            <IconMoon size={15} stroke={1.8} />
          )}
        </IconButton>

        <AvailabilityPill now={now} />

        <span className="mx-1.5 flex items-center gap-3 tabular-nums" aria-label="Clocks">
          {clocks.map((c, i) => (
            <span key={c.label}>
              <span
                className={`mr-1 text-[11px] font-medium tracking-wide uppercase ${i === 0 ? 'text-[var(--fg-muted)]' : 'text-[var(--accent)]'}`}
              >
                {c.label}
              </span>
              <time suppressHydrationWarning>{now ? formatClock(c.tz, now) : '--:--'}</time>
            </span>
          ))}
        </span>

        <span
          className="ml-1 flex h-[20px] items-center gap-1.5 rounded-full bg-[var(--control)] px-2 text-[12px]"
          aria-live="polite"
        >
          <span
            aria-hidden
            className={`size-1.5 rounded-full ${agentStatus === 'thinking' ? 'motion-safe:animate-pulse' : ''}`}
            style={{ background: agentStatus === 'thinking' ? 'var(--think)' : 'var(--accent)' }}
          />
          agent {agentStatus}
        </span>
      </div>

      <AnimatePresence>
        {aboutOpen && (
          <motion.div
            role="dialog"
            aria-label="About this OS"
            initial={{ opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass glass-strong glass-solid absolute top-9 left-2 w-72 rounded-2xl p-5"
          >
            <p className="text-[15px] font-semibold">
              <span className="text-[var(--accent)]">◆</span> AgentOS
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-muted)]">
              The portfolio of {siteConfig.name}, {siteConfig.title}, running as a small desktop
              with an agent that can drive it.
            </p>
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              className="mt-4 h-7 rounded-lg bg-[var(--control)] px-3 text-[12.5px] font-medium hover:bg-[var(--hover)]"
            >
              Done
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function MenuRow({ item, onDone }: { item: MenuItem; onDone: () => void }) {
  if ('separator' in item) {
    return <li role="separator" className="mx-2 my-1 h-px bg-[var(--fg-faint)] opacity-40" />;
  }
  const cls =
    'flex h-7 w-full items-center rounded-md px-2.5 text-left text-[13px] transition-colors hover:bg-[var(--accent-solid)] hover:text-white focus-visible:bg-[var(--accent-solid)] focus-visible:text-white focus-visible:outline-none aria-disabled:pointer-events-none aria-disabled:opacity-40';
  return (
    <li role="none">
      {'href' in item ? (
        <a role="menuitem" href={item.href} className={cls} onClick={onDone}>
          {item.label}
        </a>
      ) : (
        <button
          type="button"
          role="menuitem"
          aria-disabled={item.disabled || undefined}
          className={cls}
          onClick={() => {
            if (item.disabled) return;
            item.onSelect();
            onDone();
          }}
        >
          {item.label}
          {item.checked && <IconCheck aria-hidden size={13} stroke={2.4} className="ml-auto" />}
        </button>
      )}
    </li>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-[22px] place-items-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)]"
    >
      {children}
    </button>
  );
}
