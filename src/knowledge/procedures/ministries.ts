import type { Audience } from '@/features/audience/audience';
import type { CategoryId } from './categories';
import type { Fee, Localized, Procedure, Source, Step } from './types';

/**
 * Pages of the Ministry of Interior (passports, residence and traffic) and of the university admission office
 * (tansik.digital.gov.eg), read in a browser on 2026-12-03. None of them shows a publication date. A fee appears
 * only where a page states the amount. The English is a translation of the Arabic page.
 */
const READ = { publishedDate: null, checkedAt: '2026-12-03', reviewBy: '2027-01-02', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

export const L = (en: string, ar: string): Localized => ({ en, ar });

const interior = L('Ministry of Interior, passports, emigration and nationality', 'وزارة الداخلية، الجوازات والهجرة والجنسية');
const traffic = L('Ministry of Interior, Egypt traffic portal', 'وزارة الداخلية، بوابة مرور مصر');
const admission = L('Ministry of Higher Education, university admission office', 'وزارة التعليم العالي، مكتب تنسيق القبول بالجامعات');

export const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, ...READ });

export const steps = (source: Source, list: [string, string, string][]): Step[] =>
  list.map(([id, en, ar]) => ({ id, text: L(en, ar), sourceId: source.id }));

type Entry = {
  id: string;
  category: CategoryId;
  title: Localized;
  keywords: { en: string[]; ar: string[] };
  audiences: Audience[];
  sources: Source[];
  steps: Step[];
  fees?: Fee[];
  notEstablished: Localized[];
};
export const procedure = (entry: Entry): Procedure => ({ questions: [], fees: [], ...entry });

/**
 * The administration's own site, read in a browser on 2026-12-11. It shows the headquarters, hours and phone. The
 * phone is written there as 00227956301; it is given here as dialled inside Egypt.
 */
const passportsHeadquarters: Source = { ...page('moi-passports-headquarters', interior,
  L('General Administration of Passports, Immigration and Nationality: its office and hours', 'الإدارة العامة للجوازات والهجرة والجنسية: فروع الإدارة ومواعيد العمل'),
  'https://enationality.moi.gov.eg/home/branches',
  L('Where the administration’s headquarters is, its working hours and its phone number. It does not establish the documents for any service.', 'مكان المقر الرئيسي للإدارة ومواعيد العمل ورقم التليفون. المعلومات دي مش بتحدد مستندات أي خدمة.')),
  id: 'moi-passports-headquarters-2026-12-11', checkedAt: '2026-12-11', reviewBy: '2027-01-10' };

/** No official page lists the residence documents (searched 11 December 2026), so the residence guides send people to ask. */
export const residenceContact = {
  source: passportsHeadquarters,
  steps: steps(passportsHeadquarters, [
    ['headquarters', 'The General Administration of Passports, Immigration and Nationality has its headquarters in Abbasiya, Cairo. It works Saturday to Thursday, 8 am to 2:30 pm, and is closed on Fridays and official holidays. Phone: 0227956301.', 'المقر الرئيسي للإدارة العامة للجوازات والهجرة والجنسية في العباسية بالقاهرة. مواعيد العمل من السبت للخميس من 8 الصبح لـ 2:30 الضهر، والإجازة الجمعة والعطلات الرسمية. التليفون: 0227956301.'],
  ]),
  ask: L('Call or visit the General Administration of Passports, Immigration and Nationality before you go and ask for the current list.', 'اتصل أو روح الإدارة العامة للجوازات والهجرة والجنسية قبل ما تقدّم واسأل على القايمة الحالية.'),
};

// ——— Passports ———

const passportPapers = page('moi-passport-papers', interior,
  L('Ministry of Interior: documents for a passport', 'وزارة الداخلية: المستندات اللازمة لجواز السفر'),
  'https://moi.gov.eg/Passports/home/PassportRequiredPapers',
  L('The documents and instructions for getting an Egyptian passport. It does not establish how long it takes.', 'المستندات والتعليمات لاستخراج جواز سفر مصري. المعلومات دي مش بتحدد المدة.'));
