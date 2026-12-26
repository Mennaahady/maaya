import type { Audience } from '@/features/audience/audience';
import type { CategoryId } from './categories';
import type { Localized, Procedure, Question, Source } from './types';

/**
 * Services from the Digital Egypt portal (digital.gov.eg), the government's own service portal.
 *
 * Read on 2026-12-01 (services marked `readOn: ADDED` on 2026-12-03) and all 36 read again on 2026-12-06, one page per service, as the page shows to a visitor who is not signed in. Each page has
 * a description, terms and a list of required documents, and nothing else: no fee, processing time or delivery
 * information unless the page says so. So none appears here unless the page states it. Where a page's own text
 * looks copied from another service, the procedure says so instead of repeating it.
 *
 * Every procedure is built by `service()` from the same shape, so a step is the page's own claim and nothing is
 * added from memory. The English is a translation of the Arabic page.
 */
const CHECKED = '2026-12-06';
const REVIEW_BY = '2027-01-05';
const ADDED = { checkedAt: '2026-12-06', reviewBy: '2027-01-05' };
const OWNER = 'Ma’aya founder (reviewer to be assigned)';
const PORTAL = 'https://digital.gov.eg/categories/terms/';

const L = (en: string, ar: string): Localized => ({ en, ar });
const joinAr = (items: Localized[]) => items.map(item => item.ar).join('، ');
const joinEn = (items: Localized[]) => items.map(item => item.en).join('; ');

type Service = {
  id: string;
  category: CategoryId;
  /** The page's address segment, in Arabic as the portal writes it. */
  slug: string;
  /** The title as the portal writes it (Arabic) and a translation. */
  title: Localized;
  keywords: { en: string[]; ar: string[] };
  audiences?: Audience[];
  /** What the page says the service does, as one short sentence. */
  does: Localized;
  /** The page's conditions, one claim each. Empty when the page lists none. */
  conditions?: Localized[];
  /** The page has a terms box the person must accept before signing in. */
  hasTerms?: boolean;
  /** Required documents or inputs the page lists. Empty when it lists none. */
  documents?: Localized[];
  /** Other things the page says, such as delivery or how long it takes. */
  extra?: Localized[];
  /** The user must confirm each of these for the steps to apply (only conditions the page states as hard). */
  questions?: Question[];
  /** What the page does not establish, besides the fee and the time, which are added unless stated. */
  notEstablished?: Localized[];
  /** The page states how long it takes. */
  statesTime?: boolean;
  /** When this page was read, if not on the first reading day. */
  readOn?: { checkedAt: string; reviewBy: string };
  /** What another official page says about the same service, each claim under that page as its own source. */
  also?: Also[];
};

type Also = { source: Source; claims: Localized[] };

/** The Ministry of Interior's traffic portal, read on 2026-12-07. */
const traffic = (id: string, title: Localized, path: string, claims: Localized[]): Also => ({
  source: {
    id: `traffic-${id}-2026-12-07`,
    title,
    publisher: L('Ministry of Interior, Egypt traffic portal', 'وزارة الداخلية، بوابة مرور مصر'),
    url: `https://traffic.moi.gov.eg/Arabic/${path}`,
    publishedDate: null,
    checkedAt: '2026-12-07',
    reviewBy: REVIEW_BY,
    owner: OWNER,
    scope: L('What the traffic portal says about replacing this lost licence. It does not establish the fee or the time.', 'اللي بوابة المرور بتقوله عن بدل الفاقد للرخصة دي. المعلومات دي مش بتحدد الرسوم ولا المدة.'),
  },
  claims,
});

const noPoliceReport = L(
  'When you apply online, agreeing to the replacement counts as your official declaration of loss. It takes the place of the police station report.',
  'لما تقدم أونلاين، موافقتك على إصدار البدل بتعتبر إقرار رسمي بالفقد، وبتقوم مقام محضر الفقد في قسم الشرطة.',
);

function service(s: Service): Procedure {
  const readOn = s.readOn ?? { checkedAt: CHECKED, reviewBy: REVIEW_BY };
  const sourceId = `digital-egypt-${s.id}-${readOn.checkedAt}`;
  const conditions = s.conditions ?? [];
  const documents = s.documents ?? [];
  const notEstablished: Localized[] = [
    L('The fee amount', 'قيمة الرسوم'),
    ...(s.statesTime ? [] : [L('How long it takes', 'المدة')]),
    ...(s.notEstablished ?? []),
  ];
  const steps = [
    { id: 'what', text: L(`What it does: ${s.does.en}`, `بتعمل إيه: ${s.does.ar}`) },
    ...conditions.map((condition, index) => ({ id: `condition-${index + 1}`, text: condition })),
    { id: 'open', text: L(`Open the service “${s.title.en}” on the Digital Egypt portal.`, `افتح خدمة «${s.title.ar}» على بوابة مصر الرقمية.`) },
    s.hasTerms === false
      ? { id: 'sign-in', text: L('Sign in.', 'سجّل الدخول.') }
      : { id: 'accept-and-sign-in', text: L('Accept the terms and conditions, then sign in.', 'وافق على الشروط والأحكام وبعدين سجّل الدخول.') },
    // Where another page does list what to bring, the portal's empty list is not repeated against it.
    ...(documents.length > 0
      ? [{ id: 'documents', text: L(`Have ready: ${joinEn(documents)}.`, `جهّز: ${joinAr(documents)}.`) }]
      : s.also ? [] : [{ id: 'documents', text: L('No required documents are listed for this service.', 'مفيش مستندات مطلوبة مكتوبة للخدمة دي.') }]),
    ...(s.extra ?? []).map((text, index) => ({ id: `note-${index + 1}`, text })),
  ].map(step => ({ ...step, sourceId }));
  const also = s.also ?? [];
  const alsoSteps = also.flatMap(({ source, claims }) => claims.map((text, index) => ({ id: `${source.id}-${index + 1}`, text, sourceId: source.id })));

  return {
    id: s.id,
    title: s.title,
    category: s.category,
    keywords: s.keywords,
    audiences: s.audiences ?? ['egyptian'],
    questions: s.questions ?? [],
    sources: [{
      id: sourceId,
      title: L(`Digital Egypt: ${s.title.en}`, `مصر الرقمية: ${s.title.ar}`),
      publisher: L('Digital Egypt portal', 'بوابة مصر الرقمية'),
      url: `${PORTAL}${encodeURIComponent(s.slug)}`,
      publishedDate: null,
      checkedAt: readOn.checkedAt,
      reviewBy: readOn.reviewBy,
      owner: OWNER,
      scope: L(
        `Egyptians using this Digital Egypt service. It does not establish: ${joinEn(notEstablished).toLowerCase()}.`,
        `المصريين اللي بيستخدموا الخدمة دي على مصر الرقمية. المعلومات دي مش بتحدد: ${joinAr(notEstablished)}.`,
      ),
    }, ...also.map(entry => entry.source)],
    steps: [...steps, ...alsoSteps],
    fees: [],
    notEstablished,
  };
}

const holder: Question = { id: 'holder', label: L('I’m the ration card holder (head of the family)', 'أنا صاحب/ة البطاقة التموينية (رب/ربة الأسرة)') };
const clearance: Question = { id: 'clearance', label: L('I have a valid traffic-fines clearance certificate', 'معايا شهادة براءة ذمة (شهادة المخالفات) سارية') };
const rationExclusion = L('The exclusion rules for ration support must not apply to the card holder.', 'لازم شروط الاستبعاد من التموين ماتنطبقش على صاحب البطاقة.');

