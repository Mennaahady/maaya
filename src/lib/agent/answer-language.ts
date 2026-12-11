import { isArabic } from '@/lib/search/search';

/** The language to answer in: Arabic for a question in Arabic letters, otherwise the app's language. */
export function answerLanguage(question: string, language: 'en' | 'ar'): 'en' | 'ar' {
  return isArabic(question) ? 'ar' : language;
}
