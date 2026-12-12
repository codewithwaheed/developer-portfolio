'use client';

import { useMemo, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import type { PortfolioContent } from '@/content/types';
import { useOS } from '../store';
import type { AppId } from '../apps/registry';
import { MeApp } from '../apps/MeApp';
import { ExperienceApp } from '../apps/ExperienceApp';
import { ProjectsApp } from '../apps/ProjectsApp';
import { ResumeApp } from '../apps/ResumeApp';
import { ConsultApp } from '../apps/ConsultApp';
import { PensieveApp } from '../apps/PensieveApp';
import { ContactApp } from '../apps/ContactApp';
import { SettingsApp } from '../apps/SettingsApp';
import { TerminalApp } from '../apps/TerminalApp';
import { FourInARowApp } from '../apps/FourInARowApp';
import { Wallpaper } from './Wallpaper';
import { MenuBar } from './MenuBar';
import { DesktopIcons } from './DesktopIcons';
import { Window } from './Window';
import { Dock } from './Dock';
import { Boot } from './Boot';
import { Lock } from './Lock';
import { initialPhase, type Phase } from './bootFlow';
import { parseDeepLink, type DeepLink } from './deepLink';
import { safeStorage } from '@/lib/safeStorage';
import { play, unlockAudio } from '@/sound/sound';
import { useAgent } from '@/agent/agentStore';
import { runAgentPlan } from '@/agent/run';
import { ask, setAskContent, FALLBACK_SUGGESTIONS } from '@/agent/client';
import { memory, DEFAULT_CHIPS } from '@/agent/memory';
import { INTRO, TOUR } from '@/agent/tour';
import { AgentBar } from '@/agent/ui/AgentBar';
import { AgentLog } from '@/agent/ui/AgentLog';
import { GhostCursor } from '@/agent/ui/GhostCursor';
import { MobileShell } from '../mobile/MobileShell';
import { useIsMobile } from '../mobile/useIsMobile';

function renderApp(id: AppId, content: PortfolioContent) {
  switch (id) {
    case 'me':
      return <MeApp about={content.about} />;
    case 'experience':
      return <ExperienceApp jobs={content.jobs} />;
    case 'projects':
      return <ProjectsApp projects={content.projects} />;
    case 'resume':
      return <ResumeApp />;
    case 'consult':
      return <ConsultApp />;
    case 'pensieve':
      return <PensieveApp posts={content.posts} />;
    case 'messages':
      return <ContactApp />;
    case 'settings':
      return <SettingsApp skills={content.about.skills} />;
    case 'terminal':
      return <TerminalApp content={content} />;
    case 'arcade':
      return <FourInARowApp />;
    case 'agentlog':
      return <AgentLog />;
  }
}

/** How long the desktop sits still after the lock before the agent opens me.md. */
const INTRO_DELAY_MS = 1200;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function AgentOS({
  content,
  initialDeepLink,
}: {
  content: PortfolioContent;
  /** A deep link from the route itself (e.g. /pensieve/<slug>); wins over the query string. */
  initialDeepLink?: DeepLink;
}) {
  const projectTitles = useMemo(
    () => Object.fromEntries(content.projects.map((p) => [p.id, p.title.split(/\s[-|]\s/)[0]])),
    [content.projects],
  );
  const windows = useOS((s) => s.windows);
  const agentStatus = useAgent((s) => s.status);
  const fallback = useAgent((s) => s.fallback);
  const isMobile = useIsMobile();
  // Defaults until mounted: memory lives in localStorage, which SSR cannot read.
  const [memoryChips, setMemoryChips] = useState(DEFAULT_CHIPS);
  // null until mounted: an opaque cover hides the desktop during SSR/hydration.
  const [phase, setPhase] = useState<Phase | null>(null);

  // Memory: remember every app that opens, and keep the suggestion chips in step with it.
  useEffect(() => {
    setAskContent(content);
    const refresh = () => setMemoryChips(memory.suggestions());
    const recordOpen = () => useOS.getState().windows.forEach((w) => memory.recordOpen(w.id));
    const offMemory = memory.subscribe(refresh);
    const offOS = useOS.subscribe((s, prev) => {
      if (s.windows !== prev.windows) recordOpen();
    });
    recordOpen();
    refresh();
    return () => {
      offMemory();
      offOS();
    };
  }, [content]);

  // agent.log survives a reload within this browser session (sessionStorage).
  useEffect(() => {
    const KEY = 'agentos.log';
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? '[]');
      if (
        Array.isArray(saved) &&
        saved.length &&
        saved.every((l) => typeof l === 'string') &&
        useAgent.getState().log.length === 0
      ) {
        useAgent.getState().setLog(saved);
      }
    } catch {
      // storage blocked: the log just starts empty
    }
    return useAgent.subscribe((s, prev) => {
      if (s.log === prev.log) return;
      try {
        window.sessionStorage.setItem(KEY, JSON.stringify(s.log.slice(-300)));
      } catch {
        // ignore
      }
    });
  }, []);

  useEffect(() => {
    const { setViewport, openApp } = useOS.getState();
    const sync = () => setViewport(window.innerWidth, window.innerHeight);
    sync();
    window.addEventListener('resize', sync);

    const slugs = content.posts.map((p) => p.slug);
    const routeLink: DeepLink =
      initialDeepLink?.post && slugs.includes(initialDeepLink.post)
        ? { app: 'pensieve', post: initialDeepLink.post }
        : initialDeepLink?.app
          ? { app: initialDeepLink.app }
          : {};
    const link = routeLink.app ? routeLink : parseDeepLink(window.location.search, slugs);
    const deepLink = link.app !== undefined;
    if (link.app) openApp(link.app);
    if (link.post) useOS.getState().openPost(link.post);

    const reducedMotion = prefersReducedMotion();
    setPhase(
      initialPhase({
        booted: safeStorage.get('agentos.booted', false),
        reducedMotion,
        deepLink,
      }),
    );

    // Browsers only allow audio after a gesture: unlock on the first one.
    const unlock = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    // Development hook for driving the agent from the console.
    if (process.env.NODE_ENV === 'development') {
      (window as unknown as { __agent?: unknown }).__agent = { runAgentPlan, useAgent };
    }

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    // The route's deep link only matters on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content.posts]);

  // Each time the lock screen goes away, the agent opens me.md after a short pause, so
  // visitors meet Waheed first. Skipped if they already opened something or asked the
  // agent, and on deep links (those skip the lock). `agentos.autoIntro: false` turns it off.
  const wokeFromLock = useRef(false);
  useEffect(() => {
    if (phase !== 'desktop' || !wokeFromLock.current) return;
    wokeFromLock.current = false;
    if (safeStorage.get<boolean>('agentos.autoIntro', true) === false) return;
    const timer = setTimeout(() => {
      if (useOS.getState().windows.length > 0) return;
      if (useAgent.getState().status !== 'idle') return;
      void runAgentPlan(INTRO, { showLog: false });
    }, INTRO_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const onBootDone = useCallback(() => setPhase('lock'), []);
  const onWake = useCallback(() => {
    wokeFromLock.current = true;
    play('wake');
    setPhase('desktop');
  }, []);
  const onRestart = useCallback(() => setPhase(prefersReducedMotion() ? 'lock' : 'boot'), []);
  const onAsk = useCallback((question: string) => void ask(question), []);
  const onTour = useCallback(() => void runAgentPlan(TOUR), []);
  const renderMobileApp = useCallback((id: AppId) => renderApp(id, content), [content]);
  const menuStatus = agentStatus === 'idle' ? 'idle' : 'thinking';
  // Boot and lock are modal: nothing behind them is focusable or clickable.
  const covered = phase !== 'desktop';

  return (
    // reducedMotion="user": every Motion animation in the shell honours the OS setting.
    <MotionConfig reducedMotion="user">
      <div className="agentos-root fixed inset-0 overflow-hidden">
        <Wallpaper thinking={agentStatus === 'thinking'} />
        <div className="contents" data-shell inert={covered}>
          {isMobile ? (
            <MobileShell agentStatus={menuStatus} renderApp={renderMobileApp} />
          ) : (
            <>
              <DesktopIcons />
              <AnimatePresence>
                {windows.map((w) => (
                  <Window key={w.id} id={w.id}>
                    {renderApp(w.id, content)}
                  </Window>
                ))}
              </AnimatePresence>
              <MenuBar agentStatus={menuStatus} onRestart={onRestart} />
              <Dock />
            </>
          )}
          <AgentBar
            variant={isMobile ? 'sheet' : 'bar'}
            onSubmit={onAsk}
            onTour={onTour}
            suggestions={fallback ? FALLBACK_SUGGESTIONS : memoryChips}
            shortcutEnabled={!covered}
            projectTitles={projectTitles}
          />
        </div>
        <GhostCursor mode={isMobile ? 'pulse' : 'pointer'} />
        {phase === null && (
          // Same backdrop as boot/lock, so the first paint never shows a bare desktop.
          <div
            data-boot-cover
            aria-hidden
            className="fixed inset-0 z-[2000] bg-[var(--wall-base)]"
          />
        )}
        {phase === 'boot' && <Boot onDone={onBootDone} />}
        {phase === 'lock' && <Lock onWake={onWake} />}
      </div>
    </MotionConfig>
  );
}
