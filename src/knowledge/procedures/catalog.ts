import { digitalEgyptProcedures } from './digital-egypt';
import { ministryProcedures } from './ministries';
import { otherSiteProcedures } from './other-sites';
import { workProcedures } from './work';
import { moreTopicProcedures } from './more-topics';
import { addedSiteProcedures } from './added-sites';
import { withHours } from './hours';
import { withNewsBasis, withNewsFraming } from './news-basis';
import { withRenewals } from './renewals';
import { phoneProcedures } from './phones';
import { transportProcedures } from './transport';
import { dailyCoverage20261212 } from './daily-20261212';
import { dailyCoverage20261214 } from './daily-20261214';
import { charityProcedures } from './charities';
import { dailyCoverage20261213 } from './daily-20261213';
import { dailyCoverage20261216 } from './daily-20261216';
import { dailyCoverage20261215 } from './daily-20261215';
import { dailyCoverage20261223 } from './daily-20261223';
import { gapsHomeProcedures } from './gaps-home';
import { gapsMarriageProcedures } from './gaps-marriage';
import { gapsWorkProcedures } from './gaps-work';
import { gapsServiceProcedures } from './gaps-services';
import { gapsRightsProcedures } from './gaps-rights';
import { gapsPapersProcedures, withPapers } from './gaps-papers';
import { gapsWelfareProcedures } from './gaps-welfare';
import type { Procedure } from './types';

/**
 * Reviewed procedures. A procedure ships only with sources that name a publisher, a check date, a
 * review-by date and an owner (see validateCatalog). Do not add a step without a source.
 * reviewBy: up to 90 days for a government page with no price, up to 30 for the rest (docs/OPERATIONS.md, source review).
 */
export const remoteGeneralPoaCases: Procedure = {
  id: 'remote-general-poa-cases',
  category: 'legal',
  title: { en: 'Remote general power of attorney for cases', ar: 'توكيل عام رسمي عن القضايا عن بُعد' },
  keywords: { en: ['power of attorney', 'poa', 'attorney', 'lawyer'], ar: ['توكيل', 'توكيل محامي', 'توكيل لمحامي', 'توكيل قضايا'] },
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
      checkedAt: '2026-12-03',
      reviewBy: '2027-01-02',
      owner: 'Ma’aya founder (reviewer to be assigned)',
      scope: {
        en: 'Egyptian citizens using the remote general power of attorney for cases through Egypt Digital. It does not establish fees, eligibility edge cases, other types of power of attorney, or use by foreign residents.',
        ar: 'المواطنون المصريون اللي بيستخدموا خدمة التوكيل العام في القضايا عن بُعد عبر مصر الرقمية. المعلومات دي مش بتحدد الرسوم ولا حالات الأهلية الخاصة ولا أنواع التوكيل التانية ولا استخدام الأجانب المقيمين.',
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
    { en: 'Whether it can be used from outside Egypt', ar: 'لو ينفع تتعمل من بره مصر' },
  ],
};

/**
 * Read on 2026-12-01 from the portal's own home page (visa2egypt.gov.eg), whose footer names the Ministry
 * of Interior. The page shows no publication date, no fee, no list of eligible nationalities and no
 * processing time, so none of those appear here.
 */