// ——— Ration card ———

export const rationUpdateData = service({
  id: 'ration-update-citizen-data',
  category: 'benefits',
  slug: 'استمارة-تحديث-بيانات-المواطن',
  title: L('Update your citizen data form', 'استمارة تحديث بيانات المواطن'),
  keywords: { en: ['update citizen data', 'citizen data form', 'unified card data'], ar: ['تحديث بيانات المواطن', 'استمارة تحديث', 'تحديث البيانات'] },
  does: L('Lets you update your personal data held by the responsible authority.', 'بتخليك تحدّث بياناتك الشخصية عند الجهة المختصة.'),
  conditions: [
    L('The data must match your national ID card exactly. To correct any of it, go back to the authority that owns it.', 'لازم البيانات تطابق بطاقة الرقم القومي بالظبط. ولو في بيان محتاج تصحيح ارجع للجهة المختصة بيه.'),
    L('The data you submit is legally binding: give correct, current data and use the service for lawful, personal purposes only.', 'البيانات اللي بتقدمها ملزمة قانونًا: قدّم بيانات محدّثة وصحيحة واستخدم الخدمة للأغراض القانونية والشخصية بس.'),
    L('Incomplete or false requests are refused, and false data or impersonation can lead to legal action.', 'أي طلب فيه بيانات ناقصة أو مزيفة بيترفض، والبيانات المزيفة أو انتحال الشخصية ممكن تتعرض لإجراء قانوني.'),
  ],
  documents: [
    L('the father’s national ID', 'بطاقة الرقم القومي للأب'),
    L('the mother’s national ID', 'بطاقة الرقم القومي للأم'),
    L('the electricity bill for the home', 'إيصال الكهرباء للوحدة السكنية'),
    L('the marriage document', 'وثيقة الزواج'),
    L('the children’s national IDs or birth certificates', 'بطاقة الرقم القومي للأبناء أو شهادة الميلاد'),
    L('the children’s qualifications', 'مؤهلات الأبناء'),
    L('the national IDs of other residents besides children and wives', 'بطاقة الرقم القومي للمقيمين بخلاف الأبناء والزوجات'),
    L('those residents’ qualifications', 'مؤهلات المقيمين'),
    L('the Integrated Services Card number, if you add a person with a disability', 'رقم بطاقة كارت الخدمات المتكاملة في حالة إضافة فردٍ ذي إعاقة'),
    L('the head of the family’s qualification', 'المؤهل الدراسي لرب الاسرة'),
    L('the details of private vehicles (chassis and engine number)', 'بيانات المركبات الخاصة (رقم الشاسيه ورقم الماتور)'),
  ],
  notEstablished: [L('Which authority holds the data, or what happens to your ration card', 'مين الجهة اللي عندها البيانات، أو إيه اللي بيحصل في بطاقة التموين')],
});

export const rationSeparateSelf = service({
  id: 'ration-separate-self',
  category: 'benefits',
  slug: 'فصل-نفسي',
  title: L('Separate yourself from a ration card', 'فصل نفسي من بطاقة التموين'),
  keywords: { en: ['separate from ration card', 'split ration card', 'new ration card for me'], ar: ['فصل نفسي', 'فصل من بطاقة التموين', 'استخراج بطاقة تموين جديدة'] },
  does: L('Separates you from your current ration card and issues you a new one.', 'بتفصلك من بطاقتك التموينية الحالية وبتطلعلك بطاقة جديدة.'),
  conditions: [
    rationExclusion,
    L('You must be a member of the card, not its head, because the head of the family cannot be separated.', 'لازم تكون عضو في البطاقة مش رب الأسرة، لأن رب الأسرة ماينفعش يتفصل.'),
  ],
  documents: [L('the details of the new governorate', 'بيانات المحافظة الجديدة')],
  questions: [{ id: 'member', label: L('I’m a member of the card, not its head', 'أنا عضو في البطاقة مش رب الأسرة') }],
});

export const rationAddFamily = service({
  id: 'ration-add-family',
  category: 'benefits',
  slug: 'ضم-أفراد-أسرتى',
  title: L('Add family members to your ration card', 'ضم أفراد أسرتي للبطاقة التموينية'),
  keywords: { en: ['add baby to ration card', 'newborn ration card', 'add newborn', 'add family to ration card', 'add family members ration', 'add wife ration', 'add children ration'], ar: ['إضافة مولود للتموين', 'ضم مولود', 'ضم أفراد أسرتي', 'ضم أفراد', 'إضافة أسرة للتموين'] },
  does: L('Adds family members who are not yet on a ration card to your card.', 'بتضم أفراد أسرتك اللي مش متقيدين تموينيًا على بطاقتك.'),
  conditions: [
    rationExclusion,
    L('Only the card holder (head of the family) can ask.', 'صاحب البطاقة (رب الأسرة) بس هو اللي يقدر يطلب.'),
    L('A head of family on another ration card cannot be moved onto yours.', 'مينفعش تنقل رب أسرة على بطاقة تموين تانية لبطاقتك.'),
    L('You can add only living family members who are members of other ration cards and not yet on yours, and none of them may be a head of family.', 'تقدر تضيف أفراد الأسرة الأحياء بس، اللي أعضاء في بطاقات تانية وليسوا على بطاقتك، وماحدش فيهم يكون رب أسرة.'),
  ],
  documents: [L('the details of the family members to add', 'بيانات أفراد الأسرة اللي هتتضم')],
  questions: [holder],
});

export const rationTransfer = service({
  id: 'ration-transfer-governorate',
  category: 'benefits',
  slug: 'نقل-من-محافظة-إلى-أخرى',
  title: L('Move a ration card to another governorate', 'نقل بطاقة التموين من محافظة إلى أخرى'),
  keywords: { en: ['move ration card', 'transfer ration card', 'ration card another governorate'], ar: ['نقل بطاقة التموين', 'نقل تموين', 'نقل من محافظة إلى أخرى'] },
  does: L('Moves your ration card from one governorate to another.', 'بتنقل بطاقتك التموينية من محافظة لمحافظة تانية.'),
  conditions: [rationExclusion, L('Only the card holder (head of the family) can ask.', 'صاحب البطاقة (رب الأسرة) بس هو اللي يقدر يطلب.')],
  documents: [L('the details of the new governorate', 'بيانات المحافظة الجديدة')],
  questions: [holder],
});

export const rationInquiry = service({
  id: 'ration-inquiry',
  category: 'benefits',
  slug: 'الاستعلام-عن-صرف',
  title: L('Check what your ration card has been issued', 'الاستعلام عن صرف البطاقة التموينية'),
  keywords: { en: ['ration inquiry', 'check ration', 'ration disbursement', 'subsidy stopped'], ar: ['استعلام عن صرف', 'الاستعلام عن التموين', 'صرف التموين', 'الدعم اتوقف', 'وقف الدعم'] },
  does: L('Lets you check the disbursement on your ration card.', 'بتخليك تستعلم عن صرف البطاقة التموينية.'),
  notEstablished: [L('Which documents the inquiry needs (the published document list reads like it was copied from another service)', 'المستندات المطلوبة للاستعلام (قايمة المستندات المعلنة شكلها منسوخة من خدمة تانية)')],
});

// ——— Civil status ———

