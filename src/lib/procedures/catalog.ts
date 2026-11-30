import type { Procedure } from './types';

/**
 * Reviewed procedures. A procedure ships only with sources that name a publisher, a check date, a
 * review-by date and an owner (see validateCatalog). Do not add a step without a source.
 * reviewBy follows a proposed 30-day policy (docs/PLAN.md); change it when the founder sets one.
 */
export const remoteGeneralPoaCases: Procedure = {
  id: 'remote-general-poa-cases',
  title: { en: 'Remote general power of attorney for cases', ar: 'توكيل عام رسمي عن القضايا عن بُعد' },
  keywords: { en: ['power of attorney', 'poa', 'attorney'], ar: ['توكيل'] },
  // The MCIT announcement is about Egyptian citizens. It does not cover tourists or foreign residents.
  audiences: ['egyptian'],
  questions: [{ id: 'citizen', label: { en: 'I’m an Egyptian citizen', ar: 'أنا مواطن/ة مصري/ة' } }],
  sources: [
    {
      id: 'mcit-remote-poa-2026-11-07',
      title: {
        en: 'MCIT: remote general power of attorney for cases',
        ar: 'وزارة الاتصالات وتكنولوجيا المعلومات: التوكيل العام الرسمي في القضايا عن بُعد',
      },
      publisher: { en: 'Ministry of Communications and Information Technology (MCIT)', ar: 'وزارة الاتصالات وتكنولوجيا المعلومات' },
      url: 'https://mcit.gov.eg/ar/Media_Center/Latest_News/News/121620',
      publishedDate: '2026-11-07',
      checkedAt: '2026-11-22',
      reviewBy: '2026-12-22',
      owner: 'Meshwarmate founder (reviewer to be assigned)',
      scope: {
        en: 'Egyptian citizens using the remote general power of attorney for cases through Egypt Digital. It does not establish fees, eligibility edge cases, other types of power of attorney, or use by foreign residents.',
        ar: 'المواطنون المصريون اللي بيستخدموا خدمة التوكيل العام في القضايا عن بُعد عبر مصر الرقمية. المصدر مش بيحدد الرسوم ولا حالات الأهلية الخاصة ولا أنواع التوكيل التانية ولا استخدام الأجانب المقيمين.',
      },
    },
  ],
  steps: [
    {
      id: 'sign-in',
      sourceId: 'mcit-remote-poa-2026-11-07',
      text: {
        en: 'Sign in to Egypt Digital and select the remote general power of attorney for cases.',
        ar: 'سجّل الدخول على منصة مصر الرقمية واختار خدمة التوكيل العام الرسمي في القضايا عن بُعد.',
      },
    },
    {
      id: 'details-and-fee',
      sourceId: 'mcit-remote-poa-2026-11-07',
      text: {
        en: 'Enter the transaction details and pay the fee shown on the official service.',
        ar: 'اكتب بيانات المعاملة وادفع الرسوم الظاهرة على الخدمة الرسمية.',
      },
    },
    {
      id: 'verify-and-sign',
      sourceId: 'mcit-remote-poa-2026-11-07',
      text: {
        en: 'Use the Digital Identity app for eligibility and intent verification, then electronic signing.',
        ar: 'استخدم تطبيق الهوية الرقمية للتحقق من الأهلية والنية، ثم التوقيع الإلكتروني.',
      },
    },
    {
      id: 'delivery',
      sourceId: 'mcit-remote-poa-2026-11-07',
      text: {
        en: 'Follow the official service for delivery instructions.',
        ar: 'اتبع تعليمات الخدمة الرسمية لاستلام التوكيل.',
      },
    },
  ],
  // The MCIT announcement does not state the fee (see notEstablished), so none is listed.
  fees: [],
  notEstablished: [
    { en: 'The fee amount', ar: 'قيمة الرسوم' },
    { en: 'Eligibility edge cases', ar: 'حالات الأهلية الخاصة' },
    { en: 'Other types of power of attorney', ar: 'أنواع التوكيل التانية' },
    { en: 'Use by foreign residents', ar: 'استخدام الأجانب المقيمين' },
  ],
};

export const catalog: Procedure[] = [remoteGeneralPoaCases];

export const findProcedure = (id: string): Procedure | null => catalog.find(procedure => procedure.id === id) ?? null;