export const egyptEVisa: Procedure = {
  id: 'egypt-e-visa',
  category: 'visiting',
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
        en: 'Visitors applying through the Egypt e-Visa portal. It does not establish the fee, which nationalities can use it, how long processing takes, or how long the visa is valid.',
        ar: 'الزوار اللي بيقدموا عن طريق بوابة التأشيرة الإلكترونية. المعلومات دي مش بتحدد الرسوم ولا الجنسيات اللي تقدر تستخدمها ولا مدة المعالجة ولا مدة صلاحية التأشيرة.',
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

/**
 * Read on 2026-12-01, and again on 2026-12-06, from the service's own page on the Digital Egypt portal (digital.gov.eg). The page
 * has a description, terms and a list of required documents. It shows no date, fee, processing time or
 * delivery information, and does not say what the exclusion rules are, so none of that appears here.
 */
export const rationCardReplacement: Procedure = {
  id: 'ration-card-replacement',
  category: 'benefits',
  title: { en: 'Replace a lost or damaged ration card', ar: 'إصدار بدل تالف أو فاقد لبطاقة تموين' },
  keywords: { en: ['ration card', 'ration', 'tamween', 'lost ration', 'damaged ration'], ar: ['تموين', 'بطاقة تموين', 'بدل فاقد', 'بدل تالف'] },
  audiences: ['egyptian'],
  questions: [{ id: 'holder', label: { en: 'I’m the ration card holder (head of the family)', ar: 'أنا صاحب/ة البطاقة التموينية (رب/ربة الأسرة)' } }],
  sources: [
    {
      id: 'digital-egypt-ration-replace-2026-12-06',
      title: { en: 'Digital Egypt: replace a damaged or lost ration card', ar: 'مصر الرقمية: إصدار بدل تالف أو فاقد لبطاقة تموين' },
      publisher: { en: 'Digital Egypt portal', ar: 'بوابة مصر الرقمية' },
      url: 'https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%AF%D9%84-%D8%AA%D8%A7%D9%84%D9%81-%D8%A3%D9%88-%D9%81%D8%A7%D9%82%D8%AF-%D9%84%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AA%D9%85%D9%88%D9%8A%D9%86',
      publishedDate: null,
      checkedAt: '2026-12-06',
      reviewBy: '2027-01-05',
      owner: 'Ma’aya founder (reviewer to be assigned)',
      scope: {
        en: 'Egyptians who hold a ration card, using the Digital Egypt service. It does not establish the fee, what the exclusion rules are, how long it takes, or how the new card reaches you.',
        ar: 'المصريين اللي معاهم بطاقة تموين، وبيستخدموا خدمة مصر الرقمية. المعلومات دي مش بتحدد الرسوم ولا إيه شروط الاستبعاد ولا المدة ولا إزاي البطاقة الجديدة بتوصلك.',
      },
    },
  ],
  steps: [
    {
      id: 'check-eligibility',
      sourceId: 'digital-egypt-ration-replace-2026-12-06',
      text: {
        en: 'Check you can use it: only the card holder (head of the family) can ask, and the exclusion rules for ration support must not apply to you.',
        ar: 'اتأكد إنك تقدر تستخدمها: صاحب البطاقة بس (رب الأسرة) هو اللي يطلب، ولازم شروط الاستبعاد من التموين ماتنطبقش عليك.',
      },
    },
    {
      id: 'open-service',
      sourceId: 'digital-egypt-ration-replace-2026-12-06',
      text: {
        en: 'Open the service “Issue a replacement for a damaged or lost ration card” on the Digital Egypt portal.',
        ar: 'افتح خدمة «إصدار بدل تالف أو فاقد لبطاقة تموين» على بوابة مصر الرقمية.',
      },
    },
    {
      id: 'accept-and-sign-in',
      sourceId: 'digital-egypt-ration-replace-2026-12-06',
      text: {
        en: 'Accept the terms and conditions, then sign in.',
        ar: 'وافق على الشروط والأحكام وبعدين سجّل الدخول.',
      },
    },
    {
      id: 'documents',
      sourceId: 'digital-egypt-ration-replace-2026-12-06',
      text: {
        en: 'No required documents are listed for this service.',
        ar: 'مفيش مستندات مطلوبة مكتوبة للخدمة دي.',
      },
    },
  ],
  // The page states no fee, so none is listed.
  fees: [],
  notEstablished: [
    { en: 'The fee amount', ar: 'قيمة الرسوم' },
    { en: 'What the exclusion rules for ration support are', ar: 'إيه شروط الاستبعاد من التموين' },
    { en: 'How long it takes', ar: 'المدة' },
    { en: 'How the new card is delivered', ar: 'إزاي البطاقة الجديدة بتوصل' },
  ],
};

/** Read on 2026-12-01, and again on 2026-12-06, from the service's own page on the Digital Egypt portal. Same limits as the replacement page. */
export const rationCardActivation: Procedure = {
  id: 'ration-card-activation',
  category: 'benefits',
  title: { en: 'Activate a ration card', ar: 'تفعيل بطاقة تموين' },
  keywords: { en: ['ration card', 'ration', 'tamween', 'activate ration', 'ration activation'], ar: ['تموين', 'بطاقة تموين', 'تفعيل بطاقة'] },
  audiences: ['egyptian'],
  questions: [{ id: 'holder', label: { en: 'I’m the ration card holder (head of the family)', ar: 'أنا صاحب/ة البطاقة التموينية (رب/ربة الأسرة)' } }],
  sources: [
    {
      id: 'digital-egypt-ration-activate-2026-12-06',
      title: { en: 'Digital Egypt: activate a ration card', ar: 'مصر الرقمية: تفعيل بطاقة تموين' },
      publisher: { en: 'Digital Egypt portal', ar: 'بوابة مصر الرقمية' },
      url: 'https://digital.gov.eg/categories/terms/%D8%AA%D9%81%D8%B9%D9%8A%D9%84-%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AA%D9%85%D9%88%D9%8A%D9%86',
      publishedDate: null,
      checkedAt: '2026-12-06',
      reviewBy: '2027-01-05',
      owner: 'Ma’aya founder (reviewer to be assigned)',
      scope: {
        en: 'Egyptians who hold a ration card that has been handed to them, using the Digital Egypt service. It does not establish the fee or how long it takes.',
        ar: 'المصريين اللي اتسلّمت لهم بطاقة تموين، وبيستخدموا خدمة مصر الرقمية. المعلومات دي مش بتحدد الرسوم ولا المدة.',
      },
    },
  ],
  steps: [
    {
      id: 'check-eligibility',
      sourceId: 'digital-egypt-ration-activate-2026-12-06',
      text: {
        en: 'Check you can use it: only the card holder (head of the family) can ask, and the card must already have been handed to you.',
        ar: 'اتأكد إنك تقدر تستخدمها: صاحب البطاقة بس (رب الأسرة) هو اللي يطلب، ولازم البطاقة تكون اتسلّمت لك.',
      },
    },
    {
      id: 'open-service',
      sourceId: 'digital-egypt-ration-activate-2026-12-06',
      text: {
        en: 'Open the service “Activate a ration card” on the Digital Egypt portal.',
        ar: 'افتح خدمة «تفعيل بطاقة تموين» على بوابة مصر الرقمية.',
      },
    },
    {
      id: 'accept-and-sign-in',
      sourceId: 'digital-egypt-ration-activate-2026-12-06',
      text: {
        en: 'Accept the terms and conditions, then sign in.',
        ar: 'وافق على الشروط والأحكام وبعدين سجّل الدخول.',
      },
    },
    {
      id: 'documents',
      sourceId: 'digital-egypt-ration-activate-2026-12-06',
      text: {
        en: 'No required documents are listed for this service.',
        ar: 'مفيش مستندات مطلوبة مكتوبة للخدمة دي.',
      },
    },
  ],
  fees: [],
  notEstablished: [
    { en: 'The fee amount', ar: 'قيمة الرسوم' },
    { en: 'How long it takes', ar: 'المدة' },
  ],
};

/**
 * Read on 2026-12-01, and again on 2026-12-06, from a page of the Digital Egypt portal, which shows these numbers in a box on the
 * page. They are the only numbers listed there. The page does not say what each line is for beyond its
 * label, whether they work from a foreign SIM, or when they are staffed.
 */
export const helpNumbers: Procedure = {
  id: 'help-numbers',
  category: 'help',
  title: { en: 'Emergency and help numbers listed by Digital Egypt', ar: 'أرقام الطوارئ والمساعدة المكتوبة على مصر الرقمية' },
  keywords: { en: ['emergency', 'police', 'ambulance', 'hotline', 'helpline', 'phone number'], ar: ['طوارئ', 'شرطة', 'نجدة', 'اسعاف', 'إسعاف', 'رقم'] },
  audiences: ['egyptian', 'tourist', 'expat'],
  questions: [],
  sources: [
    {
      id: 'digital-egypt-numbers-2026-12-06',
      title: { en: 'Digital Egypt: emergency numbers box', ar: 'مصر الرقمية: أرقام الطوارئ' },
      publisher: { en: 'Digital Egypt portal', ar: 'بوابة مصر الرقمية' },
      url: 'https://digital.gov.eg/gov-services/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%AF%D9%86%D9%8A%D8%A9/06',
      publishedDate: null,
      checkedAt: '2026-12-06',
      reviewBy: '2027-01-05',
      owner: 'Ma’aya founder (reviewer to be assigned)',
      scope: {
        en: 'The numbers shown on the Digital Egypt portal, with the labels it gives them. It does not establish other emergency numbers such as the fire brigade or tourist police, opening hours, or whether the numbers work from a foreign SIM.',
        ar: 'الأرقام اللي ظاهرة على بوابة مصر الرقمية، بالأسماء اللي البوابة كاتباها. مش بتحدد أرقام طوارئ تانية زي المطافي أو شرطة السياحة ولا مواعيد الرد ولا لو الأرقام بتشتغل من شريحة أجنبية.',
      },
    },
  ],
  steps: [
    {
      id: 'police',
      sourceId: 'digital-egypt-numbers-2026-12-06',
      text: { en: '122 is listed as “النجدة” (emergency police).', ar: '١٢٢ مكتوب إنه «النجدة».' },
    },
    {
      id: 'ambulance',
      sourceId: 'digital-egypt-numbers-2026-12-06',
      text: { en: '123 is listed as “الإسعاف” (ambulance).', ar: '١٢٣ مكتوب إنه «الإسعاف».' },
    },
    {
      id: 'electricity',
      sourceId: 'digital-egypt-numbers-2026-12-06',
      text: { en: '121 is listed as “استعلامات الكهرباء” (electricity enquiries).', ar: '١٢١ مكتوب إنه «استعلامات الكهرباء».' },
    },
    {
      id: 'portal-support',
      sourceId: 'digital-egypt-numbers-2026-12-06',
      text: { en: '15999 is listed for Digital Egypt support (“الدعم والمساعدة”).', ar: '١٥٩٩٩ مكتوب للدعم والمساعدة على مصر الرقمية.' },
    },
  ],
  fees: [],
  notEstablished: [
    { en: 'The fire brigade number', ar: 'رقم المطافي' },
    { en: 'The tourist police number', ar: 'رقم شرطة السياحة' },
    { en: 'Opening hours', ar: 'مواعيد الرد' },
    { en: 'Whether the numbers work from a foreign SIM', ar: 'لو الأرقام بتشتغل من شريحة أجنبية' },
  ],
};


/**
 * The four procedures below were read on 2026-12-01 from the Egyptian Customs Authority's own website
 * (customs.gov.eg, Ministry of Finance, travel and tourism pages). The pages show no publication date.
 * They state amounts in Egyptian pounds and US dollars as allowances, not as fees, so no fee is listed.
 */
const ECA_PASSENGERS = {
  id: 'eca-passengers-2026-12-01',
  title: { en: 'Egyptian Customs Authority: passengers, general rules and allowances', ar: 'مصلحة الجمارك المصرية: الركاب، الأحكام العامة والإعفاءات' },
  publisher: { en: 'Egyptian Customs Authority (Ministry of Finance)', ar: 'مصلحة الجمارك المصرية (وزارة المالية)' },
  url: 'https://www.customs.gov.eg/Legislations/TravelAndTourism?travelAndTourismId=1',
  publishedDate: null,
  checkedAt: '2026-12-01',
  reviewBy: '2026-12-31',
  owner: 'Ma’aya founder (reviewer to be assigned)',
  scope: {
    en: 'What the Customs Authority states for passengers about personal baggage, allowances and common restricted goods. The allowances can change: confirm them before you travel. It does not establish duty rates, the rules for goods sent separately, or the full list of restricted goods (the published list is only examples).',
    ar: 'اللي بتقوله مصلحة الجمارك للركاب عن الأمتعة الشخصية والإعفاءات والسلع المقيدة الشائعة. الإعفاءات ممكن تتغيّر: اتأكد منها قبل ما تسافر. المعلومات دي مش بتحدد نسب الجمارك ولا قواعد البضائع المشحونة لوحدها ولا القائمة الكاملة للسلع المقيدة (القايمة المعلنة أمثلة بس).',
  },
} as const;

const ECA_BAGGAGE = {
  id: 'eca-baggage-2026-12-01',
  title: { en: 'Egyptian Customs Authority: personal baggage', ar: 'مصلحة الجمارك المصرية: الأمتعة الشخصية' },
  publisher: { en: 'Egyptian Customs Authority (Ministry of Finance)', ar: 'مصلحة الجمارك المصرية (وزارة المالية)' },
  url: 'https://www.customs.gov.eg/Legislations/TravelAndTourism?travelAndTourismId=2',
  publishedDate: null,
  checkedAt: '2026-12-01',
  reviewBy: '2026-12-31',
  owner: 'Ma’aya founder (reviewer to be assigned)',
  scope: {
    en: 'What the Customs Authority states on personal baggage: the conditions, the declaration form, the documents and the steps at customs. It does not establish allowance amounts (see the passenger allowances), duty rates, or how long clearance takes.',
    ar: 'اللي بتقوله مصلحة الجمارك عن الأمتعة الشخصية: الشروط واستمارة الإقرار والمستندات وخطوات الجمرك. المعلومات دي مش بتحدد مبالغ الإعفاء (دي في إعفاءات الركاب) ولا نسب الجمارك ولا مدة التخليص.',
  },
} as const;

export const customsVisitorAllowance: Procedure = {
  id: 'customs-visitor-allowance',
  category: 'customs',
  title: { en: 'What a visitor can bring into Egypt', ar: 'اللي الزائر يقدر يدخّله مصر' },
  keywords: { en: ['customs', 'duty free', 'duty-free', 'allowance', 'bring into egypt', 'cigarettes', 'alcohol'], ar: ['جمارك', 'جمرك', 'دوتي فري', 'سجائر', 'إعفاء', 'اعفاء'] },
  audiences: ['tourist'],
  questions: [{ id: 'visitor', label: { en: 'I’m visiting Egypt or passing through, and I’m not a resident', ar: 'أنا زائر لمصر أو عابر، ومش مقيم' } }],
  sources: [ECA_PASSENGERS],
  steps: [
    {
      id: 'personal-items',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'For a tourist or someone in transit, customs allows used personal clothes, cameras and the other things such travellers normally use on a trip (new or used), personal jewellery, and medicines for personal use as the regulator decides, as long as none of it is for trade.',
        ar: 'للسائح أو العابر، الجمارك بتسمح بالهدوم الشخصية المستعملة والكاميرات وباقي اللي المسافرين دول بيستخدموه عادة في رحلتهم (جديد أو مستعمل) والمجوهرات الشخصية والأدوية للاستعمال الشخصي حسب تقدير الجهة الرقابية، طالما مفيش حاجة منها للتجارة.',
      },
    },
    {
      id: 'new-goods',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'New items, not for trade, are allowed up to EGP 15,000. Customs duty and other taxes are collected on the amount above that.',
        ar: 'الحاجات الجديدة، مش للتجارة، مسموح بيها لحد ١٥ ألف جنيه. بتتحصّل الجمارك والضرايب التانية على اللي يزيد عن كده.',
      },
    },
    {
      id: 'tobacco-and-spirits',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'One carton of cigarettes (200), or 25 cigars, or 200 grams of tobacco, and one litre of spirits.',
        ar: 'كرتونة سجاير واحدة (٢٠٠)، أو ٢٥ سيجار، أو ٢٠٠ جرام تبغ، ولتر مشروبات روحية.',
      },
    },
    {
      id: 'duty-free-shop',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'Items bought for personal use in the duty-free shops inside the customs area within 48 hours of arrival are allowed up to USD 200, with extra limits and duty percentages for spirits (up to 3 litres) and cigarettes (2 cartons) that customs sets.',
        ar: 'الحاجات اللي بتتشتري للاستعمال الشخصي من الأسواق الحرة جوه الدايرة الجمركية خلال ٤٨ ساعة من الوصول مسموح بيها لحد ٢٠٠ دولار، مع حدود ونسب جمارك إضافية للمشروبات الروحية (لحد ٣ لتر) والسجاير (٢ كرتونة) الجمارك محدداها.',
      },
    },
    {
      id: 'limits-on-use',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'This allowance can be used at most 4 times in a year, and the passport holder must be there in person. Each family member who qualifies gets their own allowance, and the amounts cannot be added together into one item.',
        ar: 'الإعفاء ده ممكن يتستخدم ٤ مرات في السنة بالكتير، ولازم صاحب الجواز يكون موجود بنفسه. كل فرد من الأسرة مستحق ليه إعفاء لوحده، والمبالغ مينفعش تتجمّع في حاجة واحدة.',
      },
    },
  ],
  fees: [],
  notEstablished: [
    { en: 'Customs duty rates on what is above the allowance', ar: 'نسب الجمارك على اللي فوق الإعفاء' },
    { en: 'Allowances for other groups, such as diplomats', ar: 'إعفاءات فئات تانية زي الدبلوماسيين' },
    { en: 'Whether the allowance amounts have changed since they were last checked', ar: 'لو مبالغ الإعفاء اتغيّرت من وقت آخر مراجعة' },
  ],
};