export const nationalIdLost = service({
  id: 'national-id-lost',
  category: 'papers',
  slug: 'بدل-فاقد-بطاقة-الرقم-القومي',
  title: L('Replace a lost national ID card', 'بدل فاقد بطاقة الرقم القومي'),
  keywords: { en: ['lost national id', 'lost my national id', 'lost my id', 'lost id card', 'replace national id', 'lost id', 'stolen wallet', 'stole my wallet', 'lost my wallet'], ar: ['بدل فاقد بطاقة', 'بطاقة الرقم القومي فاقد', 'ضاعت البطاقة', 'بطاقة ضايعة', 'اتسرقت مني محفظتي', 'محفظتي اتسرقت', 'ضاعت محفظتي', 'محفظتي ضاعت'] },
  does: L('Issues a replacement for your lost national ID card from where you are and delivers it to your address.', 'بتطلعلك بدل فاقد لبطاقة الرقم القومي من مكانك وبتوصلها لعنوانك.'),
  notEstablished: [
    L('Which conditions or documents apply (none are published)', 'إيه الشروط أو المستندات (مفيش حاجة معلنة)'),
    L('How long delivery takes', 'مدة التوصيل'),
  ],
});

export const nationalIdDamaged = service({
  id: 'national-id-damaged',
  category: 'papers',
  slug: 'بدل-تالف-بطاقة-الرقم-القومي',
  title: L('Replace a damaged national ID card', 'بدل تالف بطاقة الرقم القومي'),
  keywords: { en: ['broken id card', 'my id card is broken', 'damaged national id', 'my id is damaged', 'damaged id card', 'replace damaged id'], ar: ['بدل تالف بطاقة', 'بطاقة تالفة', 'بطاقة الرقم القومي تالف'] },
  does: L('Issues a replacement for your damaged national ID card from where you are and delivers it to your address.', 'بتطلعلك بدل تالف لبطاقة الرقم القومي من مكانك وبتوصلها لعنوانك.'),
  notEstablished: [
    L('Which conditions or documents apply (none are published)', 'إيه الشروط أو المستندات (مفيش حاجة معلنة)'),
    L('How long delivery takes', 'مدة التوصيل'),
  ],
});

const byYourselfOrRelative: Question = { id: 'self-or-relative', label: L('I’m the person named, or a first-degree relative', 'أنا صاحب/ة الشأن أو من أقاربه من الدرجة الأولى') };

export const birthCertificateCopy = service({
  id: 'birth-certificate-copy',
  category: 'papers',
  slug: 'شهادة-الميلاد',
  title: L('Birth certificate (computerised, second copy or later)', 'شهادة الميلاد (مميكنة، نسخة تانية أو أكتر)'),
  keywords: { en: ['birth certificate', 'copy of birth certificate', 'birth certificate again', 'lost birth certificate', 'lost my birth certificate'], ar: ['شهادة ميلاد', 'شهادة الميلاد', 'نسخة شهادة ميلاد', 'بدل شهادة ميلاد'] },
  does: L('Issues a computerised birth certificate from where you are and delivers it to your address.', 'بتطلعلك شهادة ميلاد مميكنة من مكانك وبتوصلها لعنوانك.'),
  conditions: [
    L('This is for a second or later copy: a computerised birth certificate must already have been printed.', 'دي لنسخة تانية أو أكتر: لازم تكون شهادة ميلاد مميكنة اتطبعت قبل كده.'),
    L('Write the beneficiary’s name and their mother’s name correctly. The beneficiary is the person the certificate is printed for.', 'اكتب اسم المستفيد واسم أمه بشكل صحيح. المستفيد هو الشخص اللي الشهادة هتتطبع باسمه.'),
    L('The applicant must be the person named or a first-degree relative.', 'لازم مقدم الطلب يكون صاحب الشأن أو من أقاربه من الدرجة الأولى.'),
  ],
  questions: [byYourselfOrRelative, { id: 'printed-before', label: L('A computerised birth certificate was printed for this person before', 'اتطبعت شهادة ميلاد مميكنة للشخص ده قبل كده') }],
});

export const birthCertificateFirst = service({
  id: 'birth-certificate-first',
  category: 'papers',
  slug: 'اصدار-شهادة-ميلاد-مميكنة-لأول-مرة',
  title: L('Birth certificate, computerised, first time', 'إصدار شهادة ميلاد مميكنة لأول مرة'),
  keywords: { en: ['my son was born', 'my daughter was born', 'ebny etwalad', 'benty etwaladet', 'register my baby', 'baby birth certificate', 'newborn birth certificate', 'first birth certificate', 'new birth certificate', 'birth certificate first time'], ar: ['تسجيل مولود', 'ابني اتولد', 'بنتي اتولدت', 'شهادة ميلاد لمولود', 'شهادة ميلاد لأول مرة', 'شهادة ميلاد جديدة'] },
  does: L('Issues a computerised birth certificate for the first time from where you are.', 'بتطلعلك شهادة ميلاد مميكنة لأول مرة من مكانك.'),
  conditions: [
    L('It is issued only if no computerised birth certificate has been issued before.', 'بتتطلع بشرط إن مفيش شهادة ميلاد مميكنة اتطلعت قبل كده.'),
    L('Write the beneficiary’s name and their mother’s name correctly. The beneficiary is the person the certificate is printed for.', 'اكتب اسم المستفيد واسم أمه بشكل صحيح. المستفيد هو الشخص اللي الشهادة هتتطبع باسمه.'),
    L('The applicant must be the person named or a first-degree relative.', 'لازم مقدم الطلب يكون صاحب الشأن أو من أقاربه من الدرجة الأولى.'),
  ],
  questions: [byYourselfOrRelative, { id: 'first-time', label: L('No computerised birth certificate has been issued for this person before', 'مفيش شهادة ميلاد مميكنة اتطلعت للشخص ده قبل كده') }],
});

export const deathCertificate = service({
  id: 'death-certificate',
  category: 'papers',
  slug: 'اصدار-شهادة-وفاة-مميكنة-مطبوعة-مسبقا',
  title: L('Death certificate (computerised, printed before)', 'إصدار شهادة وفاة مميكنة مطبوعة مسبقًا'),
  keywords: { en: ['died and we need the papers', 'death certificate', 'copy of death certificate'], ar: ['شهادة وفاة', 'استخراج شهادة وفاة'] },
  does: L('Issues a computerised death certificate from where you are and delivers it to your address.', 'بتطلعلك شهادة وفاة مميكنة من مكانك وبتوصلها لعنوانك.'),
  conditions: [
    L('The death certificate must already have been printed before.', 'لازم شهادة الوفاة تكون اتطبعت قبل كده.'),
    L('Write the deceased’s name and their mother’s name in three or four parts.', 'اكتب اسم المتوفى واسم أمه ثلاثي أو رباعي.'),
    L('The applicant must be a first-degree relative only.', 'لازم مقدم الطلب يكون من الأقارب من الدرجة الأولى بس.'),
  ],
  questions: [{ id: 'relative', label: L('I’m a first-degree relative of the person', 'أنا من أقارب المتوفى من الدرجة الأولى') }, { id: 'printed-before', label: L('The death certificate was printed before', 'شهادة الوفاة اتطبعت قبل كده') }],
});

