import type { Language } from './direction';
import type { KeyValueStore } from '@/features/journey/storage';

/** The language the person picked, kept on this device. Only an explicit choice is saved, so a phone switched to another language later is still followed until the person picks one. */
export const LANGUAGE_KEY = 'maaya.language.v1';

/** Arabic when the phone lists Arabic first, otherwise English. */
export function phoneLanguage(languages: readonly string[]): Language {
  return languages[0]?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

/** The saved choice if there is one, otherwise the phone's language. */
export function loadLanguage(store: KeyValueStore | undefined, languages: readonly string[]): Language {
  let saved: string | null = null;
  try { saved = store?.getItem(LANGUAGE_KEY) ?? null; } catch { /* storage blocked: follow the phone */ }
  return saved === 'ar' || saved === 'en' ? saved : phoneLanguage(languages);
}

export function saveLanguage(store: KeyValueStore | undefined, language: Language): void {
  try { store?.setItem(LANGUAGE_KEY, language); } catch { /* nothing to do: the choice still holds for this visit */ }
}

/** The browser's language list, or an empty list on the server. */
export function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
}