export const customsReturningResident: Procedure = {
  id: 'customs-returning-resident',
  category: 'customs',
  title: { en: 'What a resident can bring back into Egypt', ar: 'اللي المقيم يقدر يرجّعه مصر' },
  keywords: { en: ['customs', 'resident', 'returning', 'bring back', 'duty free', 'duty-free', 'allowance'], ar: ['جمارك', 'جمرك', 'مقيم', 'عودة', 'راجع من السفر', 'جاي من السفر', 'دوتي فري', 'إعفاء', 'اعفاء'] },
  audiences: ['egyptian', 'expat'],
  questions: [{ id: 'resident', label: { en: 'I live in Egypt and I’m coming back from abroad', ar: 'أنا ساكن في مصر ورجعت من بره' } }],
  sources: [ECA_PASSENGERS],
  steps: [
    {
      id: 'record-valuables',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'When you leave, record any valuable items on the customs form if you want to bring them back.',
        ar: 'وإنت مسافر، سجّل أي حاجة غالية في استمارة الجمارك لو عايز ترجّعها معاك.',
      },
    },
    {
      id: 'bring-back-recorded',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'On return you may bring back the personal items you recorded on that form.',
        ar: 'وإنت راجع تقدر ترجّع الحاجات الشخصية اللي سجّلتها في الاستمارة دي.',
      },
    },
    {
      id: 'new-goods',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'New items for personal use, such as gifts, are allowed up to EGP 15,000. Customs duty and other taxes are collected on the amount above that.',
        ar: 'الحاجات الجديدة للاستعمال الشخصي زي الهدايا مسموح بيها لحد ١٥ ألف جنيه. بتتحصّل الجمارك والضرايب التانية على اللي يزيد عن كده.',
      },
    },
    {
      id: 'tobacco-and-spirits',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'One carton of cigarettes (200), or 25 cigars, or 200 grams of tobacco, and one litre of spirits.',
        ar: 'كرتونة سجاير واحدة (٢٠٠)، أو ٢٥ سيجار، أو ٢٠٠ جرام تبغ، ولتر مشروبات روحية.',
      },
    },
    {
      id: 'duty-free-shop',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'Items bought for personal use in the duty-free shops in Egypt within 48 hours of arrival are allowed up to USD 300, under set conditions, including limits on spirits, cigarettes, tobacco and cologne.',
        ar: 'الحاجات اللي بتتشتري للاستعمال الشخصي من الأسواق الحرة في مصر خلال ٤٨ ساعة من الوصول مسموح بيها لحد ٣٠٠ دولار، بشروط محددة، منها حدود على المشروبات الروحية والسجاير والتبغ والكولونيا.',
      },
    },
    {
      id: 'limits-on-use',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'This allowance can be used at most twice in a year, and the passport holder must be there in person. Each family member who qualifies gets their own allowance, and the amounts cannot be added together into one item.',
        ar: 'الإعفاء ده ممكن يتستخدم مرتين في السنة بالكتير، ولازم صاحب الجواز يكون موجود بنفسه. كل فرد من الأسرة مستحق ليه إعفاء لوحده، والمبالغ مينفعش تتجمّع في حاجة واحدة.',
      },
    },
  ],
  fees: [],
  notEstablished: [
    { en: 'Who counts as a resident, and whether foreign residents are included: the rule says “residents” without defining them', ar: 'مين بيتحسب مقيم، ولو الأجانب المقيمين داخلين: القاعدة بتقول «المقيمين» من غير ما تحدد' },
    { en: 'Customs duty rates on what is above the allowance', ar: 'نسب الجمارك على اللي فوق الإعفاء' },
    { en: 'Whether the allowance amounts have changed since they were last checked', ar: 'لو مبالغ الإعفاء اتغيّرت من وقت آخر مراجعة' },
  ],
};

