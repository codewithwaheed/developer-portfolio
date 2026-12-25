'use client';

import { IconArrowUpRight, IconDownload } from '@tabler/icons-react';
import { useIsMobile } from '../mobile/useIsMobile';

const button =
  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors';

export function ResumeApp() {
  const isMobile = useIsMobile();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-end gap-2 px-3 py-2">
        {isMobile && (
          <p className="mr-auto text-xs text-[var(--fg-muted)]">Preview may show page one only</p>
        )}
        {/* Phone browsers often render just the first page of a framed PDF. */}
        <a
          href="/resume.pdf"
          target="_blank"
          rel="noopener"
          className={`${button} ${
            isMobile
              ? 'bg-[var(--accent-solid)] text-white'
              : 'bg-[var(--control)] text-[var(--fg)] hover:bg-[var(--hover)]'
          }`}
        >
          <IconArrowUpRight size={14} stroke={1.8} aria-hidden />
          Open
        </a>
        <a
          href="/resume.pdf"
          download
          className={`${button} bg-[var(--control)] text-[var(--fg)] hover:bg-[var(--hover)]`}
        >
          <IconDownload size={14} stroke={1.8} aria-hidden />
          Download
        </a>
      </div>
      <iframe
        src="/resume.pdf"
        title="Resume"
        className="min-h-0 w-full flex-1 border-0 bg-white"
      />
    </div>
  );
}
