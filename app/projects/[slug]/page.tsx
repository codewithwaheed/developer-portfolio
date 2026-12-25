import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getContent, getProjectBySlug } from '@/content/load';
import { plainText, projectLinks, projectPath, projectSlug } from '@/content/projectPage';
import { siteConfig } from '@/config/site';
import { AgentOS } from '@/os/shell/AgentOS';
import { HideWhenHydrated } from '@/seo/HideWhenHydrated';
import { JsonLd, projectJsonLd } from '@/seo/jsonLd';
import { baseOpenGraph, ogImage } from '@/seo/metadata';
import { NoScriptShell } from '@/seo/NoScriptShell';

type Params = { slug: string };

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Params[]> {
  const { projects } = await getContent();
  return projects.filter(projectPath).map((p) => ({ slug: projectSlug(p) }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return {};
  const title = `${project.title} · ${siteConfig.name}`;
  const description = plainText(project.description);
  const url = `/projects/${slug}`;
  const image = ogImage(`/og/${slug}`, project.title);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...baseOpenGraph, title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

/** A project's real URL: the OS opens on it; crawlers and no-JS visitors get this article. */
export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const [content, project] = await Promise.all([
    getContent(),
    getProjectBySlug((await params).slug),
  ]);
  if (!project) notFound();
  return (
    <>
      <NoScriptShell />
      <JsonLd data={projectJsonLd(project)} />
      <AgentOS content={content} initialDeepLink={{ app: 'projects', project: project.id }} />
      <HideWhenHydrated>
        <main className="mx-auto max-w-2xl px-5 py-10 text-[var(--fg)]">
          <p className="text-sm">
            <Link href="/classic" className="text-[var(--accent)] underline underline-offset-2">
              All work by {siteConfig.name}
            </Link>
          </p>
          <article className="mt-4">
            <h1 className="text-3xl font-semibold">{project.title}</h1>
            {project.company && (
              <p className="mt-1 text-sm text-[var(--fg-faint)]">Built at {project.company}</p>
            )}
            <div
              className="mt-6 space-y-3 leading-relaxed text-[var(--fg-muted)]"
              dangerouslySetInnerHTML={{ __html: project.description }}
            />
            <p className="mt-4 text-sm text-[var(--fg-muted)]">Tech: {project.tech.join(', ')}</p>
            <p className="mt-4 flex gap-4 text-sm">
              {projectLinks(project).map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="text-[var(--accent)] underline underline-offset-2"
                >
                  {l.label}
                </a>
              ))}
            </p>
          </article>
        </main>
      </HideWhenHydrated>
    </>
  );
}
