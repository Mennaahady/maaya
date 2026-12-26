import type { Localized, Source } from './types';

/**
 * Pages of the Egyptian Cabinet, read on 2026-12-26 after an outside legal adviser pointed to them. The Cabinet
 * site was added to the trusted list the same day. A step cites one of these only for what its page says, and
 * these pages record what the Cabinet approved, not the text of a decision.
 */
const cabinet: Localized = { en: 'Egyptian Cabinet (Presidency of the Council of Ministers)', ar: 'رئاسة مجلس الوزراء' };

const READ = { checkedAt: '2026-12-26', reviewBy: '2027-01-25', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

/** The Cabinet meeting of September 2025: stays of five-year visa holders. */
export const fiveYearVisa: Source = {
  id: 'cabinet-five-year-visa-2026-12-26',
  title: { en: 'Cabinet meeting of September 2025: stays of five-year visa holders', ar: 'اجتماع مجلس الوزراء في سبتمبر 2025: إقامة حاملي التأشيرة الخماسية' },
  publisher: cabinet,
  url: 'https://cabinet.gov.eg/Meeting/Details/11854',
  scope: {
    en: 'What the Cabinet approved in September 2025 for holders of the five-year visa: the length of each stay and the tourist residence card. It does not establish how to apply, the fee, or who can get the visa.',
    ar: 'اللي وافق عليه مجلس الوزراء في سبتمبر 2025 لحاملي التأشيرة الخماسية: مدة كل إقامة وكارت الإقامة للسياحة. المعلومات دي مش بتحدد طريقة التقديم ولا الرسوم ولا مين يقدر ياخد التأشيرة.',
  },
  publishedDate: null,
  ...READ,
};

/** The Cabinet's decision that lets foreigners without legal residence regularise their stay with an Egyptian host. */
export const hostDecision: Source = {
  id: 'cabinet-host-decision-2026-12-26',
  title: { en: 'Cabinet: residence fees paid in dollars, and regularising a stay with an Egyptian host', ar: 'مجلس الوزراء: رسوم الإقامة بالدولار، وتوفيق الأوضاع بوجود مستضيف مصري' },
  publisher: cabinet,
  url: 'https://cabinet.gov.eg/News/Details/67426',
  scope: {
    en: 'That foreigners living in Egypt without legal residence can regularise their stay if they have an Egyptian host, for an administrative fee and under rules the Ministry of Interior sets. It does not establish the deadline, which has been extended since, or the fee amount in force today.',
    ar: 'إن الأجانب المقيمين في مصر من غير إقامة قانونية يقدروا يوفقوا أوضاعهم لو ليهم مستضيف مصري، مقابل مصروفات إدارية وحسب ضوابط وزارة الداخلية. المعلومات دي مش بتحدد المهلة اللي اتمدت بعد كده، ولا قيمة المصروفات الحالية.',
  },
  publishedDate: null,
  ...READ,
};

/** The Prime Minister's visit to the Consumer Protection Agency, 29 May 2025: the hotline and the app. */
export const consumerHotline: Source = {
  id: 'cabinet-consumer-hotline-2026-12-26',
  title: { en: 'Cabinet: the Prime Minister visits the Consumer Protection Agency', ar: 'مجلس الوزراء: رئيس الوزراء في زيارة لجهاز حماية المستهلك' },
  publisher: cabinet,
  url: 'https://www.cabinet.gov.eg/News/Details/82384',
  scope: {
    en: 'What the head of the Consumer Protection Agency told the Prime Minister on a visit in May 2025: the hotline and the smartphone app. It does not give the time limits for returns or for the agency’s answer, or what a complaint must contain.',
    ar: 'اللي قاله رئيس جهاز حماية المستهلك لرئيس الوزراء في زيارة في مايو 2025: الخط الساخن وتطبيق الموبايل. المعلومات دي مش بتحدد مدد الاسترجاع ولا مدة رد الجهاز ولا بيانات الشكوى.',
  },
  publishedDate: '2025-05-29',
  ...READ,
};

/** The Cabinet meeting of 9 September 2026: one more year to regularise. */
export const regularisationExtended: Source = {
  id: 'cabinet-regularisation-2026-12-26',
  title: { en: 'Cabinet meeting of 9 September 2026: more time to regularise a stay', ar: 'اجتماع مجلس الوزراء في 9 سبتمبر 2026: مد مهلة توفيق الأوضاع' },
  publisher: cabinet,
  url: 'https://cabinet.gov.eg/Meeting/Details/11907',
  scope: {
    en: 'That on 9 September 2026 the Cabinet approved a draft decision to extend by one more year the time to regularise a stay under the host system. It does not give the decision number, the host’s duties, the fee, or the date the new period ends.',
    ar: 'إن مجلس الوزراء وافق في 9 سبتمبر 2026 على مشروع قرار بمد مهلة توفيق الأوضاع بنظام المستضيف سنة تانية. المعلومات دي مش بتحدد رقم القرار ولا التزامات المستضيف ولا المصروفات ولا تاريخ انتهاء المهلة الجديدة.',
  },
  publishedDate: '2026-09-09',
  ...READ,
};
