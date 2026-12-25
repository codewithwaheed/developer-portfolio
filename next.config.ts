import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // resume.app frames /resume.pdf from this origin; nobody else may frame the site.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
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
