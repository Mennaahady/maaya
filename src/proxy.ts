import { NextResponse, type NextRequest } from 'next/server';
import { buildCsp, newNonce } from '@/infrastructure/http/csp';
import { parseBackendConfig } from '@/infrastructure/backend/config';
import { PAGE_LANGUAGE_HEADER, pageLanguage } from '@/infrastructure/http/page-language';

/**
 * Puts a Content-Security-Policy with a fresh nonce on every page of the website. Not used in the store
 * apps' bundled pages, which are static files with no server in front of them.
 */
export function proxy(request: NextRequest) {
  const nonce = newNonce();
  const config = parseBackendConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const csp = buildCsp({ nonce, dev: process.env.NODE_ENV === 'development', supabaseUrl: config?.url, upgradeInsecure: request.nextUrl.protocol === 'https:' });

  // Next.js reads the nonce from the request's policy while it renders, and puts it on its own scripts and styles.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);
  requestHeaders.set(PAGE_LANGUAGE_HEADER, pageLanguage(request.nextUrl.pathname));

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    // Pages only: not the API routes, static files, images or the icon, and not prefetches.
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
