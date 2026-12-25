import { getContent } from '@/content/load';
import { AgentOS } from '@/os/shell/AgentOS';
import { SeoContent } from '@/seo/SeoContent';
import { JsonLd, personJsonLd } from '@/seo/jsonLd';
import { NoScriptShell } from '@/seo/NoScriptShell';
import { HideWhenHydrated } from '@/seo/HideWhenHydrated';

export default async function Home() {
  const content = await getContent();
  return (
    <>
      <NoScriptShell />
      <JsonLd data={personJsonLd(content)} />
      <AgentOS content={content} />
      <HideWhenHydrated>
        <SeoContent content={content} />
      </HideWhenHydrated>
    </>
  );
}
