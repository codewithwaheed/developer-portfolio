import { siteConfig } from '@/config/site';
import { getContent } from '@/content/load';
import { renderOgImage } from '@/seo/ogImage';

export const dynamic = 'force-static';

export async function GET() {
  const { about } = await getContent();
  return renderOgImage({
    eyebrow: 'AgentOS',
    title: siteConfig.name,
    subtitle: `${siteConfig.title}. A portfolio you can explore, or let his agent drive.`,
    chips: ['AI Agents', 'LLM', 'Node.js', 'React.js', 'AWS'].filter((s) =>
      about.skills.includes(s),
    ),
    image: { src: about.photo, shape: 'portrait' },
  });
}
