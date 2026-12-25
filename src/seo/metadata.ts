import { siteConfig } from '@/config/site';

export const siteTitle = `${siteConfig.name} · ${siteConfig.title}`;
export const siteDescription =
  'Waheed Ahmed is a Staff Software Engineer building AI agents and LLM features on scalable Node.js, React and AWS platforms. Explore his work in AgentOS, a portfolio his agent can drive.';

export const ogImage = (path = '/og', alt = siteTitle) => ({
  url: path,
  width: 1200,
  height: 630,
  alt,
});

/** Next shallow-merges openGraph, so every override must spread this to keep image and site name. */
export const baseOpenGraph = {
  siteName: siteConfig.name,
  images: [ogImage()],
  type: 'website' as const,
};
