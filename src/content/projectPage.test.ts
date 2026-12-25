// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { getContent } from './load';
import {
  isArticle,
  plainText,
  projectKind,
  projectLinks,
  projectPath,
  projectSlug,
} from './projectPage';

describe('project pages', () => {
  it('builds short slugs and splits the title', () => {
    const p = { title: 'Vaffa Cosmo - NFT Marketplace' };
    expect(projectSlug(p)).toBe('vaffa-cosmo');
    expect(projectKind(p)).toBe('NFT Marketplace');
    expect(projectSlug({ title: 'BILL | Financial Operations Platform' })).toBe('bill');
  });

  it('gives every project page in the real content its own address', async () => {
    const { projects } = await getContent();
    const paths = projects.map(projectPath).filter(Boolean);
    expect(paths).toContain('/projects/it-support-assistant');
    expect(new Set(paths).size).toBe(paths.length);
    expect(projects.filter(isArticle).every((p) => projectPath(p) === undefined)).toBe(true);
  });

  it('has only well-formed links in the real content', async () => {
    const { projects, posts } = await getContent();
    const urls = [
      ...projects.flatMap((p) => projectLinks(p).map((l) => l.href)),
      ...posts.flatMap((p) => (p.external ? [p.external] : [])),
    ];
    for (const u of urls) {
      expect(new URL(u).protocol).toBe('https:');
      expect(u).not.toMatch(/['"\s]|%27/);
    }
  });

  it('names links by destination and never repeats one', async () => {
    const { projects } = await getContent();
    const bot = projects.find((p) => p.id === 'itchatbotassitant')!;
    expect(projectLinks(bot).map((l) => l.label)).toEqual(['GitHub', 'Article']);
    const fin = projects.find((p) => p.id === 'financethat')!;
    expect(projectLinks(fin).map((l) => l.label)).toEqual(['Live']);
  });

  it('strips html to text', () => {
    expect(plainText('<p>A &#x26; <b>B</b></p>')).toBe('A & B');
  });
});
