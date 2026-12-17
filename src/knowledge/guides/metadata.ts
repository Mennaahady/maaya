import type { Metadata } from 'next';
import { siteUrl } from '@/shared/site';
import type { Procedure } from '@/knowledge/procedures/types';
import { guideState } from './guides';
import { SEARCH_META } from './search-meta';
import { SEARCH_META_AR } from './search-meta-ar';

export type GuideLang = 'en' | 'ar';

const BRAND = { en: 'Ma’aya', ar: 'معايا' } as const;
const NOT_GOVERNMENT = { en: 'Ma’aya is not a government service.', ar: 'معايا مش جهة حكومية.' } as const;

/** Where a guide page lives. With no id, the list of guides. */
export const guidePath = (lang: GuideLang, id?: string): string => `${lang === 'ar' ? '/ar' : ''}/guides${id ? `/${id}` : ''}`;

/** The page's own address, and both language versions of it, so a search engine shows the right one. */
function addresses(lang: GuideLang, id?: string): Pick<Metadata, 'alternates'> {
  const site = siteUrl();
  if (!site) return {};
  return { alternates: { canonical: `${site}${guidePath(lang, id)}`, languages: { en: `${site}${guidePath('en', id)}`, ar: `${site}${guidePath('ar', id)}` } } };
}

export function guideMetadata(procedure: Procedure, lang: GuideLang): Metadata {
  const search = (lang === 'ar' ? SEARCH_META_AR : SEARCH_META)[procedure.id];
  return {
    title: `${search?.title ?? procedure.title[lang]} · ${BRAND[lang]}`,
    description: `${search?.description ?? `${procedure.title[lang]}.`} ${NOT_GOVERNMENT[lang]}`,
    ...addresses(lang, procedure.id),
    // A guide whose steps are being rechecked has nothing to show a search engine.
    ...(guideState(procedure, new Date()).kind === 'stale' ? { robots: { index: false } } : {}),
  };
}

const INDEX = {
  en: { title: 'Living in Egypt as a foreigner: visa and residency guides', description: 'Moving to Cairo or visiting Egypt: visa extension, residence permit, customs, SIM card and driving licence steps.' },
  ar: { title: 'دليل الأجانب في مصر: الإقامة والتأشيرة والأوراق', description: 'للمقيمين والزائرين في مصر: تمديد التأشيرة، الإقامة، الجمارك، شريحة الموبايل ورخصة القيادة.' },
} as const;

export const guideIndexMetadata = (lang: GuideLang): Metadata => ({
  title: `${INDEX[lang].title} · ${BRAND[lang]}`,
  description: `${INDEX[lang].description} ${NOT_GOVERNMENT[lang]}`,
  ...addresses(lang),
});
