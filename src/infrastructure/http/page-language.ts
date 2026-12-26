/** The request header the proxy sets so the root layout can put the page's language on <html>. */
export const PAGE_LANGUAGE_HEADER = 'x-page-lang';

export type PageLanguage = 'ar' | 'en';

/** The Arabic pages live under /ar. Anything else, including a path that only starts with the letters ar, is English. */
export function pageLanguage(pathname: string): PageLanguage {
  return pathname === '/ar' || pathname.startsWith('/ar/') ? 'ar' : 'en';
}
