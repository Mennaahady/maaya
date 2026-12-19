/**
 * A plain "how much is it" is answered from the fee list itself: no model, no waiting, no charge for one, and no
 * chance of a figure being written wrong. It is deliberately narrow. A service is named here, never guessed by
 * search, and anything asked along with the fee goes to the model as before.
 */
import type { Audience } from '@/features/audience/audience';
import type { Procedure } from '@/knowledge/procedures/types';
import type { Knowledge, Passage } from '@/knowledge/sources/knowledge';
import type { AgentAnswer } from './answer';
import { isUrgent } from './urgent';

type Language = 'en' | 'ar';

/** As urgent.ts writes it: one spelling for hamzas, final letters and vowel marks. */
const normalise = (text: string) => text.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[؟?!.،,]/g, ' ').replace(/\s+/g, ' ').trim();

const FEE = /\bhow much\b|\bfees?\b|\bcosts?\b|\bprices?\b|بكام|بكم(?![\u0621-\u064A])|رسوم|سعر|تمن|تكلفه|مصاريف|\bb ?kam\b|\bbe ?kam\b/;
/** Anything else asked at the same time. */
const MORE = /\bhow (do|can|long)\b|\bwhere\b|\bwhen\b|\bpapers?\b|\bdocuments?\b|\bsteps?\b|\brequired\b|\bbring\b|\band (what|how|where)\b|ازاي|فين|امتي|قد ايه|ورق|اوراق|المطلوب|مستندات|خطوات|محتاج ايه|ezay|feen|emta|wara2/;
const LOST = /\b(lost|stolen|damaged|broken)\b|ضاع|مفقود|بدل فاقد|فاقد|تالف|ضايع|day3|daya3/;
const DAMAGED = /\b(damaged|broken)\b|تالف|باظ/;
const NEW = /\b(new|first|issue|get)\b|جديد|استخراج|اطلع|gedid|gdid/;
const RENEW = /\brenew|تجديد|اجدد|جدد|agadded|agadad|tagdid|tagded/;

type Subject = { named: RegExp; not?: RegExp; services(text: string): string[] };

const SUBJECTS: Subject[] = [
  { named: /passport|باسبور|جواز (ال)?سفر|(^| )(ال)?جواز($| )|basbor/, not: /visa|تاشيره|زوج|marri/,
    services: text => (LOST.test(text) ? ['passport-replacement'] : NEW.test(text) || RENEW.test(text) ? ['passport-new'] : ['passport-new', 'passport-replacement']) },
  { named: /national id|\bid card\b|(^| )(ال)?بطاقه|بطاقتي|beta2a|beta2t/, not: /تموين|ration|ضريب|tax|اعاقه|disab|متكامله|بنك|bank|credit|عضويه|passport|باسبور/,
    services: text => (RENEW.test(text) ? ['national-id-renew'] : DAMAGED.test(text) ? ['national-id-damaged'] : LOST.test(text) ? ['national-id-lost'] : ['national-id-renew', 'national-id-lost', 'national-id-damaged']) },
  { named: /international (driving )?(permit|licen[cs]e)|international driving|رخصه (قياده )?دوليه/, services: () => ['international-driving-permit'] },
  { named: /metro|مترو/, not: /monorail|مونوريل/,
    services: text => (/subscription|اشتراك|monthly|quarterly|yearly|شهري|سنوي|eshterak/.test(text) ? ['metro-subscription'] : ['metro-tickets']) },
  { named: /disability card|integrated services card|بطاقه الخدمات المتكامله/, services: () => ['disability-card'] },
  { named: /movements? certificate|شهاده (ال)?تحركات/, services: () => ['movements-certificate'] },
  { named: /attest|تصديق/, not: /embass|سفاره|قنصل|consul|university|جامع/, services: () => ['mfa-attestation'] },
  { named: /work permit|(تصريح|ترخيص) (ال)?عمل/, not: /مصري .*بره|abroad|للخارج|سفر/, services: () => ['foreigner-work-permit'] },
];

export type DirectInput = { question: string; language: Language; audience: Audience | null; catalog: Procedure[]; knowledge: Knowledge };
export type DirectAnswer = Extract<AgentAnswer, { kind: 'answer' }>;

export function directFee({ question, language, audience, catalog, knowledge }: DirectInput): DirectAnswer | null {
  const text = normalise(question);
  if (text.length > 80 || !FEE.test(text) || MORE.test(text) || isUrgent(question)) return null;
  const matched = SUBJECTS.filter(subject => subject.named.test(text) && !subject.not?.test(text));
  // Two things named is a question about both, or about neither: the model can tell.
  if (matched.length !== 1) return null;

  const ids = matched[0].services(text);
  const lines: string[] = [];
  const passages: Passage[] = [];
  for (const id of ids) {
    const procedure = catalog.find(item => item.id === id);
    if (!procedure || (audience && !procedure.audiences.includes(audience))) return null;
    const fees = knowledge.passages.filter(passage => passage.procedureId === id && passage.kind === 'fee');
    // No fee to show: out of date, or a locked preview.
    if (fees.length === 0) return null;
    lines.push(`${procedure.title[language]} [${fees[0].sourceId}].`);
    for (const fee of fees) lines.push(`${fee.text[language].replace(/\.$/, '')} [${fee.sourceId}].`);
    passages.push(...fees);
  }
  const citations = [...new Set(passages.map(passage => passage.sourceId))].map(sourceId => {
    const { id, title, publisher, url, checkedAt } = knowledge.sources[sourceId];
    return { id, title, publisher, url, checkedAt };
  });
  return { kind: 'answer', direct: true, text: lines.join('\n'), citations, passages };
}
