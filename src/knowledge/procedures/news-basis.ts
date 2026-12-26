import type { Localized, Procedure, Source, Step } from './types';

/**
 * Guides that rest on news reports alone. A news report points to a rule; it is not the rule, and a rule can
 * change after the report. Each of these guides carries a note that says what it rests on and when, shown above
 * its steps so a person reads it before the papers and the fees. It is a field of its own, not a step, so it is
 * never numbered and never saved to a checklist. A guide with an official source for part of it says which part.
 */
const alone = (reports: Localized): Localized => ({
  en: `This guide follows ${reports.en}, because we found no official text for it. Papers, fees and time limits may have changed, so check with the office or company before you go.`,
  ar: `الدليل ده مبني على ${reports.ar}، لأننا ملقيناش نص رسمي ليه. الورق والرسوم والمدد ممكن تكون اتغيرت، فاتأكد من الجهة قبل ما تروح.`,
});

const BASIS: Record<string, Localized> = {
  'medical-form-111': alone({ en: 'a September 2026 news report', ar: 'تقرير صحفي من سبتمبر 2026' }),
  'state-treatment': alone({ en: 'news reports from January 2025 and November 2026', ar: 'تقارير صحفية من يناير 2025 ونوفمبر 2026' }),
  'marriage-egyptians': alone({ en: 'news reports from 2019 to July 2026', ar: 'تقارير صحفية من 2019 لحد يوليو 2026' }),
  'gas-new-connection': {
    en: 'Apart from the instalments, this guide follows an April 2025 news report, because we found no official text for the rest. Papers, fees and time limits may have changed, so check with the gas company before you go.',
    ar: 'غير التقسيط، الدليل ده مبني على تقرير صحفي من أبريل 2025، لأننا ملقيناش نص رسمي لباقي المعلومات. الورق والرسوم والمدد ممكن تكون اتغيرت، فاتأكد من شركة الغاز قبل ما تروح.',
  },
  'gas-name-change': alone({ en: 'a September 2024 news report', ar: 'تقرير صحفي من سبتمبر 2024' }),
  'divorce-steps': alone({ en: 'news reports from 2023 to March 2026', ar: 'تقارير صحفية من 2023 لحد مارس 2026' }),
  'inheritance-declaration': alone({ en: 'an August 2026 news report', ar: 'تقرير صحفي من أغسطس 2026' }),
  'electricity-name-change': alone({ en: 'news reports from August 2025 and December 2026', ar: 'تقارير صحفية من أغسطس 2025 وديسمبر 2026' }),
  'custody-maintenance': alone({ en: 'news reports from 2022 to November 2026', ar: 'تقارير صحفية من 2022 لحد نوفمبر 2026' }),
  'consumer-complaint': {
    en: 'Apart from the hotline, this guide follows news reports from 2020 to November 2026, because we found no official text for the rest. Time limits and papers may have changed, so check with the agency before you go.',
    ar: 'غير الخط الساخن، الدليل ده مبني على تقارير صحفية من 2020 لحد نوفمبر 2026، لأننا ملقيناش نص رسمي لباقي المعلومات. المدد والورق ممكن تكون اتغيرت، فاتأكد من الجهاز قبل ما تروح.',
  },
};

/** Gives each guide listed above its "what this rests on" note. */
export const withNewsBasis = (procedures: Procedure[]): Procedure[] =>
  procedures.map(procedure => (BASIS[procedure.id] ? { ...procedure, basis: BASIS[procedure.id] } : procedure));

/** The news sites the app reads. A step that cites one of them rests on a news report, not on an official page. */
const NEWS_HOST = /(^|\.)(elwatannews\.com|elbalad\.news|youm7\.com)$/;
const isNewsSource = (source: Source) => {
  try { return NEWS_HOST.test(new URL(source.url).hostname); } catch { return false; }
};

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_NAMES_A_REPORT = /report/i;
const AR_NAMES_A_REPORT = /خبر|تقرير|تقارير|المنشور|صحف/;

/** The month and year of a report, from the source's own date. Null when the publisher shows none. */
const monthOf = (date: string | null): { en: string; ar: string } | null => {
  const match = date ? /^(\d{4})-(\d{2})-\d{2}$/.exec(date) : null;
  const month = match ? Number(match[2]) - 1 : -1;
  if (!match || month < 0 || month > 11) return null;
  return { en: `${EN_MONTHS[month]} ${match[1]}`, ar: `${AR_MONTHS[month]} ${match[1]}` };
};

const framed = (step: Step, source: Source): Step => {
  const when = monthOf(source.publishedDate);
  const en = EN_NAMES_A_REPORT.test(step.text.en) ? step.text.en : `${step.text.en} (From ${when ? `${/^[AEIOU]/.test(when.en) ? 'an' : 'a'} ${when.en}` : 'a'} news report.)`;
  const ar = AR_NAMES_A_REPORT.test(step.text.ar) ? step.text.ar : `${step.text.ar} (من خبر صحفي${when ? ` في ${when.ar}` : ''}.)`;
  return en === step.text.en && ar === step.text.ar ? step : { ...step, text: { en, ar } };
};

/**
 * Makes every step that rests on a news report say so, in each language that does not already, with the month of
 * the report taken from the source's own date. A guide with a note of its own (above) is left alone: the note
 * already says it. A step that cites an official page is never touched.
 */
export const withNewsFraming = (procedures: Procedure[]): Procedure[] =>
  procedures.map(procedure => {
    if (procedure.basis) return procedure;
    const news = new Map(procedure.sources.filter(isNewsSource).map(source => [source.id, source]));
    if (news.size === 0) return procedure;
    const steps = procedure.steps.map(step => { const source = news.get(step.sourceId); return source ? framed(step, source) : step; });
    return steps.every((step, index) => step === procedure.steps[index]) ? procedure : { ...procedure, steps };
  });