const passportFees = page('moi-passport-fees', interior,
  L('Ministry of Interior: issuing a passport', 'وزارة الداخلية: استخراج جواز سفر'),
  'https://moi.gov.eg/passports/home/getpassport/1',
  L('Where to apply and the fees. The amounts are published without a date, so confirm them at the passports office.', 'مكان التقديم والرسوم. المبالغ منشورة من غير تاريخ، فاتأكد منها في مكتب الجوازات.'));

// The “lost passport” section of the same address as the fees, read on 2026-12-07.
const passportLoss: Source = { ...page('moi-passport-loss', interior,
  L('Ministry of Interior: a lost passport', 'وزارة الداخلية: فقد جواز السفر'),
  'https://moi.gov.eg/passports/home/getpassport/1',
  L('What to do when an Egyptian passport is lost, inside Egypt or abroad. It does not establish how long a replacement takes.', 'تعمل إيه لو جواز السفر المصري ضاع، جوه مصر أو بره. المعلومات دي مش بتحدد مدة استخراج البدل.')),
  id: 'moi-passport-loss-2026-12-07', checkedAt: '2026-12-07' };

const passportWhere: [string, string, string][] = [
  ['where', 'Inside Egypt, apply at the passports administration or its branch for your area. Abroad, apply at an Egyptian consulate.', 'جوه مصر قدّم في الإدارة العامة للجوازات أو فرعها حسب محل إقامتك. وبره مصر في القنصلية المصرية.'],
  ['form', 'Form 29 (machine-readable passport) is free from the administration or a branch. Fill in its first page yourself.', 'نموذج 29 جوازات مميكن بيتصرف مجانًا من الإدارة أو فروعها، وتملا الصفحة الأولى بنفسك.'],
];
const passportOptional = (source: Source): Fee[] => [
  { id: 'premium', label: L('Optional: same-day passport service', 'اختياري: خدمة جواز السفر المميز (نفس اليوم)'), amountEgp: 500, sourceId: source.id },
  { id: 'urgent', label: L('Optional: next-working-day passport service', 'اختياري: خدمة جواز السفر العاجل (يوم العمل التالي)'), amountEgp: 100, sourceId: source.id },
];

export const passportNew = procedure({
  id: 'passport-new',
  category: 'travel',
  title: L('Get an Egyptian passport', 'استخراج جواز سفر مصري'),
  keywords: { en: ['passport', 'new passport', 'get a passport', 'renew passport', 'passport renewal'], ar: ['جواز سفر', 'جواز السفر', 'استخراج جواز', 'تجديد جواز', 'باسبور', 'أول جواز سفر', 'جواز سفر لأول مرة'] },
  audiences: ['egyptian'],
  sources: [passportPapers, passportFees],
  steps: [
    ...steps(passportPapers, [
      ['id-card', 'Have your national ID card if you are 15 or over, valid and with up-to-date data. Under 15, the computerised birth certificate.', 'بطاقة الرقم القومي لمن أتم 15 سنة، سارية وبياناتها محدّثة. وأقل من 15: شهادة الميلاد المميكنة.'],
      ['student', 'Students: a certificate of enrolment for the current school year.', 'الطلبة: شهادة قيد دراسي للعام الحالي.'],
      ['military', 'Males born from 18 March 1941: the military service document, except those not yet 19.', 'الذكور من مواليد 18/3/1941: مستند التجنيد، ما عدا من لم يبلغ 19 سنة.'],
      ['photos', 'Three recent colour photos, 4×6, white background.', '3 صور ملونة حديثة مقاس 4×6 بخلفية بيضاء.'],
      ['originals', 'Bring the originals and a copy of each, for the official to match.', 'قدّم أصول المستندات وصورة منها للمطابقة.'],
    ]),
    ...steps(passportFees, [
      ...passportWhere,
      ['validity', 'The passport is for its holder only (no spouse or children on it), is valid for seven years, and its data cannot be changed or added to.', 'الجواز شخصي (ماينفعش تضيف الزوجة أو الأولاد)، ساري 7 سنين، وماينفعش تعديل أو إضافة بيانات عليه.'],
    ]),
  ],
  fees: [{ id: 'issue', label: L('Machine-readable passport', 'جواز السفر المميكن'), amountEgp: 705, sourceId: passportFees.id }, ...passportOptional(passportFees)],
  notEstablished: [L('How long the ordinary service takes', 'مدة الخدمة العادية'), L('The date the fees were set', 'تاريخ تحديد الرسوم')],
});

