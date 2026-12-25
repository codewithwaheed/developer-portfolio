'use client';

import { useId, useState, useSyncExternalStore, type ReactNode } from 'react';
import { memory } from '@/agent/memory';
import { isMuted, setMuted, subscribeMuted } from '@/sound/sound';
import { setThemeMode, setWallpaper, useThemeMode, useWallpaper, type ThemeMode } from '../theme';
import { WALLPAPERS, type Wallpaper } from '../themeScript';

const TABS = ['Models and tools', 'Appearance'] as const;
const MODES: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];
const SWATCH: Record<Wallpaper, { label: string; colors: [string, string, string] }> = {
  aurora: { label: 'Aurora', colors: ['#9a82ff', '#7eaaff', '#ffa673'] },
  lagoon: { label: 'Lagoon', colors: ['#4fc3d9', '#6fa8ff', '#7be0b5'] },
  ember: { label: 'Ember', colors: ['#ff9a76', '#ffc56b', '#ff7a9c'] },
  graphite: { label: 'Graphite', colors: ['#8b91aa', '#b3bacf', '#a49eb0'] },
};

function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange(): void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-[var(--accent-solid)]' : 'bg-[color-mix(in_srgb,var(--fg)_38%,transparent)]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4' : ''
        }`}
      />
    </button>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium text-[var(--fg)]">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Appearance() {
  const mode = useThemeMode();
  const wallpaper = useWallpaper();
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => true);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="divide-y divide-[color-mix(in_srgb,var(--fg)_12%,transparent)]">
      <Row label="Theme">
        <div
          role="radiogroup"
          aria-label="Theme"
          className="flex rounded-lg bg-[var(--control)] p-0.5"
        >
          {MODES.map((m) => (
            <label
              key={m.id}
              className={`cursor-pointer rounded-md px-3 py-1 text-[13px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-[var(--accent)] ${
                mode === m.id ? 'bg-[var(--accent-solid)] text-white' : 'text-[var(--fg-muted)]'
              }`}
            >
              <input
                type="radio"
                name="theme"
                className="sr-only"
                checked={mode === m.id}
                onChange={() => setThemeMode(m.id)}
              />
              {m.label}
            </label>
          ))}
        </div>
      </Row>
      <fieldset className="py-3">
        <legend className="float-left mb-3 w-full text-sm font-medium text-[var(--fg)]">
          Wallpaper
        </legend>
        <div className="clear-both grid grid-cols-4 gap-2.5">
          {WALLPAPERS.map((w) => {
            const { label, colors } = SWATCH[w];
            return (
              <label key={w} className="group cursor-pointer text-center">
                <input
                  type="radio"
                  name="wallpaper"
                  className="peer sr-only"
                  checked={wallpaper === w}
                  onChange={() => setWallpaper(w)}
                />
                <span
                  aria-hidden
                  className="block aspect-[4/3] rounded-xl ring-[var(--accent)] ring-offset-2 ring-offset-[var(--solid-bg)] peer-checked:ring-2 peer-focus-visible:ring-4"
                  style={{
                    background: `radial-gradient(circle at 15% 10%, ${colors[0]}, transparent 65%), radial-gradient(circle at 90% 15%, ${colors[1]}, transparent 60%), radial-gradient(circle at 55% 100%, ${colors[2]}, transparent 62%), var(--wall-base)`,
                  }}
                />
                <span className="mt-1.5 block text-xs text-[var(--fg-muted)] peer-checked:font-medium peer-checked:text-[var(--fg)]">
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Row label="Sounds" hint="Soft chimes for windows and the agent">
        <Switch label="Sounds" checked={!muted} onChange={() => setMuted(!muted)} />
      </Row>
      <Row label="Agent memory" hint="Which apps you opened. Kept in this browser only.">
        <button
          type="button"
          onClick={() => {
            memory.clear();
            setCleared(true);
          }}
          className="rounded-lg bg-[var(--control)] px-3 py-1.5 text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--hover)]"
        >
          <span aria-live="polite">{cleared ? 'Cleared' : 'Clear'}</span>
        </button>
      </Row>
    </div>
  );
}

function Tools({ skills }: { skills: string[] }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const isOn = (s: string) => on[s] ?? true;
  return (
    <>
      <p className="text-sm text-[var(--fg-muted)]">Capabilities available to this agent.</p>
      <ul className="mt-2 divide-y divide-[color-mix(in_srgb,var(--fg)_12%,transparent)]">
        {skills.map((s) => (
          <li key={s} className="flex items-center justify-between py-2.5">
            <span className="font-mono text-sm text-[var(--fg)]">{s}</span>
            <Switch
              label={s}
              checked={isOn(s)}
              onChange={() => setOn((p) => ({ ...p, [s]: !isOn(s) }))}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

export function SettingsApp({ skills }: { skills: string[] }) {
  const [tab, setTab] = useState(0);
  const id = useId();
  return (
    <div className="flex h-full flex-col">
      <div
        role="tablist"
        aria-label="Settings"
        className="flex shrink-0 gap-1 px-[max(16px,calc(50%-340px))] pt-4"
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          const next = (tab + 1) % TABS.length;
          setTab(next);
          document.getElementById(`${id}-tab-${next}`)?.focus();
        }}
      >
        {TABS.map((t, i) => (
          <button
            key={t}
            id={`${id}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={tab === i}
            aria-controls={`${id}-panel`}
            tabIndex={tab === i ? 0 : -1}
            onClick={() => setTab(i)}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-medium ${
              tab === i
                ? 'bg-[var(--accent-soft)] text-[var(--fg)]'
                : 'text-[var(--fg-muted)] hover:bg-[var(--hover)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${tab}`}
        className="min-h-0 flex-1 overflow-auto px-[max(20px,calc(50%-340px))] py-3"
      >
        {tab === 0 ? <Tools skills={skills} /> : <Appearance />}
      </div>
    </div>
  );
}