export const marriageCertificateCopy = service({
  id: 'marriage-certificate-copy',
  category: 'papers',
  slug: 'إصدار-قسيمة-زواج-مميكنة-مطبوعة-مسبقا',
  title: L('Marriage certificate (computerised, printed before)', 'إصدار قسيمة زواج مميكنة مطبوعة مسبقًا'),
  keywords: { en: ['marriage certificate', 'marriage document copy', 'copy of marriage certificate'], ar: ['قسيمة زواج', 'وثيقة زواج', 'استخراج قسيمة زواج'] },
  does: L('Issues a computerised marriage certificate that was printed before, from where you are.', 'بتطلعلك قسيمة زواج مميكنة اتطبعت قبل كده من مكانك.'),
  conditions: [
    L('The marriage certificate must already have been printed before.', 'لازم قسيمة الزواج تكون اتطبعت قبل كده.'),
    L('Write the husband’s and wife’s details (three or four names).', 'اكتب بيانات الزوج والزوجة (ثلاثي أو رباعي).'),
    L('The marriage date must be after April 1962.', 'لازم تاريخ الزواج يكون بعد أبريل 1962.'),
    L('The applicant must be one of the two people named.', 'لازم مقدم الطلب يكون صاحب الشأن.'),
  ],
  questions: [{ id: 'party', label: L('I’m one of the two people named', 'أنا واحد من الطرفين') }, { id: 'after-1962', label: L('The marriage was after April 1962 and the certificate was printed before', 'الزواج بعد أبريل 1962 والقسيمة اتطبعت قبل كده') }],
});

export const divorceCertificateCopy = service({
  id: 'divorce-certificate-copy',
  category: 'papers',
  slug: 'إصدار-قسيمة-طلاق-مميكنة-مطبوعة-مسبقا',
  title: L('Divorce certificate (computerised, printed before)', 'إصدار قسيمة طلاق مميكنة مطبوعة مسبقًا'),
  keywords: { en: ['divorce certificate', 'divorce document copy'], ar: ['قسيمة طلاق', 'وثيقة طلاق', 'استخراج قسيمة طلاق'] },
  does: L('Issues a computerised divorce certificate that was printed before, from where you are.', 'بتطلعلك قسيمة طلاق مميكنة اتطبعت قبل كده من مكانك.'),
  conditions: [
    L('The divorce certificate must already have been printed before.', 'لازم قسيمة الطلاق تكون اتطبعت قبل كده.'),
    L('Write the details of the divorced man and woman (three or four names).', 'اكتب بيانات المطلق والمطلقة (ثلاثي أو رباعي).'),
    L('The divorce date must be after April 1962.', 'لازم تاريخ الطلاق يكون بعد أبريل 1962.'),
    L('The applicant must be one of the two people named.', 'لازم مقدم الطلب يكون صاحب الشأن.'),
  ],
  questions: [{ id: 'party', label: L('I’m one of the two people named', 'أنا واحد من الطرفين') }, { id: 'after-1962', label: L('The divorce was after April 1962 and the certificate was printed before', 'الطلاق بعد أبريل 1962 والقسيمة اتطبعت قبل كده') }],
});

export const criminalRecord = service({
  id: 'criminal-record-certificate',
  category: 'papers',
  slug: 'إصدار-صحيفة-حالة-جنائية-مميكنة',
  title: L('Criminal record certificate (computerised)', 'طلب إصدار صحيفة حالة جنائية مميكنة'),
  keywords: { en: ['feesh w tashbeeh', 'fesh w tashbih', 'criminal record', 'criminal record certificate', 'police clearance', 'good conduct certificate', 'fish and tashbih', 'criminal record papers for a new job', 'criminal record for a new hire'], ar: ['صحيفة حالة جنائية', 'فيش وتشبيه', 'فيش جنائي', 'صحيفة جنائية', 'فيش ضمن ورق التعيين', 'فيش ضمن مسوغات التعيين', 'فيش للشغل الجديد'] },
  does: L('Lets you ask for a computerised criminal record certificate from where you are.', 'بتخليك تطلب صحيفة حالة جنائية مميكنة من مكانك.'),
  conditions: [
    L('You apply yourself and for yourself, using the data on your national ID card.', 'بتقدم بنفسك ولنفسك، من بيانات بطاقة الرقم القومي.'),
    L('The certificate is handed only to the applicant in person, inside Egypt, after checking the national ID card.', 'الصحيفة مابتتسلمش غير للشخص المتقدم بنفسه جوه مصر بعد التحقق من بطاقة الرقم القومي.'),
    L('Your ten fingerprints must already have been registered with the Civil Status sector.', 'لازم تكون بصماتك العشرة اتسجلت قبل كده في قطاع الأحوال المدنية.'),
    L('Pay the set fee first, so the request is registered and you can receive the service.', 'ادفع الرسوم المقررة الأول عشان الطلب يتسجل وتستلم الخدمة.'),
    L('The certificate is finished within 72 hours of the request being accepted, then handed to the post to deliver to you.', 'الصحيفة بتخلص خلال 72 ساعة من قبول الطلب وبتتسلم للبريد يوصلها ليك.'),
    L('You must be living in Egypt and inside it when you apply and when you collect it from Egypt Post.', 'لازم تكون مقيم في مصر وجواها وقت التقديم ووقت الاستلام من البريد المصري.'),
    L('After handing your request to the post, you can track the shipment with the “Track your shipment” service using the shipment number.', 'بعد تسليم طلبك للبريد تقدر تتابع الشحنة من خدمة «تتبع شحنتك» برقم الشحنة.'),
  ],
  documents: [L('your national ID number', 'رقم بطاقة الرقم القومي')],
  questions: [
    { id: 'in-egypt', label: L('I’m in Egypt and applying for myself', 'أنا في مصر وبقدم لنفسي') },
    { id: 'fingerprints', label: L('My ten fingerprints were registered with Civil Status before', 'بصماتي العشرة اتسجلت في الأحوال المدنية قبل كده') },
  ],
  statesTime: true,
});

// ——— Driving and vehicle licences ———

export const drivingLicenceLost = service({
  id: 'driving-licence-lost',
  category: 'driving',
  slug: 'اصدار-بدل-فاقد-رخصة-قيادة',
  title: L('Replace a lost driving licence', 'إصدار بدل فاقد رخصة قيادة'),
  keywords: { en: ['lost driving licence', 'lost driving license', 'lost driver license', 'replace driving licence'], ar: ['بدل فاقد رخصة قيادة', 'رخصة قيادة ضايعة', 'رخصة القيادة فاقد', 'رخصتي ضاعت'] },
  does: L('Lets you apply for a replacement for your lost driving licence from where you are.', 'بتخليك تقدم على بدل فاقد لرخصتك من مكانك.'),
  conditions: [
    L('You must have a valid traffic-fines clearance certificate.', 'لازم يكون عندك شهادة براءة ذمة (شهادة المخالفات) سارية.'),
    L('Your licence must be valid, and must be a licence, not a permit.', 'لازم حالة الرخصة تكون سارية وتكون رخصة وليست تصريح.'),
  ],
  documents: [L('a copy of your valid national ID, with the original to be seen', 'صورة بطاقة الرقم القومي سارية والاطلاع على الأصل'), L('the fines clearance certificate', 'شهادة براءة الذمة (شهادة المخالفات)')],
  questions: [clearance, { id: 'licence-valid', label: L('My licence is valid and is a licence, not a permit', 'رخصتي سارية وهي رخصة مش تصريح') }],
  also: [traffic('driving-lost', L('Traffic portal: replace a lost driving licence', 'بوابة المرور: بدل فاقد رخصة القيادة'), 'Pages/terms-drivinglicense-replacement-of-lost.aspx', [noPoliceReport])],
});