export const passportReplacement = procedure({
  id: 'passport-replacement',
  category: 'travel',
  title: L('Replace a lost or damaged passport', 'جواز سفر بدل فاقد أو تالف'),
  keywords: { en: ['lost passport', 'damaged passport', 'replace passport'], ar: ['بدل فاقد جواز', 'جواز ضايع', 'باسبور ضايع', 'بدل تالف جواز'] },
  audiences: ['egyptian'],
  sources: [passportLoss, passportFees],
  steps: [
    ...steps(passportLoss, [
      ['loss-inside', 'Lost inside Egypt: go to your passports section right away, report the loss and fill in its form, so nobody else can use the passport. Then take a replacement if you want one.', 'لو ضاع جوه مصر: روح فورًا قسم الجوازات المختص وبلّغ بالفقد واملا النموذج، عشان محدش تاني يستعمله. وبعدها قدّم على بدل فاقد لو حابب.'],
      ['loss-no-report', 'You are not asked for a police station report of the loss.', 'مش مطلوب منك محضر فقد من قسم الشرطة.'],
      ['loss-abroad', 'Lost abroad: apply for the replacement at the consulates section of the passports administration, with a copy of your ID, of your arrival card and of the lost passport.', 'لو ضاع بره مصر: قدّم على البدل في قسم القنصليات بالإدارة العامة للجوازات، ومعاك صورة البطاقة وصورة كارت الوصول وصورة الجواز المفقود.'],
    ]),
    ...steps(passportFees, [
      ...passportWhere,
      ['fee', 'A replacement for a lost or damaged passport has its own fee, shown below.', 'جواز بدل الفاقد أو التالف له رسم خاص موضح تحت.'],
    ]),
  ],
  fees: [{ id: 'replacement', label: L('Replacement for a lost or damaged passport', 'جواز بدل فاقد أو تالف'), amountEgp: 1155, sourceId: passportFees.id }],
  notEstablished: [L('How long it takes', 'المدة')],
});

const minors = page('moi-minor-travel', interior,
  L('Ministry of Interior: travel permits', 'وزارة الداخلية: تصاريح السفر للخارج'),
  'https://moi.gov.eg/passports/foreigners/index/1',
  L('When a minor, or an Egyptian going to certain countries, needs a travel permit. It does not establish the fee, the documents or the time.', 'إمتى القاصر أو المصري المسافر لدول معينة محتاج تصريح سفر. المعلومات دي مش بتحدد الرسوم ولا المستندات ولا المدة.'));

export const minorTravelPermit = procedure({
  id: 'minor-travel-permit',
  category: 'travel',
  title: L('Travel permits for minors and for some destinations', 'تصاريح سفر القصر وبعض الدول'),
  keywords: { en: ['minor travel permit', 'child travelling alone', 'minor travelling alone', 'travel permit for turkey'], ar: ['تصريح سفر', 'سفر القصر', 'سفر قاصر', 'يسافر لوحده', 'تسافر لوحدها', 'تصريح سفر تركيا'] },
  audiences: ['egyptian'],
  sources: [minors],
  steps: steps(minors, [
    ['minor', 'A person under 18 may not travel abroad without their guardian. To travel alone they need a permit from the liaison administration at the passports administration, after the reasons are checked.', 'القاصر (أقل من 18) ماينفعش يسافر من غير ولي أمره. ولو هيسافر لوحده محتاج تصريح من إدارة الاتصال بديوان الإدارة العامة للجوازات بعد فحص المبررات.'],
    ['exempt', 'No permit is needed for a minor leaving with their father, mother, a grandparent or an adult sibling, if the relationship is proved.', 'مش محتاج تصريح لو القاصر مسافر مع الأب أو الأم أو الجد أو الجدة أو أشقاء بالغين مع إثبات القرابة.'],
    ['countries', 'Egyptians need a travel permit for Turkey (ages 12 to 40), Somalia and Sudan (18 to 45) and Georgia (15 to 45).', 'المصريين محتاجين تصريح سفر لتركيا (من 12 لـ40 سنة) والصومال والسودان (من 18 لـ45) وجورجيا (من 15 لـ45).'],
    ['screened', 'Travel to Jordan, Lebanon, South Korea, Malaysia and Indonesia is checked through the liaison officer. For Libya, the Ministry of Foreign Affairs receives the request first.', 'السفر للأردن ولبنان وكوريا الجنوبية وماليزيا وإندونيسيا بيتفحص من ضابط الاتصال. وليبيا: وزارة الخارجية هي اللي بتستقبل الطلب الأول.'],
  ]),
  notEstablished: [L('The fee, the documents and how long it takes', 'الرسوم والمستندات والمدة'), L('Whether the list of countries has changed since it was published', 'لو قايمة الدول اتغيرت من وقت نشرها')],
});

