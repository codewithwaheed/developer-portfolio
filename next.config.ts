import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  async redirects() {
    return [
      { source: '/archive', destination: '/?app=projects', permanent: true },
      { source: '/pensieve', destination: '/?app=pensieve', permanent: true },
      { source: '/pensieve/tags/:tag*', destination: '/?app=pensieve', permanent: true },
      // Old posts that were taken down: send visitors to the post list instead of a 404.
      ...[
        'clickable-cards',
        'dark-mode-toggle',
        'docker-compose-error',
        'wordpress-publish-error',
      ].map((slug) => ({
        source: `/pensieve/${slug}`,
        destination: '/?app=pensieve',
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