export const drivingLicenceDamaged = service({
  id: 'driving-licence-damaged',
  category: 'driving',
  slug: 'اصدار-بدل-تالف-رخصة-قيادة',
  title: L('Replace a damaged driving licence', 'إصدار بدل تالف رخصة قيادة'),
  keywords: { en: ['damaged driving licence', 'damaged driving license', 'damaged driver license'], ar: ['بدل تالف رخصة قيادة', 'رخصة قيادة تالفة'] },
  does: L('Lets you apply for a replacement for your damaged driving licence from where you are.', 'بتخليك تقدم على بدل تالف لرخصتك من مكانك.'),
  hasTerms: false,
  documents: [
    L('a copy of your valid national ID, with the original to be seen', 'صورة بطاقة الرقم القومي سارية والاطلاع على الأصل'),
    L('the damaged licence', 'الرخصة التالفة'),
    L('a valid fines clearance certificate', 'شهادة براءة الذمة (شهادة المخالفات) سارية'),
  ],
});

export const vehicleLicenceRenew = service({
  id: 'vehicle-licence-renew',
  category: 'driving',
  slug: 'تجديد-رخصة-مركبة',
  title: L('Renew a vehicle licence', 'تجديد رخصة مركبة'),
  keywords: { en: ['renew my car licence', 'renew car licence', 'renew vehicle licence', 'renew car license', 'car registration renewal', 'renew car'], ar: ['تجديد رخصة مركبة', 'تجديد رخصة سيارة', 'تجديد رخصة العربية'] },
  does: L('Renews your vehicle’s licence from where you are, and can deliver it to your home if the vehicle has no inspection due or sale ban.', 'بتجدد رخصة مركبتك من مكانك وتقدر توصلها لبيتك لو مفيش فحص مطلوب أو حظر بيع على المركبة.'),
  conditions: [
    L('You choose the vehicle licence to renew.', 'بتختار رخصة المركبة اللي عايز تجددها.'),
    L('The vehicle must be a private car or a motorcycle, under 2030 CC.', 'لازم المركبة تكون ملاكي أو دراجة نارية وأقل من 2030 سي سي.'),
    L('You must pay all fees, fines and insurance to renew the licence.', 'لازم تدفع كل الرسوم والمخالفات والتأمين عشان تجدد الرخصة.'),
    L('The licence cannot be delivered if a technical inspection is due or there is a sale ban.', 'مينفعش الرخصة تتوصل لو مطلوب فحص فني أو في حظر بيع.'),
    L('If there is no inspection or ban, you choose delivery to an address or collecting it from the traffic unit.', 'لو مفيش فحص أو حظر، بتختار تتوصلك لعنوان أو تستلمها من وحدة المرور.'),
    L('If you choose delivery, the request is updated with a shipment number once the licence is issued.', 'لو اخترت التوصيل، الطلب بيتحدّث برقم الشحنة بعد إصدار الرخصة.'),
  ],
  documents: [
    L('the previous licence', 'الرخصة السابقة'),
    L('a copy of your valid national ID, with the original to be seen', 'صورة بطاقة الرقم القومي سارية والاطلاع على الأصل'),
    L('the fines clearance certificate', 'شهادة براءة الذمة (شهادة المخالفات)'),
  ],
  questions: [
    { id: 'type', label: L('The vehicle is a private car or a motorcycle', 'المركبة ملاكي أو دراجة نارية') },
    { id: 'cc', label: L('The vehicle is under 2030 CC', 'المركبة أقل من 2030 سي سي') },
  ],
  notEstablished: [L('What the delivery fee is', 'رسوم التوصيل')],
});

export const vehicleLicenceLost = service({
  id: 'vehicle-licence-lost',
  category: 'driving',
  slug: 'بدل-فاقد-رخصة-مركبة',
  title: L('Replace a lost vehicle licence', 'بدل فاقد رخصة مركبة'),
  keywords: { en: ['lost car licence', 'lost vehicle licence', 'lost car license', 'lost car registration'], ar: ['بدل فاقد رخصة مركبة', 'رخصة عربية ضايعة', 'رخصة السيارة فاقد'] },
  does: L('Lets you apply for a replacement for your lost vehicle licence from where you are.', 'بتخليك تقدم على بدل فاقد لرخصة مركبتك من مكانك.'),
  hasTerms: false,
  also: [
    traffic('vehicle-lost', L('Traffic portal: replace a lost vehicle licence', 'بوابة المرور: بدل فاقد رخصة المركبة'), 'Pages/terms-vehicleslicense-replacement-of-lost.aspx', [
      noPoliceReport,
      L('You need a fines clearance certificate, and the licence must be valid and not a permit.', 'لازم يكون معاك شهادة براءة الذمة، والرخصة تكون سارية ومش تصريح.'),
      L('Have ready: a copy of your valid national ID, with the original to be seen, and the fines clearance certificate.', 'جهّز: صورة بطاقة الرقم القومي سارية والاطلاع على الأصل، وشهادة براءة الذمة.'),
    ]),
    traffic('vehicle-plates', L('Traffic portal: lost or damaged vehicle licences', 'بوابة المرور: بدل فاقد أو تالف لرخص التسيير'), 'OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=6', [
      L('If the number plates are lost too, report it to the nearest police or traffic station, then ask your traffic department for replacement plates.', 'لو اللوحات المعدنية ضاعت كمان، بلّغ أقرب قسم شرطة أو مرور، وبعدين اطلب بدل فاقد للوحات من المرور المختص.'),
    ]),
  ],
});

export const vehicleLicenceDamaged = service({
  id: 'vehicle-licence-damaged',
  category: 'driving',
  slug: 'اصدار-بدل-تالف-رخصة-مركبة',
  title: L('Replace a damaged vehicle licence', 'بدل تالف رخصة مركبة'),
  keywords: { en: ['damaged car licence', 'damaged vehicle licence', 'damaged car license'], ar: ['بدل تالف رخصة مركبة', 'رخصة العربية تالفة'] },
  does: L('Lets you apply for a replacement for your damaged vehicle licence from where you are.', 'بتخليك تقدم على بدل تالف لرخصة مركبتك من مكانك.'),
  hasTerms: false,
  notEstablished: [L('Which conditions or documents apply (none are published)', 'إيه الشروط أو المستندات (مفيش حاجة معلنة)')],
});

export const vehicleFinesCheck = service({
  id: 'vehicle-fines-check',
  category: 'driving',
  slug: 'استعلام-عن-مخالفات-رخصة-مركبة',
  title: L('Check the traffic fines on a vehicle', 'استعلام عن مخالفات رخصة مركبة'),
  keywords: { en: ['car fines', 'vehicle fines', 'traffic fines on my car', 'check car violations', 'traffic violations'], ar: ['مخالفات مركبة', 'مخالفات السيارة', 'استعلام عن مخالفات', 'مخالفات المرور'] },
  does: L('Lets you check the fines on your vehicles’ licences and see the recorded violation forms.', 'بتخليك تستعلم عن مخالفات رخص مركباتك وتشوف نماذج المخالفات المسجلة.'),
  hasTerms: false,
  documents: [L('the licence type', 'نوع الرخصة'), L('the plate number', 'رقم اللوحة')],
  notEstablished: [L('How to pay the fines (that is a separate service)', 'إزاي تسدد المخالفات (دي خدمة تانية)')],
});

