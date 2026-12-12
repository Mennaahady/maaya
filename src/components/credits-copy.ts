import type { Language } from '@/lib/i18n/direction';

export type CreditsCopy = {
  title: string;
  /** Says how many are banked. Takes the count, so each language can choose its own plural form. */
  balance: (count: number) => string;
  earn: string;
  /** The top bar chip: what it says out loud, and the two short words beside the number. */
  chipTitle: (count: number) => string;
  chipLabel: string;
  chipAdd: string;
};

/** The count as the person reads numbers: Arabic digits in Arabic. */
export const formatCount = (count: number, language: Language) => (language === 'ar' ? new Intl.NumberFormat('ar-EG').format(count) : String(count));

/** Arabic has its own forms for one, two, 3 to 10, and 11 or more. */
function arabicBalance(count: number): string {
  const number = new Intl.NumberFormat('ar-EG').format(count);
  if (count === 1) return 'معاك سؤال ذكاء اصطناعي زيادة محفوظ.';
  if (count === 2) return 'معاك سؤالين ذكاء اصطناعي زيادة محفوظين.';
  if (count <= 10) return `معاك ${number} أسئلة ذكاء اصطناعي زيادة محفوظة.`;
  return `معاك ${number} سؤال ذكاء اصطناعي زيادة محفوظ.`;
}

export const creditsCopy: Record<Language, CreditsCopy> = {
  en: {
    title: 'Extra AI questions',
    balance: count => `You have ${count} extra AI ${count === 1 ? 'question' : 'questions'} banked.`,
    earn: 'When you share a story and a person at Ma’aya reads it and publishes it, you get extra free AI questions. Where you have a free question of the day, they are used after it. On the website, each one gives you one full answer.',
    chipTitle: count => (count === 0 ? 'No extra AI questions yet. Add your story to earn some.' : `${creditsCopy.en.balance(count)} Add a story to earn more.`),
    chipLabel: 'extra AI',
    chipAdd: 'Add story',
  },
  ar: {
    title: 'أسئلة ذكاء اصطناعي زيادة',
    balance: arabicBalance,
    earn: 'لما تشارك حكاية وشخص من معايا يراجعها وينشرها، بتاخد أسئلة ذكاء اصطناعي مجانية زيادة. لو ليك سؤال مجاني في اليوم، بتتستخدم بعده. وعلى الموقع، كل سؤال منها بيديك إجابة كاملة واحدة.',
    chipTitle: count => (count === 0 ? 'لسه معاك صفر أسئلة زيادة. ضيف حكايتك وخد أسئلة مجانية.' : `${arabicBalance(count)} ضيف حكاية تانية وخد أكتر.`),
    chipLabel: 'ذكاء زيادة',
    chipAdd: 'ضيف حكايتك',
  },
};