// ——— Traffic ———

const transfer = page('moi-traffic-transfer', traffic,
  L('Traffic portal: transferring a vehicle’s registration or ownership', 'بوابة المرور: نقل قيد أو ملكية مركبة'),
  'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=2',
  L('The documents and steps for transferring a vehicle. The portal’s footer is dated 2019, so check at the traffic unit. It does not establish the fee amounts or the time.', 'مستندات وخطوات نقل ملكية مركبة. تذييل البوابة مؤرخ 2019، فاتأكد في وحدة المرور. مش بتحدد قيمة الرسوم ولا المدة.'));
const firstLicence = page('moi-traffic-first-licence', traffic,
  L('Traffic portal: licensing a vehicle for the first time', 'بوابة المرور: استخراج رخصة تسيير مركبة لأول مرة'),
  'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=3',
  L('The documents and steps for a vehicle’s first licence. The portal’s footer is dated 2019, so check at the traffic unit. It does not establish the fee amounts or the time.', 'مستندات وخطوات ترخيص مركبة لأول مرة. تذييل البوابة مؤرخ 2019، فاتأكد في وحدة المرور. مش بتحدد قيمة الرسوم ولا المدة.'));
const trafficUnknown = [L('The fee and tax amounts', 'قيمة الرسوم والضرائب'), L('How long it takes', 'المدة'), L('Whether anything changed since 2019', 'لو في حاجة اتغيرت من 2019')];

export const vehicleOwnershipTransfer = procedure({
  id: 'vehicle-ownership-transfer',
  category: 'driving',
  title: L('Transfer a vehicle to a new owner', 'نقل قيد أو ملكية مركبة'),
  keywords: { en: ['transfer car ownership', 'vehicle ownership transfer', 'change car owner'], ar: ['نقل ملكية مركبة', 'نقل ملكية العربية', 'نقل ملكية سيارة'] },
  audiences: ['egyptian'],
  sources: [transfer],
  steps: steps(transfer, [
    ['owner-id', 'Show the new owner’s identity, capacity and address (national ID card).', 'قدّم ما يثبت شخصية المالك الجديد وصفته ومحل إقامته (بطاقة الرقم القومي).'],
    ['deed', 'Show the legal document that transfers the ownership.', 'قدّم السند القانوني الناقل للملكية.'],
    ['fines', 'Show the traffic fines clearance certificate.', 'قدّم شهادة براءة الذمة (شهادة المخالفات).'],
    ['insurance', 'Show the compulsory accident insurance with the updated details.', 'قدّم وثيقة التأمين الإجباري عن حوادث المركبة بالبيانات المعدلة.'],
    ['inspection', 'The vehicle is technically inspected to check it matches the details on the licence.', 'المركبة بتتفحص فنيًا للتأكد من مطابقتها للبيانات المثبتة بالرخصة.'],
    ['taxes', 'If the vehicle’s taxes and fees are still running, only the form fees are paid, at the office the vehicle moves to.', 'لو الضرائب والرسوم سارية بتسدد رسوم النماذج بس، في الجهة المنقول إليها المركبة.'],
  ]),
  notEstablished: trafficUnknown,
});