const finesDelivery: Localized[] = [
  L('The clearance certificate (a certificate that traffic fines have been paid) is delivered by a post courier within three working days of the request, to the address you give, for an extra delivery fee shown when you make the request. The courier calls you to agree a time.', 'الشهادة (شهادة بشأن الوفاء بالغرامات في قضايا المرور) بيوصلها مندوب البريد خلال ثلاثة أيام عمل من تقديم الطلب على العنوان اللي كتبته، مقابل مصاريف توصيل إضافية بتظهر وإنت بتعمل الطلب. المندوب بيكلمك عشان تتفقوا على ميعاد.'),
  L('It is handed over in a sealed envelope to you or to your legal representative.', 'بتتسلم في مظروف مقفول ليك أو لمن ينوب عنك قانونًا.'),
  L('If you miss the delivery or refuse to take it, the envelope goes back to the traffic prosecution, which issued it, and you pay the delivery costs.', 'لو فاتك ميعاد التسليم أو رفضت تستلم، المظروف بيرجع لنيابة المرور اللي أصدرته وإنت بتتحمل مصاريف التوصيل.'),
];

export const drivingFinesCheck = service({
  id: 'driving-fines-check',
  category: 'driving',
  slug: 'استعلام-عن-مخالفات-رخص-القيادة',
  title: L('Check the traffic fines on a driving licence', 'استعلام عن مخالفات رخص القيادة'),
  keywords: { en: ['driving licence fines', 'driving license fines', 'licence violations', 'check driving fines'], ar: ['مخالفات رخص القيادة', 'مخالفات رخصة قيادة', 'استعلام مخالفات الرخصة'] },
  does: L('Lets you check the fines on a driving licence and see the recorded violation forms.', 'بتخليك تستعلم عن مخالفات رخص القيادة وتشوف نماذج المخالفات المسجلة.'),
  conditions: finesDelivery,
  documents: [L('the licence type', 'نوع الرخصة'), L('the licence number', 'رقم الرخصة')],
  extra: [],
});

export const drivingFinesPay = service({
  id: 'driving-fines-pay',
  category: 'driving',
  slug: 'سداد-مخالفات-رخص-القيادة',
  title: L('Pay driving licence fines and get a fines clearance certificate', 'سداد مخالفات رخص القيادة واستخراج شهادة براءة الذمة'),
  keywords: { en: ['pay traffic fines', 'pay driving fines', 'fines clearance certificate', 'pay fines'], ar: ['سداد مخالفات', 'سداد مخالفات رخص القيادة', 'شهادة براءة الذمة', 'دفع مخالفات'] },
  does: L('Lets you pay driving licence fines and get a fines clearance certificate.', 'بتخليك تسدد مخالفات رخص القيادة وتطلع شهادة براءة الذمة.'),
  conditions: finesDelivery,
  notEstablished: [L('How much any fine is', 'قيمة أي مخالفة')],
});

export const vehicleFinesPay = service({
  id: 'vehicle-fines-pay',
  category: 'driving',
  slug: 'خدمة-سداد-مخالفات',
  title: L('Pay vehicle fines, get a clearance certificate or appeal', 'خدمة سداد مخالفات'),
  keywords: { en: ['pay vehicle fines', 'appeal traffic fine', 'appeal fine', 'dispute traffic fine'], ar: ['سداد مخالفات مركبة', 'تظلم على مخالفة', 'التظلم من مخالفة'] },
  does: L('Lets you pay fines and get a fines clearance certificate, or appeal.', 'بتخليك تسدد المخالفات وتطلع شهادة براءة الذمة أو تتظلم.'),
  // On 2026-12-06 the page showed the same three delivery terms as the driving-licence fines page, and a box to accept them.
  conditions: finesDelivery,
  notEstablished: [L('How to appeal', 'إزاي تتظلم')],
});

// ——— Other everyday services ———

export const insuranceNumberLookup = service({
  id: 'social-insurance-number',
  category: 'benefits',
  slug: 'استعلام-عن-الرقم-التأميني',
  title: L('Find your social insurance number', 'استعلام عن الرقم التأميني'),
  keywords: { en: ['insurance number', 'social insurance number', 'find my insurance number'], ar: ['الرقم التأميني', 'رقم التأمينات', 'استعلام عن الرقم التأميني'] },
  does: L('Lets you find your own insurance number from where you are.', 'بتخليك تعرف رقمك التأميني من مكانك.'),
  hasTerms: false,
});

const travelConditions: Localized[] = [
  L('The citizen must be older than 21.', 'لازم المواطن يكون أكبر من 21 سنة.'),
  L('The first parties’ ID cards must be valid.', 'لازم بطاقات الأطراف الأولى تكون سارية.'),
  L('The person asking for the service must be one of the first parties to the declaration.', 'لازم طالب الخدمة يكون أحد الأطراف الأولى للإقرار.'),
  L('Keep the request number you get on the portal, and go to the notary office or branch on the day and time you chose.', 'احتفظ برقم الطلب اللي بتاخده من البوابة وروح مكتب أو فرع التوثيق في اليوم والميعاد اللي اخترته.'),
];
const travelQuestions: Question[] = [
  { id: 'over-21', label: L('I’m over 21 and my national ID is valid', 'أنا أكبر من 21 سنة وبطاقتي سارية') },
];

export const travelDeclarationWife = service({
  id: 'travel-declaration-wife',
  category: 'legal',
  slug: 'تحرير-اقرار-رسمي-بسفر-الزوجة',
  title: L('Official declaration for your wife’s travel abroad', 'تحرير إقرار رسمي بسفر الزوجة'),
  keywords: { en: ['wife travel declaration', 'wife travel permission', 'wife hajj declaration', 'declaration for wife to travel'], ar: ['إقرار بسفر الزوجة', 'سفر الزوجة', 'إقرار سفر زوجة'] },
  does: L('Lets you draft a declaration for your wife to travel outside Egypt, for Hajj or any other purpose, under the laws and rules in force.', 'بتخليك تحرر إقرار بسفر زوجتك خارج البلاد، لأداء مناسك الحج أو لأي غرض تاني، وفقًا للقوانين والضوابط المعمول بها.'),
  conditions: travelConditions,
  questions: travelQuestions,
  notEstablished: [L('What you need to bring to the notary office (none are published)', 'إيه اللي تجيبه معاك مكتب التوثيق (مفيش حاجة معلنة)')],
});

export const travelDeclarationSon = service({
  id: 'travel-declaration-son',
  category: 'legal',
  slug: 'تحرير-إقرار-رسمي-بسفر-الإبن',
  title: L('Official declaration for your son’s travel abroad', 'تحرير إقرار رسمي بسفر الابن'),
  keywords: { en: ['son travel declaration', 'child travel declaration', 'child travel permission', 'declaration for son to travel'], ar: ['إقرار بسفر الابن', 'سفر الابن', 'إقرار سفر ابن'] },
  does: L('Lets you draft a declaration for your son to travel outside Egypt, for Hajj, Umrah or any other purpose, under the laws and rules in force.', 'بتخليك تحرر إقرار بسفر ابنك خارج البلاد، لأداء مناسك الحج أو العمرة أو لأي غرض تاني، وفقًا للقوانين والضوابط المعمول بها.'),
  conditions: travelConditions,
  questions: travelQuestions,
  notEstablished: [L('What you need to bring to the notary office (none are published)', 'إيه اللي تجيبه معاك مكتب التوثيق (مفيش حاجة معلنة)')],
});

