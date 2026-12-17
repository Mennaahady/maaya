import type { Localized } from './types';

/** The topics the list of procedures is grouped under. Order here is the order people see. */
export const CATEGORIES = [
  { id: 'papers', label: { en: 'ID and civil records', ar: 'الهوية والأوراق المدنية' } },
  { id: 'travel', label: { en: 'Passports and travel', ar: 'الجوازات والسفر' } },
  { id: 'benefits', label: { en: 'Ration card and insurance', ar: 'التموين والتأمينات' } },
  { id: 'work', label: { en: 'Jobs and hiring', ar: 'الشغل والتعيين' } },
  { id: 'driving', label: { en: 'Cars and driving', ar: 'السيارات والقيادة' } },
  { id: 'transport', label: { en: 'Metro and public transport', ar: 'المترو والمواصلات' } },
  { id: 'legal', label: { en: 'Power of attorney and notary', ar: 'التوكيلات والتوثيق' } },
  { id: 'property', label: { en: 'Property', ar: 'العقارات' } },
  { id: 'utilities', label: { en: 'Phone, water, electricity and gas', ar: 'التليفون والمياه والكهرباء والغاز' } },
  { id: 'military', label: { en: 'Military service', ar: 'التجنيد' } },
  { id: 'education', label: { en: 'Education', ar: 'التعليم' } },
  { id: 'visiting', label: { en: 'Visas and residence', ar: 'التأشيرات والإقامة' } },
  { id: 'customs', label: { en: 'Customs and baggage', ar: 'الجمارك والأمتعة' } },
  { id: 'help', label: { en: 'Help numbers', ar: 'أرقام المساعدة' } },
] as const satisfies readonly { id: string; label: Localized }[];

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export const categoryLabel = (id: CategoryId): Localized => CATEGORIES.find(category => category.id === id)?.label ?? { en: id, ar: id };
