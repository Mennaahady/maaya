import type { NextConfig } from 'next';

// MASHYA_STATIC_EXPORT=1 builds a static site (Firebase Hosting). Without it the app builds for a
// Node host such as Vercel. Static export does not support headers(); Firebase sets them in firebase.json.
const staticExport = process.env.MASHYA_STATIC_EXPORT === '1';

const nextConfig: NextConfig = staticExport
  ? { output: 'export', images: { unoptimized: true } }
  : {
      // Test site: keep it out of search engines until launch.
      async headers() {
        return [
          {
            source: '/:path*',
            headers: [
              { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
              { key: 'X-Content-Type-Options', value: 'nosniff' },
            ],
          },
        ];
      },
    };
export default nextConfig;
