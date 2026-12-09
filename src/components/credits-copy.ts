import type { Language } from '@/lib/i18n/direction';

export type CreditsCopy = {
  title: string;
  /** Says how many are banked. Takes the count, so each language can choose its own plural form. */
  balance: (count: number) => string;
  earn: string;
};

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
    earn: 'When you share a story and a person at Ma’aya reads it and publishes it, you get extra free AI questions. They are used after your free question of the day.',
  },
  ar: {
    title: 'أسئلة ذكاء اصطناعي زيادة',
    balance: arabicBalance,
    earn: 'لما تشارك حكاية وشخص من معايا يراجعها وينشرها، بتاخد أسئلة ذكاء اصطناعي مجانية زيادة. بتتستخدم بعد سؤالك المجاني بتاع اليوم.',
  },
};
