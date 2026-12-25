'use client';

import { IconArrowUpRight, IconBrandMedium, IconChevronLeft } from '@tabler/icons-react';
import type { Post } from '@/content/types';
import { useOS } from '../store';
import { useIsMobile } from '../mobile/useIsMobile';

const DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2024-10-29" → "Oct 29, 2024"; anything unparseable is shown as written. */
export function formatPostDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : DATE.format(d);
}

function MediumBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--control)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--fg-muted)]">
      <IconBrandMedium aria-hidden size={12} stroke={1.8} />
      Medium
    </span>
  );
}

function Meta({ p }: { p: Post }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11.5px] text-[var(--fg-faint)]">
      <time dateTime={p.date}>{formatPostDate(p.date)}</time>
      {p.readTime !== undefined && (
        <>
          <span aria-hidden>·</span>
          <span>{p.readTime} min read</span>
        </>
      )}
      {p.external && <MediumBadge />}
    </span>
  );
}

function Row({ p, selected, roomy }: { p: Post; selected: boolean; roomy: boolean }) {
  const openPost = useOS((s) => s.openPost);
  return (
    <button
      type="button"
      data-post-slug={p.slug}
      onClick={() => openPost(p.slug)}
      aria-current={selected || undefined}
      className={`w-full rounded-xl text-left hover:bg-[var(--hover)] ${
        roomy ? 'bg-[var(--control)] px-4 py-3.5' : 'px-2.5 py-2'
      } ${selected ? 'bg-[var(--control)]' : ''}`}
    >
      <span
        className={`block font-medium text-[var(--fg)] ${roomy ? 'text-[15px] leading-snug' : 'text-sm leading-snug'}`}
      >
        {p.title}
      </span>
      {roomy && p.description && (
        <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-[var(--fg-muted)]">
          {p.description}
        </span>
      )}
      <span className="mt-1.5 block">
        <Meta p={p} />
      </span>
    </button>
  );
}

function Article({ p }: { p: Post }) {
  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-xl leading-snug font-semibold text-[var(--fg)]">{p.title}</h1>
      <div className="mt-2">
        <Meta p={p} />
      </div>
      {p.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {p.tags.map((t) => (
            <li
              key={t}
              className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11.5px] text-[var(--accent)]"
            >
              {t}
            </li>
          ))}
        </ul>
      )}

      {p.external ? (
        <div className="mt-5 rounded-2xl bg-[var(--control)] p-5">
          <p className="text-[15px] leading-relaxed text-[var(--fg)]">{p.description}</p>
          {p.publication && (
            <p className="mt-2 text-xs text-[var(--fg-muted)]">Published in {p.publication}</p>
          )}
          <a
            href={p.external}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-solid)] px-4 py-2 text-sm font-medium text-white"
          >
            Read on Medium
            <IconArrowUpRight aria-hidden size={16} />
          </a>
        </div>
      ) : (
        <>
          {p.description && <p className="mt-3 text-sm text-[var(--fg-muted)]">{p.description}</p>}
          <div
            className="pensieve-body mt-4 space-y-3 text-sm leading-relaxed text-[var(--fg-muted)] [&_a]:text-[var(--accent)]"
            dangerouslySetInnerHTML={{ __html: p.html }}
          />
        </>
      )}
    </article>
  );
}

export function PensieveApp({ posts }: { posts: Post[] }) {
  const isMobile = useIsMobile();
  const openPostSlug = useOS((s) => s.openPostSlug);
  const closePost = useOS((s) => s.closePost);
  const open = posts.find((p) => p.slug === openPostSlug);
  // Desktop always shows an article beside the list; a phone starts on the list.
  const current = open ?? (isMobile ? undefined : posts[0]);
  const onMedium = posts.filter((p) => p.external).length;

  if (posts.length === 0) {
    return <p className="p-6 text-sm text-[var(--fg-muted)]">No posts yet.</p>;
  }

  // Phone: one pane at a time, like Projects.
  if (isMobile && current) {
    return (
      <div className="flex h-full flex-col">
        <button
          type="button"
          onClick={closePost}
          className="flex h-11 shrink-0 items-center gap-0.5 self-start px-3 text-[15px] font-medium text-[var(--accent)]"
        >
          <IconChevronLeft aria-hidden size={20} stroke={2.2} />
          All posts
        </button>
        <div className="min-h-0 flex-1 overflow-auto px-5 pb-6">
          <Article p={current} />
        </div>
      </div>
    );
  }

  const list = (
    <ul className={isMobile ? 'space-y-2.5' : 'space-y-0.5'}>
      {posts.map((p) => (
        <li key={p.slug}>
          <Row p={p} roomy={isMobile} selected={!isMobile && p.slug === current?.slug} />
        </li>
      ))}
    </ul>
  );

  if (isMobile) {
    return (
      <div className="h-full overflow-auto px-4 pt-4 pb-6">
        <h1 className="text-lg font-semibold text-[var(--fg)]">Pensieve</h1>
        <p className="mt-0.5 mb-4 text-[13px] text-[var(--fg-muted)]">
          {onMedium === posts.length
            ? `${posts.length} articles, published on Medium`
            : `${posts.length} posts${onMedium > 0 ? `, ${onMedium} of them on Medium` : ''}`}
        </p>
        {list}
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <nav
        aria-label="Posts"
        className="w-60 shrink-0 overflow-auto border-r border-[var(--glass-edge)] p-2"
      >
        {list}
      </nav>
      <div className="min-w-0 flex-1 overflow-auto p-6">{current && <Article p={current} />}</div>
    </div>
  );
}