export const notaryAppointment = service({
  id: 'notary-appointment',
  category: 'legal',
  slug: 'حجز-ميعاد-توثيق',
  title: L('Book an appointment at a notary office', 'حجز ميعاد في مكتب توثيق'),
  keywords: { en: ['notary appointment', 'book notary', 'notary office appointment', 'book appointment notary'], ar: ['حجز ميعاد توثيق', 'ميعاد توثيق', 'حجز ميعاد في مكتب توثيق', 'ميعاد الشهر العقاري'] },
  does: L('Lets you book an appointment in advance at any notary office in the country.', 'بتخليك تحجز ميعاد مسبق في أي مكتب توثيق في الجمهورية.'),
  conditions: [L('The person booking must be one of the parties to the document (the first or the second party).', 'لازم اللي بيحجز يكون أحد أطراف المحرر (الطرف الأول أو الطرف التاني).')],
  questions: [{ id: 'party', label: L('I’m one of the parties to the document', 'أنا أحد أطراف المحرر') }],
});

// ——— Added on 3 December: vehicle sale, health insurance, property, pensions, education ———

const saleConditions: Localized[] = [
  L('You must be at least 21.', 'لازم يكون عمرك 21 سنة على الأقل.'),
  L('The licence must be valid.', 'لازم الرخصة تكون سارية.'),
  L('The vehicle must belong to one person, not shared between several.', 'لازم المركبة تكون ملك شخص واحد، مش مشتركة بين أكتر من حد.'),
  L('Powers of attorney and sale contracts are offered for private vehicles with the new plates (numbers and letters) only.', 'التوكيلات وعقود البيع متاحة للمركبات الملاكي اللي عليها لوحات جديدة (أرقام وحروف) بس.'),
  L('The portal cannot make one for more than one other party.', 'مينفعش تعمله لأكتر من طرف من خلال البوابة.'),
  L('Both parties’ national ID cards must be valid, and you enter the second party’s national ID number.', 'لازم بطاقة الطرفين تكون سارية، وبتدخل الرقم القومي للطرف التاني.'),
  L('You must be one of the first parties to the document.', 'لازم تكون أحد الأطراف الأولى للمحرر.'),
  L('The vehicle data comes electronically from the traffic department. If it differs from reality, go to the traffic unit to correct it.', 'بيانات المركبة بتيجي إلكترونيًا من المرور. لو في اختلاف عن الواقع روح وحدة المرور تعدّلها.'),
  L('Keep the request number, and go to the notary office or branch you chose on the day and time you chose.', 'احتفظ برقم الطلب وروح مكتب أو فرع التوثيق اللي اخترته في اليوم والميعاد.'),
];
const saleQuestions: Question[] = [
  { id: 'sole-owner', label: L('I’m 21 or over, and the vehicle belongs to one person', 'عمري 21 سنة أو أكتر، والمركبة ملك شخص واحد') },
  { id: 'private-new-plates', label: L('It is a private vehicle with the new plates (numbers and letters)', 'المركبة ملاكي وعليها لوحات جديدة (أرقام وحروف)') },
];
const saleCopied = L('Whether every term applies to cars (parts of the published terms speak of a motorcycle)', 'لو كل الشروط بتنطبق على العربيات (أجزاء من الشروط المعلنة بتتكلم عن دراجة نارية)');

export const vehicleSaleContract = service({
  id: 'vehicle-sale-contract',
  readOn: ADDED,
  category: 'driving',
  slug: 'تحرير-عقد-بيع-مركبة',
  title: L('Draft a vehicle sale contract', 'تحرير عقد بيع مركبة'),
  keywords: { en: ['sell my car', 'vehicle sale contract', 'car sale contract'], ar: ['عقد بيع مركبة', 'عقد بيع سيارة', 'بيع العربية'] },
  does: L('Lets you draft a vehicle sale contract.', 'بتمكنك من تحرير عقد بيع مركبة.'),
  conditions: saleConditions,
  questions: saleQuestions,
  notEstablished: [saleCopied],
});

export const vehicleSalePoa = service({
  id: 'vehicle-sale-poa',
  readOn: ADDED,
  category: 'driving',
  slug: 'تحرير-توكيل-بيع-مركبة',
  title: L('Draft a power of attorney to sell a vehicle', 'تحرير توكيل بيع مركبة'),
  keywords: { en: ['power of attorney to sell car', 'vehicle sale power of attorney'], ar: ['توكيل بيع مركبة', 'توكيل بيع سيارة', 'توكيل بيع عربية'] },
  does: L('Lets you draft a power of attorney to sell a vehicle.', 'بتمكنك من تحرير توكيل بيع مركبة.'),
  conditions: saleConditions,
  questions: saleQuestions,
  notEstablished: [saleCopied],
});

export const vehicleDataVerify = service({
  id: 'vehicle-data-verify',
  readOn: ADDED,
  category: 'driving',
  slug: 'التأكد-من-صحة-بيانات-مركبة',
  title: L('Check a car licence before buying it used', 'التأكد من صحة بيانات مركبة'),
  keywords: { en: ['check used car', 'buying a used car', 'check car licence data'], ar: ['صحة بيانات مركبة', 'شراء عربية مستعملة', 'التأكد من رخصة عربية'] },
  does: L('Lets you check that the data on a car licence is correct and that a traffic licensing unit issued it. The service advises using it before buying any used vehicle.', 'بتتأكد من صحة بيانات رخصة السيارة وإنها صادرة من وحدة تراخيص مرور. الخدمة بتنصح باستخدامها قبل شراء أي مركبة مستعملة.'),
  hasTerms: false,
});

export const healthInsuranceFamily = service({
  id: 'health-insurance-family',
  readOn: ADDED,
  category: 'benefits',
  slug: 'تسجيل-اسرة-تأمينية-جديدة',
  title: L('Register your family for Universal Health Insurance', 'تسجيل أسرة تأمينية جديدة (التأمين الصحي الشامل)'),
  keywords: { en: ['health insurance', 'universal health insurance', 'register family health insurance', 'medical insurance'], ar: ['التأمين الصحي الشامل', 'تسجيل أسرة تأمينية', 'كارت التأمين الصحي'] },
  does: L('Lets you add and register all members of your insured family with the insurance authority.', 'بتمكنك من إضافة وتسجيل كل أفراد أسرتك التأمينية في الهيئة.'),
  conditions: [
    L('It is for Egyptians with a valid national ID in the governorates where the system applies. People in North Sinai can register at the system’s offices in Ismailia or South Sinai.', 'متاحة للمصريين اللي معاهم بطاقة سارية في محافظات تطبيق المنظومة. أهالي شمال سيناء يقدروا يسجلوا في مكاتب المنظومة بالإسماعيلية أو جنوب سيناء.'),
    L('It is not available to people already registered.', 'مش متاحة لمن اتسجل قبل كده.'),
    L('If some data is incomplete, go to the nearest customer service office or primary care outlet of the authority to complete it and finish registering there.', 'لو في بيانات ناقصة روح أقرب مكتب خدمة عملاء أو منفذ للهيئة عند وحدة رعاية أولية تستكملها وتتم التسجيل هناك.'),
    L('The head of the family may choose the primary care unit nearest home, and receives the insurance card with the family file number once registration is complete.', 'من حق رب الأسرة يختار أقرب وحدة رعاية أولية لسكنه ويستلم كارت التأمين وعليه رقم الملف العائلي بعد اكتمال التسجيل.'),
    L('After registering, the head of the family goes to the chosen primary care unit or centre for the first check and to open the family file.', 'بعد التسجيل رب الأسرة بيروح الوحدة أو المركز اللي اختاره للفحص المبدئي وفتح الملف العائلي.'),
    L('People not covered by the social insurance law must go to a customer service centre in the governorate to give work and income data and pay contributions to get the card.', 'غير الخاضعين لقانون التأمينات الاجتماعية لازم يروحوا مركز خدمة العملاء في محافظة التطبيق لاستيفاء بيانات العمل والدخل ودفع الاشتراكات لاستخراج الكارت.'),
  ],
  documents: [L('the beneficiaries’ details', 'بيانات المستفيدين'), L('address details', 'بيانات العنوان')],
  questions: [
    { id: 'in-scope', label: L('I have a valid national ID and I’m in a governorate where the system applies', 'معايا بطاقة سارية وأنا في محافظة بتطبق المنظومة') },
    { id: 'not-registered', label: L('My family has not been registered before', 'أسرتي ماتسجلتش قبل كده') },
  ],
  notEstablished: [L('Which governorates apply the system, and how much the contributions are', 'أنهي المحافظات بتطبق المنظومة، وقيمة الاشتراكات')],
});

