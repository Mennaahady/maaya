import type { NextConfig } from 'next';
import { MONETIZATION } from './src/features/plus/monetization';

// MAAYA_NATIVE_BUILD=1 builds the static pages that are bundled inside the Google Play and App Store apps
// (see capacitor.config.ts and docs/STORE_BUILD.md). A static export cannot contain server routes, so the
// two API routes are left out by only treating .tsx and .jsx files as pages and routes: route.ts is skipped.
// The bundled app calls those routes on the deployed website instead (NEXT_PUBLIC_API_BASE).
// Pages only the website has, such as the English guides for search engines, are named page.web.tsx: the
// website reads them, the app build skips them (a static export cannot hold their open-ended addresses).
//
// Without it the app builds for a Node host such as Vercel, with the API routes.
const nativeBuild = process.env.MAAYA_NATIVE_BUILD === '1';
// STEPS_NEED_PLUS=1 locks the website: its screens get the preview copy of the catalog, so later steps and fees are
// never sent to a browser. The phone app build above always carries the whole catalog.
// It works only while MONETIZATION is on (src/features/plus/monetization.ts), the same condition as stepsLocked().
const lockSteps = MONETIZATION && process.env.STEPS_NEED_PLUS === '1';

const nextConfig: NextConfig = nativeBuild
  ? { output: 'export', trailingSlash: true, images: { unoptimized: true }, pageExtensions: ['tsx', 'jsx'] }
  : {
      pageExtensions: ['web.tsx', 'tsx', 'ts', 'jsx', 'js'],
      ...(lockSteps ? { turbopack: { resolveAlias: { '@/knowledge/procedures/app-catalog': './src/knowledge/procedures/app-catalog.preview.ts' } } } : {}),
      // Only the live website may be listed by a search engine. Test copies and a developer's machine are kept out.
      async headers() {
        // The store apps read this from inside the app, and must always see the latest (scripts/vercel-build.mjs).
        const appUpdate = { source: '/app-update/latest.json', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }, { key: 'Cache-Control', value: 'no-store' }] };
        const noindex = { key: 'X-Robots-Tag', value: 'noindex, nofollow' };
        return [
          {
            source: '/:path*',
            headers: [
              ...(process.env.VERCEL_ENV === 'production' ? [] : [noindex]),
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              // Nobody frames the site, and the page asks the browser for location only for itself.
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
              { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()' },
              { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
            ],
          },
          // The moderators' page is never listed, whatever the rule above says.
          { source: '/moderate', headers: [noindex] },
          // The partner list is public, and the store apps read it from their own origin.
          appUpdate,
          { source: '/partners/list.json', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] },
        ];
      },
    };
export default nextConfig;