export const customsRestrictedItems: Procedure = {
  id: 'customs-restricted-items',
  category: 'customs',
  title: { en: 'Restricted and prohibited items at customs', ar: 'الممنوعات والسلع المقيدة في الجمارك' },
  keywords: { en: ['customs', 'restricted', 'prohibited', 'banned', 'drone', 'medicine', 'medicines', 'phones'], ar: ['جمارك', 'جمرك', 'ممنوع', 'ممنوعات', 'مقيدة', 'دراون', 'أدوية', 'ادوية'] },
  audiences: ['egyptian', 'tourist', 'expat'],
  questions: [],
  sources: [ECA_PASSENGERS],
  steps: [
    {
      id: 'prohibited',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'Prohibited goods may not be imported or exported at all. Examples are drugs, antiquities, weapons, atomic waste, and indecent pictures, magazines and tapes.',
        ar: 'البضائع الممنوعة مينفعش تتستورد أو تتصدّر خالص. من أمثلتها: المخدرات والآثار والأسلحة والنفايات الذرية والصور والمجلات والأشرطة المخلة بالآداب.',
      },
    },
    {
      id: 'restricted',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'Restricted goods may enter or leave only if they meet the conditions of the body that controls them. The published list of such bodies and goods is examples, not everything.',
        ar: 'البضائع المقيدة مينفعش تدخل أو تخرج غير لو استوفت شروط الجهة اللي بتراقبها. قايمة الجهات والبضائع المعلنة أمثلة مش كل حاجة.',
      },
    },
    {
      id: 'phones',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'Mobile phones: up to five are exempt from the regulatory check (for example the telecom regulator), but fees are due if everything you carry is worth more than the EGP 15,000 allowance. More than five phones need the regulatory bodies’ approval.',
        ar: 'الموبايلات: لحد خمسة معفيين من العرض على الجهات الرقابية (زي الجهاز القومي للاتصالات)، لكن بتتدفع رسوم لو إجمالي قيمة اللي معاك أكتر من حد الإعفاء ١٥ ألف جنيه. لو أكتر من ٥ موبايلات لازم موافقة الجهات الرقابية.',
      },
    },
    {
      id: 'medicines',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'Medicines: within personal use and backed by medical reports. More than that needs the regulatory bodies, for example the Egyptian Drug Authority.',
        ar: 'الأدوية: في حدود الاستخدام الشخصي ومعاها تقارير طبية. اللي يزيد عن كده لازم الجهات الرقابية، زي هيئة الدواء المصرية.',
      },
    },
    {
      id: 'needs-approval',
      sourceId: ECA_PASSENGERS.id,
      text: {
        en: 'These need a regulatory body’s approval: gold and silver items beyond personal use, remotely piloted aircraft (drones), electronic cigarettes, daggers and bladed weapons, cosmetics beyond personal use, agricultural seeds and pesticides, military or camouflage clothing, natural hair pieces and wigs, and veterinary medicines.',
        ar: 'دول محتاجين موافقة جهة رقابية: المشغولات الدهب والفضة اللي فوق الاستعمال الشخصي، والطائرات الموجهة لاسلكيًا (الدرون)، والسجاير الإلكترونية، والخناجر والأسلحة البيضاء، ومستحضرات التجميل اللي فوق الاستعمال الشخصي، والبذور والمبيدات الزراعية، والملابس العسكرية أو المموهة، وخصل الشعر الطبيعي والباروكات، والأدوية البيطرية.',
      },
    },
  ],
  fees: [],
  notEstablished: [
    { en: 'The full list of restricted goods (the published one is only examples)', ar: 'القايمة الكاملة للسلع المقيدة (المعلنة أمثلة بس)' },
    { en: 'How to apply to each regulatory body', ar: 'إزاي تقدّم لكل جهة رقابية' },
    { en: 'Penalties for breaking the rules', ar: 'العقوبات على المخالفة' },
  ],
};

