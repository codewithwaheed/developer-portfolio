import { siteConfig } from '@/config/site';
import { getContent } from '@/content/load';
import { plainText, projectLinks, projectPath } from '@/content/projectPage';

export const dynamic = 'force-static';

/** The whole portfolio as markdown, for AI assistants a recruiter might ask about Waheed. */
export async function GET() {
  const { about, jobs, projects, posts } = await getContent();
  const abs = (path: string) => `${siteConfig.url}${path}`;
  const lines = [
    `# ${siteConfig.name}`,
    '',
    `> ${siteConfig.title}. ${plainText(about.html)}`,
    '',
    `Skills: ${about.skills.join(', ')}`,
    '',
    '## Experience',
    ...jobs.flatMap((j) => [
      '',
      `### ${j.title}, ${j.company} (${j.range}, ${j.location})`,
      ...(j.roles ? [`Roles: ${j.roles.map((r) => `${r.title} (${r.range})`).join('; ')}`] : []),
      ...j.bullets.map((b) => `- ${b}`),
    ]),
    '',
    '## Projects',
    '',
    ...projects.map((p) => {
      const url = projectPath(p) ? abs(projectPath(p)!) : projectLinks(p)[0]?.href;
      const name = url ? `[${p.title}](${url})` : p.title;
      return `- ${name}: ${plainText(p.description)} Tech: ${p.tech.join(', ')}.`;
    }),
    '',
    '## Writing',
    '',
    ...posts.map(
      (p) => `- [${p.title}](${p.external ?? abs(`/pensieve/${p.slug}`)}): ${p.description}`,
    ),
    '',
    '## Contact',
    '',
    `- Email: ${siteConfig.email}`,
    `- [Book a consultation](${siteConfig.bookingUrl})`,
    `- [Resume (PDF)](${abs('/resume.pdf')})`,
    ...siteConfig.socials.map((s) => `- [${s.name}](${s.url})`),
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
