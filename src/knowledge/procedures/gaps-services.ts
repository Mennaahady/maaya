import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Foreigners opening a company, attestation at the Foreign Ministry and the disability card, read on 13 December
 * 2026. The founder approved mfa.gov.eg, moss.gov.eg and mohp.gov.eg that day. The company guide rests on the State
 * Information Service and a news report; no official list of documents for foreigners was readable.
 *
 * Looked for and not found: company formation fees, which activities limit foreign ownership, whether the 2025
 * levy is inside the attestation amounts, and the fee for the disability medical exam.
 */
const READ = { checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const source = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const sis = L('State Information Service', 'الهيئة العامة للاستعلامات');
const youm7 = L('Youm7, a news site', 'اليوم السابع، موقع إخباري');
const mfa = L('Ministry of Foreign Affairs', 'وزارة الخارجية');
const moss = L('Ministry of Social Solidarity', 'وزارة التضامن الاجتماعي');
const mohp = L('Ministry of Health and Population', 'وزارة الصحة والسكان');

// ——— A foreigner opening a company ———

const incorporation = source('sis-online-incorporation', sis, L('Registering a new company online with the investment authority', 'التسجيل الإلكتروني للشركات الجديدة في هيئة الاستثمار'),
  'https://sis.gov.eg/en/media-center/news/egypt-launches-electronic-registration-of-new-companies-starting-with-damietta-for-green-ammonia/',
  L('The online steps to form a company and what the authority issues. It is from 2023.', 'خطوات تأسيس الشركة أونلاين واللي الهيئة بتطلعه. من سنة 2023.'), '2023-08-09');
const documents = source('youm7-company-documents', youm7, L('Documents to form a company with the investment authority', 'المستندات المطلوبة لتأسيس شركة في هيئة الاستثمار'),
  'https://www.youm7.com/story/2023/8/22/%D8%A7%D8%B9%D8%B1%D9%81-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B7%D9%84%D9%88%D8%A8%D8%A9-%D9%84%D8%AA%D8%A3%D8%B3%D9%8A%D8%B3-%D8%B4%D8%B1%D9%83%D8%A9-%D8%B9%D8%A8%D8%B1-%D9%85%D9%86%D8%B5%D8%A9-%D8%A7%D9%84%D9%87%D9%8A%D8%A6%D8%A9-%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D8%A9-%D9%84%D9%84%D8%A7%D8%B3%D8%AA%D8%AB%D9%85%D8%A7%D8%B1/6279195',
  L('The documents for a one-person company, including what a foreigner brings. It is from 2023.', 'مستندات شركة الشخص الواحد، ومنها اللي بيقدمه الأجنبي. من سنة 2023.'), '2023-08-22');
const investorResidence = source('sis-investor-residence', sis, L('One-year residence for foreign investors', 'إقامة سنة للمستثمرين الأجانب'),
  'https://sis.gov.eg/en/media-center/news/interior-ministry-grants-foreign-investors-one-year-residence/',
  L('Residence for a foreign investor while setting up a business.', 'إقامة المستثمر الأجنبي أثناء تأسيس المشروع.'), '2023-05-20');

export const companyForeigner = procedure({
  id: 'company-foreigner',
  category: 'work',
  title: L('Open a company in Egypt as a foreigner', 'تأسيس شركة في مصر للأجانب'),
  keywords: {
    en: ['open a business', 'start a business', 'open a company', 'set up a company', 'company formation', 'business as a foreigner', 'foreign investor'],
    ar: ['تأسيس شركة', 'افتح شركة', 'أأسس شركة', 'افتح مشروع', 'مستثمر أجنبي'],
  },
  audiences: ['expat', 'tourist'],
  sources: [incorporation, documents, investorResidence],
  steps: [
    ...steps(investorResidence, [
      ['residence', 'A foreign investor setting up a business can get residence for one year, not for tourism, renewable for six months or a year through the investment authority (GAFI).', 'المستثمر الأجنبي اللي بيأسس مشروع يقدر ياخد إقامة سنة لغير السياحة، تتجدد ست شهور أو سنة عن طريق الهيئة العامة للاستثمار.'],
    ]),
    ...steps(documents, [
      ['name', 'Get a certificate that your company name is not confused with another, stamped by the commercial register.', 'طلع شهادة عدم التباس الاسم معتمدة من السجل التجاري.'],
      ['capital', 'Deposit the full capital and get a bank certificate for it. For a one-person company it is at least EGP 1,000.', 'ودع رأس المال كله وهات شهادة من البنك. شركة الشخص الواحد رأس مالها ألف جنيه على الأقل.'],
      ['papers', 'Bring your passport, the investor information forms for a foreign owner or manager, and a power of attorney to form the company. A foreign agent brings a passport and a valid residence.', 'هات جواز سفرك، ونماذج التعريف بالمستثمر لصاحب الشركة أو المدير الأجنبي، وتوكيل بالتأسيس. والوكيل الأجنبي يقدم جوازه وإقامة سارية.'],
      ['lawyer', 'A lawyer certifies the contract, and the company names a legal adviser.', 'محامي بيصدق على العقد، والشركة بتحدد مستشار قانوني.'],
      ['approval', 'If any of the company’s activities needs a prior approval, get it first.', 'لو أي غرض من أغراض الشركة محتاج موافقة مسبقة، خدها الأول.'],
    ]),
    ...steps(incorporation, [
      ['signature', 'To do it online, first get an electronic signature from Egypt Trust or Misr for Central Clearing.', 'عشان تعملها أونلاين، طلع الأول توقيع إلكتروني من إيجيبت ترست أو مصر للمقاصة.'],
      ['online', 'Create an account on the investment authority’s system, choose the company type, enter the name, shareholders, activity, address and board, upload the documents and pay online. Then sign the founding contract electronically.', 'اعمل حساب على منظومة الهيئة، واختار شكل الشركة، ودخل الاسم والمساهمين والنشاط والعنوان ومجلس الإدارة، وارفع المستندات وادفع أونلاين. وبعدين امضي عقد التأسيس إلكترونيًا.'],
      ['result', 'The authority completes the rest with other bodies and issues the tax number, social insurance number and company documents, by courier or at an investor service centre.', 'الهيئة بتكمل الباقي مع الجهات التانية وتطلع الرقم الضريبي والتأميني ومستندات الشركة، بالبريد أو من مركز خدمات المستثمرين.'],
    ]),
  ],
  notEstablished: [L('The fees', 'الرسوم'), L('What a foreign investor must show to get investor residence, and whether setting up the company is enough', 'المستثمر الأجنبي محتاج يثبت إيه عشان ياخد إقامة المستثمر، وهل تأسيس الشركة لوحده كفاية'), L('Whether your activity allows full foreign ownership', 'نشاطك بيسمح بملكية أجنبية كاملة ولا لأ'), L('The minimum capital for other company types', 'الحد الأدنى لرأس المال لأنواع الشركات التانية')],
});

// ——— Attestation at the Foreign Ministry ———

const attestation = source('mfa-attestation', mfa, L('Dealing with the attestation offices', 'اجراءات التعامل مع مكاتب التصديقات'),
  'https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure',
  L('Which approvals each document needs before the ministry attests it, and the two amounts.', 'كل مستند محتاج اعتماد من مين قبل تصديق الخارجية، وقيمة التصديق.'));
// Read on 2026-12-26: the Ministry's own announcement, which names the same six offices a news report named in June.
const officeHours: Source = {
  ...source('mfa-attestation-hours', mfa, L('Longer hours at six attestation offices', 'مد العمل في بعض مكاتب التصديقات'),
    'https://www.mfa.gov.eg/ar/Ministers/Details/MinistryNews/5659',
    L('That from 14 June 2026 six offices work Sunday to Thursday 9 a.m. to 7 p.m. and Saturday 10 a.m. to 1 p.m., which six they are, and that the other offices keep the official hours, Sunday to Thursday. It gives no hours for the other offices and does not say when the longer hours end.', 'إن من 14 يونيو 2026 ستة مكاتب بتشتغل من الأحد للخميس من 9 الصبح لـ 7 المسا ويوم السبت من 10 الصبح لـ 1 الضهر، وأسماؤهم، وإن باقي المكاتب على المواعيد الرسمية من الأحد للخميس. مش بيحدد مواعيد باقي المكاتب ولا إمتى بتنتهي المواعيد الأطول.')),
  id: 'mfa-attestation-hours-2026-12-26',
  checkedAt: '2026-12-26',
  reviewBy: '2027-01-25',
};

export const mfaAttestation = procedure({
  id: 'mfa-attestation',
  category: 'legal',
  title: L('Get a document attested by the Foreign Ministry', 'تصديق مستند من وزارة الخارجية'),
  keywords: {
    en: ['yetsada2 men el 5aregeya', '5aregeya', 'khargeya', 'attest a document', 'attestation', 'apostille', 'tasdeeq', 'foreign ministry stamp', 'authenticate a certificate'],
    ar: ['تصديق الخارجية', 'تصديقات الخارجية', 'مكتب التصديقات', 'أصدق الشهادة', 'تصديق الشهادة'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [attestation, officeHours],
  steps: [
    ...steps(attestation, [
      ['civil', 'First get the approval your document needs. Birth, death, marriage, divorce, family and individual records: Civil Status (Abbasiya, Giza by Cairo Mall, City Stars, the Tagamoa registry, or your governorate’s accredited registry).', 'الأول خد الاعتماد اللي مستندك محتاجه. شهادات الميلاد والوفاة والجواز والطلاق والقيد العائلي والفردي: الأحوال المدنية (العباسية، الجيزة جنب كايرو مول، سيتي ستارز، سجل التجمع، أو السجل المعتمد في محافظتك).'],
      ['notary', 'Powers of attorney, declarations, rent and sale contracts, and experience letters from private employers: the branch real estate registry office, then the Secretary General of Real Estate Publicity.', 'التوكيلات والإقرارات وعقود الإيجار والبيع وشهادات الخبرة من جهات غير حكومية: مكتب الشهر العقاري الفرعي، وبعدين أمين عام الشهر العقاري.'],
      ['justice', 'Court rulings, death and inheritance declarations, prosecution papers and court translations: the Ministry of Justice.', 'الأحكام وإشهارات الوفاة والوراثة ومستندات النيابة وترجمة المحاكم: وزارة العدل.'],
      ['degrees', 'Government university degrees: your faculty, then the university’s secretary general. Private universities and higher institutes: the Ministry of Higher Education.', 'شهادات الجامعات الحكومية: الكلية وبعدين أمين عام الجامعة. الجامعات الخاصة والمعاهد العليا: وزارة التعليم العالي.'],
      ['record', 'The electronic criminal record certificate needs no approval first.', 'صحيفة الحالة الجنائية الإلكترونية مش محتاجة اعتماد قبلها.'],
      ['abroad', 'A document issued abroad: the Egyptian embassy or consulate there, or that country’s embassy in Egypt, comes first.', 'المستند اللي طالع بره مصر: الأول السفارة أو القنصلية المصرية هناك، أو سفارة الدولة دي في مصر.'],
      ['translation', 'For a translation, attest the original first, then the translation at the same place. The fee is charged on both.', 'للترجمة، صدق على الأصل الأول وبعدين الترجمة من نفس الجهة. الرسم على الاتنين.'],
      ['office', 'Then take it to a Foreign Ministry attestation office.', 'بعدين روح لمكتب تصديقات وزارة الخارجية.'],
    ]),
    ...steps(officeHours, [
      ['late', 'Since 14 June 2026 the Ministry has kept six offices open longer: Ahmed Orabi Street in Mohandessin, Merryland in Heliopolis, 6th of October, Smouha, San Stefano and Minya. They open Sunday to Thursday 9 a.m. to 7 p.m., and Saturday 10 a.m. to 1 p.m. The other offices keep the official hours, Sunday to Thursday.', 'من 14 يونيو 2026 الوزارة مدّت ساعات العمل في ستة مكاتب: أحمد عرابي بالمهندسين، والمريلاند بمصر الجديدة، و6 أكتوبر، وسموحة، وسان استيفانو، والمنيا. بتشتغل من الأحد للخميس من 9 الصبح لـ 7 المسا، ويوم السبت من 10 الصبح لـ 1 الضهر. باقي المكاتب على المواعيد الرسمية من الأحد للخميس.'],
    ]),
  ],
  fees: [
    { id: 'ordinary', label: L('Ordinary attestation', 'التصديق العادي'), amountEgp: 115, sourceId: attestation.id },
    { id: 'commercial', label: L('Commercial attestation', 'التصديق التجاري'), amountEgp: 410, sourceId: attestation.id },
  ],
  notEstablished: [L('Whether a 2025 charge of up to EGP 50 is added to these amounts', 'لو فيه رسم 2025 لحد 50 جنيه بيتضاف على المبالغ دي'), L('Which hours apply at an office if the Ministry’s offices page and its June 2026 announcement differ', 'المواعيد الصح لأي مكتب لو صفحة المكاتب على موقع الوزارة وإعلان يونيو 2026 مختلفين')],
});

// ——— Disability card ———

const card = source('moss-disability-card', moss, L('The disability proof and integrated services card', 'بطاقة إثبات الإعاقة والخدمات المتكاملة'),
  'https://www.moss.gov.eg/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%A7%D9%84%D8%A3%D8%B4%D8%AE%D8%A7%D8%B5-%D8%B0%D9%88%D9%8A-%D8%A7%D9%84%D8%A7%D8%B9%D8%A7%D9%82%D8%A9/%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%A5%D8%AB%D8%A8%D8%A7%D8%AA-%D8%A7%D9%84%D8%A5%D8%B9%D8%A7%D9%82%D8%A9-%D9%88%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%AA%D9%83%D8%A7%D9%85%D9%84%D8%A9-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D8%A9-%D9%84%D9%84%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D9%88%D8%A7%D9%84%D8%AA%D9%88%D8%AC%D9%8A%D9%87/',
  L('Who can get the card, where to apply, the steps, documents and fee.', 'مين يقدر ياخد البطاقة، والتقديم فين، والخطوات والمستندات والرسوم.'));
const exam = source('mohp-disability-exam', mohp, L('The national disability register: medical exam', 'السجل القومى للإعاقة: منظومة الكشف الطبى'),
  'https://pod.mohp.gov.eg/Invst.aspx',
  L('The tests to bring to the medical exam and how recent they must be.', 'الفحوصات المطلوبة في الكشف الطبي ولازم تكون من قد إيه.'));

export const disabilityCard = procedure({
  id: 'disability-card',
  category: 'benefits',
  title: L('Get the disability card (integrated services card)', 'استخراج بطاقة الخدمات المتكاملة لذوي الإعاقة'),
  keywords: {
    en: ['disability card', 'integrated services card', 'disability id', 'disabled card'],
    ar: ['بطاقة الإعاقة', 'بطاقة الخدمات المتكاملة', 'كارت الإعاقة', 'ذوي الهمم', 'ذوي الإعاقة'],
  },
  audiences: ['egyptian'],
  sources: [card, exam],
  steps: [
    ...steps(card, [
      ['who', 'It is for people with any kind of disability, chronic illness included, who qualify after a medical and a functional assessment.', 'البطاقة لأي نوع إعاقة، ومنها الأمراض المزمنة، لمن يستحق طبيًا ووظيفيًا بعد الكشف والتقييم.'],
      ['book', 'Book the medical exam on the Health Ministry’s disability register website.', 'احجز ميعاد الكشف الطبي على موقع السجل القومي للإعاقة بوزارة الصحة.'],
    ]),
    ...steps(exam, [
      ['tests', 'Bring your tests, scans and reports, done within six months before the exam by an accredited government body.', 'هات التحاليل والأشعة والأبحاث، تكون خلال 6 شهور قبل الكشف ومن جهة حكومية معتمدة.'],
    ]),
    ...steps(card, [
      ['result', 'Check the result on the same website. If it says you were passed to Social Solidarity, book the functional assessment on the ministry’s integrated services website or go to the rehabilitation office for your address.', 'استعلم عن النتيجة من نفس الموقع. ولو ظهر "تم التحويل للتضامن"، احجز التقييم الوظيفي على موقع الخدمات المتكاملة أو روح لمكتب التأهيل التابع لسكنك.'],
      ['papers', 'Bring four 4×6 photos with a white background, a copy of your ID (a birth certificate for a child) with the original, and the receipt for the fee.', 'هات 4 صور 4×6 بخلفية بيضا، وصورة البطاقة (أو شهادة الميلاد للطفل) مع الأصل، وإيصال الرسوم.'],
      ['pay', 'Pay the fee at any Nasser Social Bank branch to account 2/20912, or through Fawry code 8888.', 'ادفع الرسوم في أي فرع لبنك ناصر الاجتماعي على حساب 2/20912، أو من فوري على كود 8888.'],
      ['collect', 'You get a text message when the card is issued. Collect it from the social affairs office where you live.', 'هتوصلك رسالة لما البطاقة تطلع، وتستلمها من الإدارة الاجتماعية التابعة لسكنك.'],
    ]),
  ],
  fees: [{ id: 'admin', label: L('Administrative fee', 'رسوم إدارية'), amountEgp: 50, sourceId: card.id }],
  notEstablished: [L('The cost of the medical exam', 'تكلفة الكشف الطبي'), L('Whether people who are not Egyptian can apply', 'غير المصريين يقدروا يقدموا ولا لأ')],
});

export const gapsServiceProcedures: Procedure[] = [companyForeigner, mfaAttestation, disabilityCard];
