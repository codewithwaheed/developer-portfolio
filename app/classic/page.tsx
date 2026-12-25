import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import type { Job, Post, Project } from '@/content/types';
import { getContent } from '@/content/load';
import {
  isArticle,
  projectKind,
  projectLinks,
  projectName,
  projectPath,
} from '@/content/projectPage';
import { siteConfig } from '@/config/site';
import { JsonLd, personJsonLd } from '@/seo/jsonLd';
import { baseOpenGraph } from '@/seo/metadata';

const title = `${siteConfig.name} · Classic view`;
const description = `Experience, projects, writing and contact details for ${siteConfig.name}, ${siteConfig.title}, on one page.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/classic' },
  openGraph: { ...baseOpenGraph, title, description, url: '/classic' },
};

const SECTIONS = [
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['writing', 'Writing'],
  ['contact', 'Contact'],
] as const;

const link =
  'text-[var(--accent)] underline decoration-[color-mix(in_srgb,var(--accent)_40%,transparent)] underline-offset-[3px] hover:decoration-current';
const rule = 'border-t border-[var(--rule)]';

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`grid scroll-mt-16 gap-x-10 gap-y-6 py-12 md:grid-cols-[9rem_1fr] ${rule}`}
    >
      <h2 id={`${id}-title`} className="text-[17px] font-semibold tracking-[-0.01em]">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function JobEntry({ job }: { job: Job }) {
  return (
    <li className="break-inside-avoid-page">
      <div className="flex items-start gap-4">
        {job.logo && (
          <Image
            src={job.logo}
            alt=""
            width={44}
            height={44}
            className="size-11 rounded-xl border border-[var(--rule)] bg-white object-cover"
          />
        )}
        <div className="min-w-0">
          <h3 className="text-[17px] leading-snug font-semibold">
            {job.title},{' '}
            <a href={job.url} className={link}>
              {job.company}
            </a>
          </h3>
          <p className="mt-0.5 text-sm text-[var(--fg-muted)] tabular-nums">
            {job.range}, {job.location}
          </p>
          {job.roles && (
            <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
              Promoted from {job.roles.at(-1)?.title} ({job.roles.at(-1)?.range})
            </p>
          )}
        </div>
      </div>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-[var(--fg-muted)] marker:text-[var(--accent)]">
        {job.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </li>
  );
}

function Links({ project }: { project: Project }) {
  return (
    <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {projectLinks(project).map((l) => (
        <a key={l.href} href={l.href} className={link}>
          {l.label}
          <span className="sr-only">: {projectName(project)}</span>
        </a>
      ))}
    </p>
  );
}

function FeaturedProject({ project }: { project: Project }) {
  return (
    <li className="break-inside-avoid">
      {project.cover && (
        <Image
          src={project.cover}
          alt=""
          width={1280}
          height={720}
          sizes="(max-width: 640px) 92vw, 380px"
          className="aspect-video w-full rounded-2xl border border-[var(--rule)] object-cover print:hidden"
        />
      )}
      <h3 className="mt-4 text-[17px] font-semibold">
        <Link href={projectPath(project) ?? '/'} className="hover:underline">
          {projectName(project)}
        </Link>
      </h3>
      <p className="text-sm text-[var(--fg-muted)]">
        {[projectKind(project), project.company].filter(Boolean).join(', ')}
      </p>
      <div
        className="mt-2 text-[15px] leading-relaxed text-[var(--fg-muted)]"
        dangerouslySetInnerHTML={{ __html: project.description }}
      />
      <p className="mt-2 text-sm text-[var(--fg-faint)]">{project.tech.join(', ')}</p>
      <Links project={project} />
    </li>
  );
}

function PostEntry({ post }: { post: Post }) {
  const year = post.date.slice(0, 4);
  return (
    <li className="flex items-baseline justify-between gap-6 py-3">
      <a href={post.external ?? `/pensieve/${post.slug}`} className={`${link} leading-snug`}>
        {post.title}
      </a>
      <time dateTime={post.date} className="text-sm text-[var(--fg-faint)] tabular-nums">
        {year}
      </time>
    </li>
  );
}

/** One fast page with everything on it, for recruiters in a hurry. Also prints cleanly. */
export default async function Classic() {
  const content = await getContent();
  const { about, jobs, posts } = content;
  const featured = content.projects.filter((p) => p.featured);
  // Article-only entries are already listed under Writing.
  const others = content.projects.filter((p) => !p.featured && !isArticle(p));

  return (
    <div className="classic min-h-screen text-[var(--fg)]">
      <JsonLd data={personJsonLd(content)} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-solid)] focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <nav
        aria-label="Sections"
        className="sticky top-0 z-10 border-b border-[var(--rule)] bg-[var(--solid-bg)] print:hidden"
      >
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between gap-6 px-5 text-sm">
          <ul className="flex gap-5">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="py-2 text-[var(--fg-muted)] hover:text-[var(--fg)]">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Link href="/" className="hidden font-medium whitespace-nowrap sm:block">
            <span aria-hidden className="text-[var(--accent)]">
              ◆
            </span>{' '}
            Open AgentOS
          </Link>
        </div>
      </nav>

      <main id="main" className="mx-auto max-w-4xl px-5">
        <header className="grid gap-8 py-14 sm:grid-cols-[1fr_auto] sm:items-start md:py-20 print:py-4">
          <div>
            <h1 className="text-[clamp(2.4rem,7vw,4rem)] leading-[1.02] font-semibold tracking-[-0.04em]">
              {siteConfig.name}
            </h1>
            <p className="mt-3 text-xl text-[var(--fg-muted)]">
              {siteConfig.title}
              {jobs[0] && ` at ${jobs[0].company}`}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
              <a
                href={siteConfig.bookingUrl}
                className="rounded-full bg-[var(--accent-solid)] px-5 py-2.5 text-sm font-medium text-white hover:brightness-110"
              >
                Book a free consultation
              </a>
              <a
                href="/resume.pdf"
                className="rounded-full bg-[var(--control)] px-5 py-2.5 text-sm font-medium hover:bg-[var(--hover)]"
              >
                Read the resume
              </a>
              <Link href="/" className={`${link} px-2 py-2.5 text-sm sm:hidden`}>
                Open AgentOS
              </Link>
            </div>
          </div>
          <Image
            src={about.photo}
            alt={siteConfig.name}
            width={176}
            height={176}
            priority
            className="order-first size-28 rounded-[28px] object-cover sm:order-none sm:size-44 sm:rounded-[40px]"
          />
        </header>

        <section
          aria-label="About"
          className={`grid gap-x-10 gap-y-6 py-12 md:grid-cols-[9rem_1fr] ${rule}`}
        >
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">About</h2>
          <div>
            <div
              className="max-w-[65ch] space-y-4 leading-relaxed text-[var(--fg-muted)] [&_a]:text-[var(--accent)] [&_a]:underline [&_a]:underline-offset-[3px]"
              dangerouslySetInnerHTML={{ __html: about.html }}
            />
            <ul className="mt-4 flex max-w-[65ch] flex-wrap gap-1.5">
              {about.skills.map((s) => (
                <li key={s} className="rounded-lg bg-[var(--control)] px-2.5 py-1 text-sm">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Section id="experience" title="Experience">
          <ol className="max-w-[68ch] space-y-10">
            {jobs.map((j) => (
              <JobEntry key={j.slug} job={j} />
            ))}
          </ol>
        </Section>

        <Section id="projects" title="Projects">
          <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
            {featured.map((p) => (
              <FeaturedProject key={p.id} project={p} />
            ))}
          </ul>
          {others.length > 0 && (
            <>
              <h3 className="mt-12 text-[15px] font-semibold">More work</h3>
              <ul className="mt-2 divide-y divide-[var(--rule)]">
                {others.map((p) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-6 py-3">
                    <Link href={projectPath(p) ?? '/'} className={`${link} leading-snug`}>
                      {p.title}
                    </Link>
                    <span className="text-right text-sm text-[var(--fg-faint)]">{p.company}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>

        {posts.length > 0 && (
          <Section id="writing" title="Writing">
            <ul className="-mt-3 divide-y divide-[var(--rule)]">
              {posts.map((p) => (
                <PostEntry key={p.slug} post={p} />
              ))}
            </ul>
          </Section>
        )}

        <Section id="contact" title="Contact">
          <p className="text-2xl font-semibold tracking-[-0.02em] break-words">
            <a href={`mailto:${siteConfig.email}`} className={link}>
              {siteConfig.email}
            </a>
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            {siteConfig.socials.map((s) => (
              <li key={s.name}>
                <a href={s.url} className={link}>
                  {s.name}
                </a>
              </li>
            ))}
            <li>
              <a href={siteConfig.bookingUrl} className={link}>
                Book a call
              </a>
            </li>
          </ul>
        </Section>
      </main>
    </div>
  );
}
