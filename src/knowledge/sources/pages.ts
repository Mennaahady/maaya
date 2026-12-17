import type { Procedure } from '@/knowledge/procedures/types';

export type SourcePage = { url: string; procedures: string[]; reviewBy: string };

/** Every distinct official page the catalog cites, with the services built on it and the earliest review-by day. */
export function sourcePages(catalog: Procedure[]): SourcePage[] {
  const pages = new Map<string, SourcePage>();
  for (const procedure of catalog) {
    for (const source of procedure.sources) {
      // A notice photographed at an office is not a page that can be opened again.
      if (source.url.startsWith('notice:')) continue;
      const page = pages.get(source.url) ?? { url: source.url, procedures: [], reviewBy: source.reviewBy };
      if (!page.procedures.includes(procedure.id)) page.procedures.push(procedure.id);
      if (source.reviewBy < page.reviewBy) page.reviewBy = source.reviewBy;
      pages.set(source.url, page);
    }
  }
  return [...pages.values()].sort((a, b) => a.url.localeCompare(b.url));
}