export const registeredContractCopy = service({
  id: 'registered-contract-copy',
  readOn: ADDED,
  category: 'property',
  slug: 'إستخراج-صورة-من-عقد-مشهر',
  title: L('Copy of a registered property contract', 'استخراج صورة من عقد مشهر'),
  keywords: { en: ['registered contract copy', 'copy of property contract', 'real estate registry copy'], ar: ['صورة من عقد مشهر', 'عقد مشهر', 'صورة عقد الشقة المسجل'] },
  does: L('Lets you get a copy of a contract registered with the real estate registry.', 'بتمكنك من استخراج صورة من عقد مشهر.'),
  conditions: [L('The document must already have been issued a first time.', 'لازم يكون المستند اتطلع لأول مرة قبل كده.')],
  documents: [L('the contract number', 'رقم العقد'), L('the year of the contract', 'سنة العقد')],
  questions: [{ id: 'issued-before', label: L('The document was already issued once', 'المستند اتطلع مرة قبل كده') }],
});

export const propertyDispositions = service({
  id: 'property-dispositions-certificate',
  readOn: ADDED,
  category: 'property',
  slug: 'استخراج-شهادة-تصرفات-عقارية',
  title: L('Certificate of dealings on a property', 'استخراج شهادة تصرفات عقارية'),
  keywords: { en: ['property dispositions certificate', 'dealings on a property', 'property history certificate'], ar: ['شهادة تصرفات عقارية', 'تصرفات عقارية'] },
  does: L('Lets you get a certificate of the dealings recorded on a property.', 'بتمكنك من استخراج شهادة تصرفات عقارية.'),
  documents: [L('the period', 'الفترة'), L('the address of the land or property', 'عنوان الأرض أو العقار')],
  notEstablished: [L('Which conditions apply (the published terms read as copied from a power-of-attorney service)', 'الشروط المطبقة (الشروط المعلنة شكلها منسوخة من خدمة توكيل)')],
});

export const pensionPoa = service({
  id: 'pension-poa',
  readOn: ADDED,
  category: 'legal',
  slug: 'تحرير-توكيل-بالمعاش-بنفسه',
  title: L('Draft a pension power of attorney', 'تحرير توكيل بالمعاش بنفسه'),
  keywords: { en: ['pension power of attorney', 'someone to collect my pension'], ar: ['توكيل بالمعاش', 'توكيل معاش', 'حد يقبض المعاش'] },
  does: L('Lets the person concerned draft a power of attorney for dealing with the authorities to receive the pension or complete the procedures, within what the power allows.', 'بتمكن صاحب الشأن من تحرير توكيل للتعامل مع الجهات المعنية للحصول على المعاش أو استكمال الإجراءات في حدود الوكالة.'),
  conditions: [
    L('Both parties’ national ID cards must be valid.', 'لازم بطاقة الطرفين تكون سارية.'),
    L('Enter the second party’s national ID number.', 'لازم تدخل الرقم القومي للطرف التاني.'),
    L('You must be one of the first parties to the document.', 'لازم تكون أحد الأطراف الأولى للمحرر.'),
    L('If the power is given to more than one person, choose whether they act together or separately.', 'لو التوكيل لأكتر من طرف حدد مجتمعين أو منفردين.'),
    L('Keep the request number, and go to the notary office or branch on the day and time you chose.', 'احتفظ برقم الطلب وروح مكتب أو فرع التوثيق في اليوم والميعاد اللي اخترته.'),
  ],
  questions: [{ id: 'ids-valid', label: L('Both parties have valid national ID cards', 'الطرفين معاهم بطاقة سارية') }],
});

export const pensionsView = service({
  id: 'pensions-view',
  readOn: ADDED,
  category: 'benefits',
  slug: 'استعراض-المعاشات-المستحقة-للمستفيد',
  title: L('See the pensions due to you', 'استعراض المعاشات المستحقة للمستفيد'),
  keywords: { en: ['my pension', 'pensions due', 'check pension'], ar: ['المعاشات المستحقة', 'استعلام عن معاشي', 'المعاش المستحق'] },
  does: L('Lets you view the pensions due to the beneficiary.', 'بتمكنك من استعراض المعاشات المستحقة للمستفيد.'),
  hasTerms: false,
});

export const schoolFeesPay = service({
  id: 'school-fees-pay',
  readOn: ADDED,
  category: 'education',
  slug: 'سداد-الرسوم-أونلاين',
  title: L('Pay school fees online', 'سداد المدفوعات التعليمية أونلاين'),
  keywords: { en: ['school fees', 'pay education charges'], ar: ['مصاريف المدرسة', 'سداد المصروفات المدرسية', 'المدفوعات التعليمية'] },
  does: L('Lets you pay education charges online for the current school year, for general and technical education students.', 'بتمكنك من سداد المدفوعات التعليمية أونلاين للعام الدراسي الحالي لطلاب التعليم العام والفني.'),
  conditions: [L('Enter the correct national ID number.', 'ادخل الرقم القومي الصحيح.')],
});

export const examSeatNumber = service({
  id: 'exam-seat-number',
  readOn: ADDED,
  category: 'education',
  slug: 'استعلام-عن-ارقام-الجلوس',
  title: L('Look up an exam seat number', 'استعلام عن أرقام الجلوس'),
  keywords: { en: ['seat number', 'exam seat number'], ar: ['رقم الجلوس', 'ارقام الجلوس', 'استعلام عن رقم الجلوس'] },
  does: L('Lets you look up seat numbers from where you are.', 'بتمكنك من الاستعلام عن أرقام الجلوس من مكانك.'),
  hasTerms: false,
});

/** Every procedure built from the Digital Egypt portal pages. */
export const digitalEgyptProcedures: Procedure[] = [
  rationUpdateData, rationSeparateSelf, rationAddFamily, rationTransfer, rationInquiry,
  nationalIdLost, nationalIdDamaged, birthCertificateCopy, birthCertificateFirst, deathCertificate, marriageCertificateCopy, divorceCertificateCopy, criminalRecord,
  drivingLicenceLost, drivingLicenceDamaged, vehicleLicenceRenew, vehicleLicenceLost, vehicleLicenceDamaged, vehicleFinesCheck, drivingFinesCheck, drivingFinesPay, vehicleFinesPay,
  insuranceNumberLookup, travelDeclarationWife, travelDeclarationSon, notaryAppointment,
  vehicleSaleContract, vehicleSalePoa, vehicleDataVerify, healthInsuranceFamily, registeredContractCopy, propertyDispositions, pensionPoa, pensionsView, schoolFeesPay, examSeatNumber,
];