export const vehicleFirstLicence = procedure({
  id: 'vehicle-first-licence',
  category: 'driving',
  title: L('License a vehicle for the first time', 'استخراج رخصة تسيير مركبة لأول مرة'),
  keywords: { en: ['license a new car', 'first vehicle licence', 'register a new car'], ar: ['ترخيص عربية جديدة', 'رخصة تسيير لأول مرة', 'ترخيص مركبة لأول مرة'] },
  audiences: ['egyptian', 'expat'],
  sources: [firstLicence],
  steps: steps(firstLicence, [
    ['where', 'License at the traffic department for the owner’s home address.', 'الترخيص في قسم المرور التابع له محل إقامة المالك.'],
    ['identity', 'Show identity with the national ID card. Foreigners show the residence card from the passports, emigration and nationality administration.', 'إثبات الشخصية ببطاقة الرقم القومي، وللأجانب بطاقة الإقامة الصادرة من الجوازات والهجرة والجنسية.'],
    ['address', 'Show the owner’s address. A company shows its commercial register.', 'قدّم ما يثبت محل إقامة المالك. والأشخاص الاعتبارية السجل التجاري.'],
    ['capacity', 'Show the applicant’s capacity (power of attorney, guardianship or inheritance declaration).', 'بيان صفة طالب الترخيص (توكيل أو قرار وصاية أو إعلام وراثة).'],
    ['ownership', 'Show proof of ownership, for example the customs release for an imported vehicle, the factory invoice, or a sale document with the seller’s signature certified at a notary office.', 'سند ملكية المركبة، زي الإفراج الجمركي للوارد من الخارج، أو فاتورة المصنع، أو محرر شراء مصدق على توقيع البائع في التوثيق.'],
    ['inspection', 'The vehicle is technically inspected against the ownership document and the safety conditions.', 'فحص فني لمطابقة المركبة لسند الملكية وشروط الأمن والمتانة.'],
    ['insurance', 'Have the compulsory accident insurance.', 'وثيقة التأمين الإجباري من حوادث المركبة.'],
    ['emissions', 'Where a governorate applies it, the vehicle also has an exhaust emissions test.', 'وفي المحافظات المطبق فيها: فحص بيئي لعادم المركبة.'],
    ['pay', 'Pay the taxes and fees under the traffic law and receive the licence and plates.', 'ادفع الضرائب والرسوم المقررة واستلم الرخصة واللوحات.'],
    ['age', 'A private car owner may ask for a three-year licence. Taxis, buses, lorries and trailers must be no more than ten years old, counting the year made.', 'مالك الملاكي يجوز يطلب ترخيص 3 سنين. والأجرة والأتوبيس والنقل والمقطورة ماينفعش يكون عدى على صنعها 10 سنين بما فيها سنة الصنع.'],
  ]),
  notEstablished: trafficUnknown,
});

// ——— Residence ———

const residence = page('moi-residence-rules', interior,
  L('Ministry of Interior: residence, general instructions', 'وزارة الداخلية: الإقامة، التعليمات العامة'),
  'https://moi.gov.eg/passports/accommodation/index/1',
  L('The general rule for getting or renewing residence, and where it is done. It does not establish the documents for each type of residence, the amounts or the time.', 'القاعدة العامة لاستخراج أو تجديد الإقامة ومكانها. مش بتحدد مستندات كل نوع إقامة ولا المبالغ ولا المدة.'));

