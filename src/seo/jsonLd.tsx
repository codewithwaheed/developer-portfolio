import type { PortfolioContent, Project } from '@/content/types';
import { plainText, projectName, projectPath } from '@/content/projectPage';
import { siteConfig } from '@/config/site';

const personId = `${siteConfig.url}/#person`;

/** Who Waheed is, in the vocabulary search engines and AI crawlers read. */
export function personJsonLd({ about, jobs }: Pick<PortfolioContent, 'about' | 'jobs'>) {
  const current = jobs.find((j) => /present/i.test(j.range));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': personId,
        name: siteConfig.name,
        jobTitle: siteConfig.title,
        url: siteConfig.url,
        image: `${siteConfig.url}${about.photo}`,
        email: `mailto:${siteConfig.email}`,
        sameAs: siteConfig.socials.map((s) => s.url),
        knowsAbout: about.skills,
        ...(current
          ? { worksFor: { '@type': 'Organization', name: current.company, url: current.url } }
          : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${siteConfig.url}/#website`,
        url: siteConfig.url,
        name: siteConfig.name,
        author: { '@id': personId },
      },
    ],
  };
}

export function projectJsonLd(p: Project) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: projectName(p),
    description: plainText(p.description),
    url: `${siteConfig.url}${projectPath(p)}`,
    keywords: [...p.tags, ...p.tech].join(', '),
    contributor: { '@type': 'Person', '@id': personId, name: siteConfig.name },
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // "<" escaped so content can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
