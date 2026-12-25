import { getContent, getProjectBySlug } from '@/content/load';
import { projectKind, projectName, projectPath, projectSlug } from '@/content/projectPage';
import { renderOgImage } from '@/seo/ogImage';

export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  const { projects } = await getContent();
  return projects.filter(projectPath).map((p) => ({ slug: projectSlug(p) }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const project = await getProjectBySlug((await params).slug);
  if (!project) return new Response(null, { status: 404 });
  const kind = projectKind(project);
  return renderOgImage({
    eyebrow: 'projects/',
    title: projectName(project),
    subtitle: [kind, project.company && `built at ${project.company}`].filter(Boolean).join(', '),
    chips: project.tech.slice(0, 4),
    image: project.cover ? { src: project.cover, shape: 'cover' } : null,
  });
}