export const residenceApply = procedure({
  id: 'residence-apply',
  category: 'visiting',
  title: L('Apply for or renew residence in Egypt', 'استخراج أو تجديد الإقامة للأجانب'),
  keywords: { en: ['renew residence', 'apply for residence', 'residence renewal', 'renew residence permit', 'residence permit renewal', 'residence permit expires'], ar: ['تجديد إقامة', 'تجديد الإقامة', 'استخراج إقامة'] },
  audiences: ['expat'],
  sources: [residence, residenceContact.source],
  steps: [...steps(residence, [
    ['apply', 'Every foreigner living in Egypt applies to the passports, emigration and nationality administration on its form to get or renew residence, for any purpose.', 'كل أجنبي مقيم يقدم للإدارة العامة للجوازات والهجرة والجنسية على النموذج المعد للحصول على الإقامة لأي غرض أو تجديدها.'],
    ['transfer', 'Attach the receipt showing you changed the value of the residence card fees and any overstay fines from dollars or another free currency into Egyptian pounds, at a bank in Egypt or an approved exchange company, no more than fifteen days old.', 'أرفق إيصال تحويل ما يعادل رسوم بطاقة الإقامة وغرامات التخلف من الدولار أو عملة حرة للجنيه من بنك في مصر أو شركة صرافة معتمدة، بصلاحية لا تزيد عن 15 يوم.'],
    ['where', 'Only certain passport offices handle residence for foreigners.', 'خدمات إقامة الأجانب في أقسام جوازات معينة بس.'],
  ]), ...residenceContact.steps],
  notEstablished: [L(`The documents for each type of residence. ${residenceContact.ask.en}`, `مستندات كل نوع إقامة. ${residenceContact.ask.ar}`), L('Which passport offices these are (the list is not in the app yet)', 'أنهي أقسام الجوازات دي (القايمة لسه مش في التطبيق)'), L('The fee amounts and how long it takes', 'قيمة الرسوم والمدة')],
});

// ——— University admission ———

const preferences = page('tansik-guide', admission,
  L('University admission site: how to register preferences', 'موقع التنسيق: إرشادات تسجيل الرغبات'),
  'https://tansik.digital.gov.eg/application/userguide.aspx',
  L('How to enter university and institute preferences on the admission site. It does not establish the dates of any stage, the minimum scores or the enrolment documents.', 'إزاي تسجل رغبات الكليات والمعاهد على موقع التنسيق. مش بيحدد مواعيد المراحل ولا الحد الأدنى ولا مستندات التقديم.'));

export const universityPreferences = procedure({
  id: 'university-preferences',
  category: 'education',
  title: L('Register your university admission preferences', 'تسجيل رغبات تنسيق الجامعات'),
  keywords: { en: ['tanseeq el gam3a', 'tanseeq', 'university admission', 'tansik', 'university preferences'], ar: ['تنسيق الجامعات', 'التنسيق', 'تسجيل الرغبات'] },
  audiences: ['egyptian'],
  sources: [preferences],
  steps: steps(preferences, [
    ['seat', 'Enter your seat number and the secret number written on the pass form you got from school.', 'ادخل رقم الجلوس والرقم السري المكتوب على استمارة النجاح اللي استلمتها من المدرسة.'],
    ['basics', 'Check your basic details, such as your name, total and subject group. Preferences you saved before are shown and can be edited.', 'اتأكد من بياناتك الأساسية زي الاسم والمجموع والشعبة. ولو سجلت رغبات قبل كده هتظهرلك وتقدر تعدلها.'],
    ['list', 'List the colleges and institutes in the order you prefer, following the admission guide’s rules such as geographic distribution, aptitude tests and language marks.', 'رتّب الكليات والمعاهد حسب تفضيلك مع مراعاة شروط دليل التنسيق زي التوزيع الجغرافي واختبارات القدرات ودرجات اللغات.'],
    ['register', 'Review the list and register it. The site shows the form with a transaction number and a receipt, which you can print or save.', 'راجع القايمة وسجلها. الموقع بيعرض استمارة الرغبات برقم المعاملة وإيصال، تقدر تطبعهم أو تحفظهم.'],
    ['help', 'Questions: call 15999 in Egypt.', 'للاستفسار اتصل بـ15999.'],
  ]),
  notEstablished: [L('The dates of each stage', 'مواعيد كل مرحلة'), L('Minimum scores and enrolment documents', 'الحد الأدنى ومستندات التقديم')],
});

export const ministryProcedures: Procedure[] = [
  passportNew, passportReplacement, minorTravelPermit, vehicleOwnershipTransfer, vehicleFirstLicence, residenceApply, universityPreferences,
];
