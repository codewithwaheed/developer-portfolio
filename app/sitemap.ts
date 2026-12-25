import type { MetadataRoute } from 'next';
import { getContent } from '@/content/load';
import { projectPath } from '@/content/projectPage';
import { siteConfig } from '@/config/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { posts, projects } = await getContent();
  return [
    { url: `${siteConfig.url}/` },
    { url: `${siteConfig.url}/classic` },
    ...projects.flatMap((p) => {
      const path = projectPath(p);
      return path ? [{ url: `${siteConfig.url}${path}` }] : [];
    }),
    ...posts
      .filter((p) => !p.external)
      .map((p) => ({
        url: `${siteConfig.url}/pensieve/${p.slug}`,
        lastModified: new Date(p.date),
      })),
  ];
}