export const customsBaggageCheck: Procedure = {
  id: 'customs-baggage-check',
  category: 'customs',
  title: { en: 'Declaring and clearing your baggage at customs', ar: 'الإقرار عن أمتعتك وتخليصها في الجمارك' },
  keywords: { en: ['customs', 'baggage', 'luggage', 'declare', 'declaration', 'arrival'], ar: ['جمارك', 'جمرك', 'أمتعة', 'امتعة', 'حقائب', 'إقرار', 'اقرار'] },
  audiences: ['egyptian', 'tourist', 'expat'],
  questions: [],
  sources: [ECA_BAGGAGE],
  steps: [
    {
      id: 'personal-use',
      sourceId: ECA_BAGGAGE.id,
      text: {
        en: 'To count as personal use, goods must arrive in the name of a person (not a company), be things that person or their family needs, not come in quantities that look like trade, be household-type devices, and not include goods for any business activity such as pesticides. The customs officers decide whether goods count as personal use.',
        ar: 'عشان تتحسب استعمال شخصي، لازم البضاعة تيجي باسم شخص (مش شركة)، وتكون حاجات الشخص ده أو أسرته محتاجاها، وماتجيش بكميات شكلها تجارة، والأجهزة تكون من النوع المنزلي، ومفيهاش حاجات لأي نشاط زي المبيدات. وموظفو الجمارك هم اللي بيحددوا إذا كانت استعمال شخصي.',
      },
    },
    {
      id: 'declare',
      sourceId: ECA_BAGGAGE.id,
      text: {
        en: 'Declare what is in your baggage on the personal baggage declaration form, yourself. If an approved customs clearing agent files it for you, the legal rules for that apply.',
        ar: 'اكتب محتويات أمتعتك في استمارة إقرار الأمتعة الشخصية بنفسك. لو مخلّص جمركي معتمد هو اللي بيقدّمها بتتطبّق القواعد القانونية الخاصة بده.',
      },
    },
    {
      id: 'documents',
      sourceId: ECA_BAGGAGE.id,
      text: {
        en: 'Bring a valid passport, or a notarised copy of a valid passport.',
        ar: 'خد معاك جواز سفر ساري، أو صورة موثقة من جواز سفر ساري.',
      },
    },
    {
      id: 'inspection',
      sourceId: ECA_BAGGAGE.id,
      text: {
        en: 'Customs inspects the baggage and the officers and you (or your agent) sign. Quantities above personal use are held. If your declaration and the inspection differ, the customs law applies.',
        ar: 'الجمارك بتفتّش الأمتعة وموظفو الجمارك وإنت (أو المخلّص بتاعك) بتوقّعوا. الكميات اللي فوق الاستعمال الشخصي بتتحجز. لو إقرارك والكشف مختلفين بيتطبّق قانون الجمارك.',
      },
    },
    {
      id: 'pay-and-release',
      sourceId: ECA_BAGGAGE.id,
      text: {
        en: 'Customs duty and other taxes above the exemption are collected. The baggage is released against your copy of the declaration listing the contents and the payment slip.',
        ar: 'بتتحصّل الجمارك والضرايب التانية اللي فوق الإعفاء. وبتتفرج الأمتعة بنسخة الإقرار اللي فيها المحتويات وقسيمة السداد.',
      },
    },
  ],
  fees: [],
  notEstablished: [
    { en: 'The allowance amounts (see the passenger allowances)', ar: 'مبالغ الإعفاء (دي في إعفاءات الركاب)' },
    { en: 'Customs duty rates', ar: 'نسب الجمارك' },
    { en: 'How long clearance takes', ar: 'مدة التخليص' },
  ],
};

