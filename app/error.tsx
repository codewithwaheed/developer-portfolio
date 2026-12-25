'use client';

/**
 * If the OS crashes, the visitor still gets the work: retry, or the plain page. Plain anchors here
 * and in not-found.tsx: Next loads both files with every page, and next/link would come along.
 */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16 text-[var(--fg)]">
      <h1 className="text-4xl font-semibold tracking-[-0.03em]">AgentOS stopped unexpectedly</h1>
      <p className="mt-3 leading-relaxed text-[var(--fg-muted)]">
        Restart it, or read everything on the classic page, which does not need the desktop.
      </p>
      <div className="mt-8 flex flex-wrap gap-3 text-sm font-medium">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-[var(--accent-solid)] px-5 py-2.5 text-white hover:brightness-110"
        >
          Restart AgentOS
        </button>
        <a
          href="/classic"
          className="rounded-full bg-[var(--control)] px-5 py-2.5 hover:bg-[var(--hover)]"
        >
          Classic view
        </a>
      </div>
    </main>
  );
}
