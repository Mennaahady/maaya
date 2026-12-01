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
      owner: 'Ma’aya founder (reviewer to be assigned)',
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

/**
 * Read on 2026-12-01 from the portal's own home page (visa2egypt.gov.eg), whose footer names the Ministry
 * of Interior. The page shows no publication date, no fee, no list of eligible nationalities and no
 * processing time, so none of those appear here.
 */
export const egyptEVisa: Procedure = {
  id: 'egypt-e-visa',
  title: { en: 'Egypt e-Visa application', ar: 'التقديم على التأشيرة الإلكترونية لمصر' },
  keywords: { en: ['e-visa', 'evisa', 'visa', 'entry permit'], ar: ['تأشيرة', 'فيزا'] },
  audiences: ['tourist'],
  questions: [{ id: 'visitor', label: { en: 'I’m visiting Egypt and I’m not an Egyptian citizen', ar: 'أنا زائر/ة لمصر ومش مواطن/ة مصري/ة' } }],
  sources: [
    {
      id: 'moi-evisa-portal-2026-12-01',
      title: { en: 'Egypt e-Visa Portal: how it works', ar: 'بوابة التأشيرة الإلكترونية لمصر: خطوات التقديم' },
      publisher: { en: 'Ministry of Interior, Arab Republic of Egypt', ar: 'وزارة الداخلية، جمهورية مصر العربية' },
      url: 'https://visa2egypt.gov.eg/',
      publishedDate: null,
      checkedAt: '2026-12-01',
      reviewBy: '2026-12-31',
      owner: 'Ma’aya founder (reviewer to be assigned)',
      scope: {
        en: 'Visitors applying through the Egypt e-Visa portal. The portal home page does not establish the fee, which nationalities can use it, how long processing takes, or how long the visa is valid.',
        ar: 'الزوار اللي بيقدموا عن طريق بوابة التأشيرة الإلكترونية. الصفحة الرئيسية للبوابة مش بتحدد الرسوم ولا الجنسيات اللي تقدر تستخدمها ولا مدة المعالجة ولا مدة صلاحية التأشيرة.',
      },
    },
  ],
  steps: [
    {
      id: 'sign-up',
      sourceId: 'moi-evisa-portal-2026-12-01',
      text: {
        en: 'Sign up on the Egypt e-Visa portal with your email address and some complementary information.',
        ar: 'سجّل حساب جديد على بوابة التأشيرة الإلكترونية بإيميلك وبعض البيانات التكميلية.',
      },
    },
    {
      id: 'sign-in',
      sourceId: 'moi-evisa-portal-2026-12-01',
      text: {
        en: 'Sign in to reach your pending applications, or start a new application.',
        ar: 'سجّل الدخول عشان توصل لطلباتك المعلقة أو تبدأ طلب جديد.',
      },
    },
    {
      id: 'apply-and-pay',
      sourceId: 'moi-evisa-portal-2026-12-01',
      text: {
        en: 'Fill in the application form and pay with a Visa card, MasterCard or another debit card. Create the application at least 7 days before you leave.',
        ar: 'املا استمارة الطلب وادفع بفيزا أو ماستركارد أو كارت دفع تاني. قدّم الطلب قبل سفرك بـ٧ أيام على الأقل.',
      },
    },
    {
      id: 'processing',
      sourceId: 'moi-evisa-portal-2026-12-01',
      text: {
        en: 'Once you have applied and paid, your application is processed. You get an email with the current status of your application.',
        ar: 'بعد ما تقدّم وتدفع، طلبك بيتعالج. هيوصلك إيميل بحالة الطلب الحالية.',
      },
    },
  ],
  // The portal home page does not state a fee, so none is listed.
  fees: [],
  notEstablished: [
    { en: 'The fee amount', ar: 'قيمة الرسوم' },
    { en: 'Which nationalities can use the e-Visa', ar: 'الجنسيات اللي تقدر تستخدم التأشيرة الإلكترونية' },
    { en: 'How long processing takes', ar: 'مدة المعالجة' },
    { en: 'How long the visa is valid and how long you can stay', ar: 'مدة صلاحية التأشيرة ومدة الإقامة' },
    { en: 'What to do on arrival', ar: 'اللي تعمله عند الوصول' },
  ],
};

export const catalog: Procedure[] = [remoteGeneralPoaCases, egyptEVisa];

export const findProcedure = (id: string): Procedure | null => catalog.find(procedure => procedure.id === id) ?? null;