/**
 * Read on 2026-12-01 from the Ministry of Interior's residence permit booking site (eres.moi.gov.eg), whose pages
 * name the Administration of Passports, Emigration and Nationality. It explains how to book an appointment, not
 * the permit itself: it shows no fee, documents, or eligibility rules, and no publication date.
 */
export const residencePermitAppointment: Procedure = {
  id: 'residence-permit-appointment',
  category: 'visiting',
  title: { en: 'Book an appointment for a residence permit', ar: 'حجز ميعاد لتصريح الإقامة' },
  keywords: { en: ['residence permit', 'residency', 'residence', 'iqama', 'appointment'], ar: ['إقامة', 'اقامة', 'تصريح إقامة', 'تصريح اقامة', 'ميعاد', 'ورق الإقامة', 'أوراق الإقامة'] },
  audiences: ['expat'],
  questions: [{ id: 'foreign-resident', label: { en: 'I live in Egypt and I’m not an Egyptian citizen', ar: 'أنا ساكن في مصر ومش مواطن/ة مصري/ة' } }],
  sources: [
    {
      id: 'moi-eres-2026-12-01',
      title: { en: 'Ministry of Interior: how to reserve a residence permit appointment', ar: 'وزارة الداخلية: إزاي تحجز ميعاد لتصريح الإقامة' },
      publisher: { en: 'Ministry of Interior, Administration of Passports, Emigration and Nationality', ar: 'وزارة الداخلية، مصلحة الجوازات والهجرة والجنسية' },
      url: 'https://eres.moi.gov.eg/explore',
      publishedDate: null,
      checkedAt: '2026-12-01',
      reviewBy: '2026-12-31',
      owner: 'Ma’aya founder (reviewer to be assigned)',
      scope: {
        en: 'How to book an appointment for a residence permit on the Ministry of Interior’s booking site. It does not establish the fee, the documents to bring, who is eligible, which permit you need, or how long the permit takes.',
        ar: 'إزاي تحجز ميعاد لتصريح إقامة على موقع الحجز بتاع وزارة الداخلية. المعلومات دي مش بتحدد الرسوم ولا المستندات اللي تجيبها ولا مين مستحق ولا أنهي تصريح محتاجه ولا مدة التصريح.',
      },
    },
  ],
  steps: [
    {
      id: 'check-region',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'First check that online booking is available for your region, using the “Available Regions” page on the booking site.',
        ar: 'الأول اتأكد إن الحجز أونلاين متاح في منطقتك من صفحة «المناطق المتاحة» على موقع الحجز.',
      },
    },
    {
      id: 'register',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'Create an account on the booking site with the Register tab. An email is sent to the address you give, so you can activate the account.',
        ar: 'اعمل حساب على موقع الحجز من تبويب التسجيل. هيتبعت إيميل على العنوان اللي كتبته عشان تفعّل الحساب.',
      },
    },
    {
      id: 'activate',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'Open your email and click the activation link, then check on the account page that your email is now activated.',
        ar: 'افتح الإيميل ودوس على لينك التفعيل، وبعدين اتأكد في صفحة الحساب إن الإيميل اتفعّل.',
      },
    },
    {
      id: 'new-reservation',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'Click “New Reservation” and fill in the information it asks for.',
        ar: 'دوس «حجز جديد» واملا البيانات اللي بيطلبها.',
      },
    },
    {
      id: 'pay',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'Pay the reservation fee with one of the payment methods the site offers.',
        ar: 'ادفع رسوم الحجز بإحدى طرق الدفع اللي الموقع بيوفرها.',
      },
    },
    {
      id: 'choose-date',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'Choose the date of your appointment.',
        ar: 'اختار تاريخ الميعاد.',
      },
    },
    {
      id: 'visit',
      sourceId: 'moi-eres-2026-12-01',
      text: {
        en: 'Go to the office on the date of the appointment and bring your reservation QR code, printed or as an image on your phone.',
        ar: 'روح المكتب في يوم الميعاد وخد معاك كود الحجز (QR)، مطبوع أو صورة على موبايلك.',
      },
    },
  ],
  // The booking pages state no amount for the reservation fee, so none is listed.
  fees: [],
  notEstablished: [
    { en: 'The amount of the reservation fee and of the permit', ar: 'قيمة رسوم الحجز وقيمة التصريح' },
    { en: 'The documents to bring to the appointment', ar: 'المستندات اللي تجيبها في الميعاد' },
    { en: 'Who needs a permit, which kind, and how to renew one', ar: 'مين محتاج تصريح، وأنهي نوع، وإزاي تجدده' },
    { en: 'Which regions are available (the site has its own list)', ar: 'أنهي المناطق متاحة (الموقع عنده قايمته)' },
    { en: 'How long the permit takes', ar: 'مدة إصدار التصريح' },
  ],
};

export const catalog: Procedure[] = withNewsFraming(withNewsBasis(withRenewals(withHours(withPapers([remoteGeneralPoaCases, egyptEVisa, rationCardReplacement, rationCardActivation, helpNumbers, customsVisitorAllowance, customsReturningResident, customsRestrictedItems, customsBaggageCheck, residencePermitAppointment, ...digitalEgyptProcedures, ...ministryProcedures, ...otherSiteProcedures, ...gapsWorkProcedures, ...workProcedures, ...moreTopicProcedures, ...addedSiteProcedures, ...phoneProcedures, ...transportProcedures, ...dailyCoverage20261212, ...gapsWelfareProcedures, ...gapsMarriageProcedures, ...gapsPapersProcedures, ...gapsHomeProcedures, ...gapsServiceProcedures, ...gapsRightsProcedures, ...dailyCoverage20261214, ...dailyCoverage20261213, ...charityProcedures, ...dailyCoverage20261216, ...dailyCoverage20261215, ...dailyCoverage20261223])))));

export const findProcedure = (id: string): Procedure | null => catalog.find(procedure => procedure.id === id) ?? null;
