// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { getContent, getPost } from './load';

describe('getContent', () => {
  it('orders jobs newest first', async () => {
    const c = await getContent();
    expect(c.jobs.map((j) => j.company)).toEqual(['10Pearls', 'Renesis Tech', 'WebWrite']);
    expect(c.jobs[0].bullets.length).toBeGreaterThan(0);
  });

  it('merges featured projects with their archive twins', async () => {
    const c = await getContent();
    expect(c.projects.filter((p) => p.featured)).toHaveLength(4);
    const ids = c.projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const fin = c.projects.find((p) => p.id === 'financethat');
    expect(fin?.cover).toBe('/content/featured/FinanceThat/demo.png');
    expect(fin?.company).toBe('Renesis Tech');
  });

  it('tags projects', async () => {
    const c = await getContent();
    expect(c.projects.find((p) => p.id === 'itchatbotassitant')?.tags).toContain('ai');
  });

  it('keeps only posts from 2023 on', async () => {
    const c = await getContent();
    expect(c.posts.length).toBeGreaterThan(0);
    expect(c.posts.every((p) => p.date >= '2023')).toBe(true);
    // Hosted posts carry their text; Medium articles link out instead.
    expect(c.posts.filter((p) => !p.external).every((p) => p.html.length > 0)).toBe(true);
  });

  it('loads Medium articles as linked posts', async () => {
    const c = await getContent();
    const medium = c.posts.filter((p) => p.external);
    expect(medium).toHaveLength(6);
    for (const p of medium) {
      expect(p.external).toMatch(/^https:\/\/medium\.com\//);
      expect(p.external).not.toContain('source=');
      expect(p.readTime).toBeGreaterThan(0);
      expect(p.description.length).toBeGreaterThan(0);
    }
    // Newest first, across hosted and Medium posts.
    const dates = c.posts.map((p) => p.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it('loads about copy and skills', async () => {
    const c = await getContent();
    expect(c.about.skills).toContain('TypeScript');
    expect(c.about.photo).toBe('/me.jpg');
    expect(c.about.html).toContain('<p>');
  });

  it('is memoised', async () => {
    expect(await getContent()).toBe(await getContent());
  });
});

describe('getPost', () => {
  it('finds a post by slug and returns null otherwise', async () => {
    expect((await getPost('rate-limiting-middleware-express'))?.title).toBe(
      'Building a Rate Limiting Middleware for Node.js and Express',
    );
    expect(await getPost('nope')).toBeNull();
  });
});
