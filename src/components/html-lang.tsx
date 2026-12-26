'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { pageLanguage } from '@/infrastructure/http/page-language';

/**
 * The root layout stays put when a reader clicks from one page to another, so the language it put on <html> is the
 * first page's. This keeps it right after a click. The home page is skipped: it sets <html lang> and dir itself from the reader's choice.
 */
export function HtmlLang() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === '/') return;
    document.documentElement.lang = pageLanguage(pathname);
  }, [pathname]);
  return null;
}
