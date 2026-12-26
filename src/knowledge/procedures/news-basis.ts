import type { Localized, Procedure } from './types';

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
  'gas-new-connection': alone({ en: 'an April 2025 news report', ar: 'تقرير صحفي من أبريل 2025' }),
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
