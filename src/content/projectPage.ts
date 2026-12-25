import type { Project } from './types';

/** "Vaffa Cosmo - NFT Marketplace" -> "Vaffa Cosmo" */
export function projectName(p: Pick<Project, 'title'>): string {
  return p.title.split(/\s[-|]\s/)[0].trim();
}

/** The part of the title after the name: "NFT Marketplace". */
export function projectKind(p: Pick<Project, 'title'>): string | undefined {
  return p.title.split(/\s[-|]\s/)[1]?.trim();
}

/** URL slug, from the name only so the address stays short and readable. */
export function projectSlug(p: Pick<Project, 'title'>): string {
  return projectName(p)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const isMedium = (url: string | undefined) => {
  try {
    const host = new URL(url ?? '').hostname;
    return host === 'medium.com' || host.endsWith('.medium.com');
  } catch {
    return false;
  }
};

/** Archive entries that only point at an article: they live on Medium, so they get no page. */
export function isArticle(p: Project): boolean {
  return !p.featured && !p.github && isMedium(p.external);
}

export function projectPath(p: Project): string | undefined {
  return isArticle(p) ? undefined : `/projects/${projectSlug(p)}`;
}

export interface ProjectLink {
  label: string;
  href: string;
}

/** Outbound links, each named for what it opens. */
export function projectLinks(p: Project): ProjectLink[] {
  const links: ProjectLink[] = [];
  if (p.github) links.push({ label: 'GitHub', href: p.github });
  if (p.external)
    links.push({ label: isMedium(p.external) ? 'Article' : 'Live', href: p.external });
  if (p.cta && p.cta !== p.external) links.push({ label: 'Article', href: p.cta });
  return links;
}

/** Plain text from loader-made html, for meta tags, previews and llms.txt. */
export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;|&#x3C;/g, '<')
    .replace(/&gt;|&#x3E;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;|&#x26;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}
