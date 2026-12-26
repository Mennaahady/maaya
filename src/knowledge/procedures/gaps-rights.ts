import { consumerHotline, hostDecision, regularisationExtended } from './cabinet-sources';
import { L, procedure, steps } from './ministries';
import { trafficFaq } from './more-topics';
import type { Localized, Procedure, Source } from './types';

/**
 * Visitor matters and everyday disputes, read on 13 December 2026: driving on a foreign licence, an expired visa,
 * the electricity meter, the Family Court, complaints against a shop or a telecom company, and university study
 * for foreigners.
 *
 * Looked for and not found on a trusted site: the fine for overstaying, the papers and fee to convert a foreign
 * licence, court fees for custody cases, a single official fee for the meter, and current university fees.
 */
const READ = { checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const source = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const uk = L('UK Government', 'الحكومة البريطانية');
const moi = L('Ministry of Interior', 'وزارة الداخلية');
const sis = L('State Information Service', 'الهيئة العامة للاستعلامات');
const mcit = L('Ministry of Communications and Information Technology', 'وزارة الاتصالات وتكنولوجيا المعلومات');
const youm7 = L('Youm7, a news site', 'اليوم السابع، موقع إخباري');
const elbalad = L('Sada El Balad, a news site', 'صدى البلد، موقع إخباري');

// ——— Driving on a foreign licence ———

const ukDriving = source('ukgov-egypt-driving', uk, L('Travel advice for Egypt: driving', 'نصائح السفر لمصر: السواقة'),
  'https://www.gov.uk/foreign-travel-advice/egypt/safety-and-security',
  L('What applies to holders of a British licence. It says nothing about other countries.', 'اللي بينطبق على أصحاب الرخصة البريطانية. ومش بيتكلم عن دول تانية.'), '2026-12-04');

export const foreignDrivingLicence = procedure({
  id: 'foreign-driving-licence',
  category: 'driving',
  title: L('Drive in Egypt with a foreign driving licence', 'السواقة في مصر برخصة أجنبية'),
  keywords: {
    en: ['foreign driving licence', 'foreign driving license', 'drive in egypt with', 'licence from my country', 'license from my country', 'convert my driving licence', 'convert my driver license'],
    ar: ['رخصة قيادة أجنبية', 'رخصة أجنبية', 'رخصة من بلدي', 'أسوق في مصر برخصة', 'تحويل رخصة أجنبية'],
  },
  audiences: ['expat', 'tourist'],
  sources: [ukDriving, trafficFaq],
  steps: [
    ...steps(ukDriving, [
      ['uk', 'With a British licence, you can drive for up to 6 months if you also carry a 1949 international driving permit.', 'لو رخصتك بريطانية، تقدر تسوق لحد 6 شهور بشرط يكون معاك كمان رخصة قيادة دولية بنظام 1949.'],
      ['permit', 'Get that permit before you travel: it cannot be bought outside the UK.', 'طلع الرخصة الدولية دي قبل ما تسافر: مينفعش تتشرى من بره بريطانيا.'],
      ['longer', 'To drive for longer with a British licence, you must apply for an Egyptian driving licence.', 'لو هتسوق أكتر من كده بالرخصة البريطانية، لازم تقدم على رخصة قيادة مصرية.'],
    ]),
    ...steps(trafficFaq, [
      ['apply', 'For an Egyptian licence, apply at the traffic department of the governorate where you live.', 'للرخصة المصرية، قدم في قسم مرور المحافظة اللي ساكن فيها.'],
      ['identity', 'A foreigner proves identity with a passport or the residence card.', 'الأجنبي بيثبت شخصيته بجواز السفر أو بطاقة الإقامة.'],
      ['medical', 'For a private licence, bring two medical certificates: one from a doctor and one from an eye doctor.', 'للرخصة الخاصة، هات شهادتين طبيتين: واحدة من طبيب وواحدة من طبيب عيون.'],
    ]),
  ],
  notEstablished: [L('How long you can drive on a licence that is not British', 'تقدر تسوق قد إيه برخصة مش بريطانية'), L('The papers and fee to convert a foreign licence without the test', 'ورق ورسوم تحويل الرخصة الأجنبية من غير اختبار')],
});

// ——— An expired visa or residence ———

const ukEntry = source('ukgov-egypt-entry', uk, L('Travel advice for Egypt: entry requirements', 'نصائح السفر لمصر: شروط الدخول'),
  'https://www.gov.uk/foreign-travel-advice/egypt/entry-requirements',
  L('Advice to British travellers about visas, extensions and leaving on an expired visa.', 'نصايح للمسافرين البريطانيين عن التأشيرة ومدها والسفر بتأشيرة منتهية.'), '2026-12-04');
const residenceRules = source('moi-residence-late-fines', moi, L('General rules for foreigners’ residence', 'القواعد العامة لإقامة الأجانب'),
  'https://moi.gov.eg/passports/accommodation/index/1',
  L('How residence card fees and late fines are paid for. It does not give the fine amount.', 'رسوم بطاقة الإقامة وغرامات التخلف بتتدفع إزاي. مش بيحدد قيمة الغرامة.'));

export const visaOverstay = procedure({
  id: 'visa-overstay',
  category: 'visiting',
  title: L('Overstayed: when your time in Egypt has run out', 'غرامة التخلف: لو مدتك في مصر خلصت'),
  keywords: {
    en: ['overstay', 'overstayed', 'overstay fine', 'visa expired'],
    ar: ['التأشيرة خلصت', 'الفيزا خلصت', 'غرامة التخلف'],
  },
  audiences: ['tourist', 'expat'],
  sources: [ukEntry, residenceRules, hostDecision, regularisationExtended],
  steps: [
    ...steps(ukEntry, [
      ['extend', 'You can apply for a visa extension at the passport and immigration offices.', 'تقدر تقدم على مد التأشيرة في مكاتب الجوازات والهجرة.'],
      ['leaving', 'Leaving on an expired visa can cause difficulties. British travellers are told these can include a fine if it expired more than 14 days ago.', 'السفر بتأشيرة منتهية ممكن يعمل مشاكل. والمسافرين البريطانيين متقال لهم إنها ممكن تشمل غرامة لو التأشيرة خلصت من أكتر من 14 يوم.'],
    ]),
    ...steps(residenceRules, [
      ['convert', 'If you are applying for residence, change foreign currency into pounds for the card fees and any late fines, at a bank in Egypt or an approved exchange company.', 'لو بتقدم على إقامة، حول عملة أجنبية لجنيه بقيمة رسوم البطاقة وأي غرامات تخلف، في بنك في مصر أو شركة صرافة معتمدة.'],
      ['receipt', 'Attach the exchange receipt to the application. It is accepted for 15 days from the date of exchange.', 'ارفق إيصال التحويل مع الطلب. صالح 15 يوم من تاريخ التحويل.'],
    ]),
    ...steps(hostDecision, [
      ['regularise-host', 'A foreigner living in Egypt without legal residence can regularise their stay, provided they have a host who is an Egyptian citizen. An administrative fee is paid, under the rules the Ministry of Interior sets.', 'الأجنبي المقيم في مصر من غير إقامة قانونية يقدر يوفّق وضعه بشرط يكون له مستضيف مصري. بيتدفع مصروفات إدارية، حسب الضوابط اللي وزارة الداخلية بتحددها.'],
    ]),
    ...steps(regularisationExtended, [
      ['regularise-extended', 'On 9 September 2026 the Cabinet approved a draft decision to extend, by one more year, the time to regularise a stay under the host system. The time was due to end on 12 September.', 'في 9 سبتمبر 2026 وافق مجلس الوزراء على مشروع قرار بمد مهلة توفيق الأوضاع بنظام المستضيف سنة تانية. وكانت المهلة هتنتهي في 12 سبتمبر.'],
    ]),
  ],
  notEstablished: [L('The current fine amount', 'قيمة الغرامة الحالية'), L('The amount of the administrative fee for regularising a stay, and the date the extended time ends', 'قيمة المصروفات الإدارية لتوفيق الوضع، وتاريخ انتهاء المهلة بعد المد'), L('Any grace period for travellers who are not British', 'لو فيه فترة سماح لغير البريطانيين'), L('Whether a long overstay affects coming back', 'التخلف الطويل بيأثر على الرجوع لمصر ولا لأ')],
});

// ——— Electricity meter in your name ———

const meterPapers = source('elbalad-meter-papers', elbalad, L('Changing who holds an electricity meter: the steps', 'خطوات نقل ملكية عداد الكهرباء'),
  'https://www.elbalad.news/6679685',
  L('The papers and steps as given by the electricity regulator. It states no fee.', 'الورق والخطوات حسب جهاز تنظيم مرفق الكهرباء. من غير رسوم.'), '2025-08-28');
const meterFee = source('elbalad-meter-fee', elbalad, L('Changing who holds an electricity meter: the fee', 'رسوم نقل ملكية عداد الكهرباء'),
  'https://www.elbalad.news/7206414',
  L('The same steps with an approximate fee.', 'نفس الخطوات ومعاها الرسوم التقريبية.'), '2026-12-06');

export const electricityNameChange = procedure({
  id: 'electricity-name-change',
  category: 'utilities',
  title: L('Put the electricity meter in your name', 'نقل عداد الكهرباء باسمك'),
  keywords: {
    en: ['transfer the electricity meter', 'transfer my electricity meter', 'electricity meter to my name', 'electricity in my name', 'change the name on the electricity meter'],
    ar: ['عداد الكهرباء باسمي', 'عداد الكهربا باسمي', 'الكهربا باسمي', 'نقل ملكية عداد الكهرباء', 'تغيير اسم عداد الكهرباء'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [meterPapers, meterFee],
  steps: steps(meterPapers, [
    ['papers', 'Bring copies and originals of the new subscriber’s ID and the previous subscriber’s ID, and of your lease or ownership contract, plus a recent electricity bill for the meter.', 'هات صورة وأصل بطاقة المشترك الجديد وبطاقة المشترك القديم، وصورة وأصل عقد الإيجار أو الملكية، وإيصال كهرباء حديث للعداد.'],
    ['absent', 'If the previous subscriber cannot attend, bring a copy of an official general power of attorney and the agent’s ID, with the originals.', 'لو المشترك القديم مش هيحضر، هات صورة توكيل رسمي عام وبطاقة الوكيل، مع الأصول.'],
    ['apply', 'Go to the electricity company for the property’s area in working hours, fill in the meter transfer form and pay the fee.', 'روح لشركة الكهرباء التابع لها العقار في مواعيد العمل، واملا استمارة نقل ملكية العداد وادفع الرسوم.'],
    ['dues', 'The new subscriber signs a statement about paying any money still owed to the company.', 'المشترك الجديد بيمضي إقرار بسداد أي مستحقات سابقة لشركة الكهرباء.'],
    ['heirs', 'If you bought from the heirs of a subscriber who died, bring their consent and the inheritance declaration.', 'لو شاري من ورثة مشترك متوفي، هات موافقة الورثة وإعلام الوراثة.'],
  ]),
  fees: [{ id: 'transfer', label: L('Transfer fee, about', 'رسوم النقل، حوالي'), amountEgp: 130, sourceId: meterFee.id }],
  notEstablished: [L('How long it takes', 'المدة'), L('Whether it can be done online', 'ينفع أونلاين ولا لأ'), L('What applies to coded meters', 'العداد الكودي بيتعمل فيه إيه')],
});

// ——— Custody and maintenance in the Family Court ———

const settlement = source('youm7-family-settlement', youm7, L('The family dispute settlement office', 'مكتب تسوية المنازعات الأسرية'),
  'https://www.youm7.com/story/2026/11/19/%D9%81%D8%B1%D8%B5%D8%A9-%D8%A3%D8%AE%D9%8A%D8%B1%D8%A9-%D9%84%D8%A5%D9%86%D9%82%D8%A7%D8%B0-%D8%A7%D9%84%D8%B9%D9%84%D8%A7%D9%82%D8%A7%D8%AA-%D8%A7%D9%84%D8%A3%D8%B3%D8%B1%D9%8A%D8%A9-%D9%85%D8%AA%D9%89-%D8%AA%D9%84%D8%AC%D8%A3-%D9%84%D9%85%D9%83%D8%AA%D8%A8-%D8%AA%D8%B3%D9%88%D9%8A%D8%A9-%D8%A7%D9%84%D9%85%D9%86%D8%A7%D8%B2%D8%B9%D8%A7%D8%AA/7619354',
  L('Which disputes go to the office first, the cost and the time limit.', 'أنهي منازعات بتروح المكتب الأول، والتكلفة والمدة.'), '2026-11-19');
const custodyAge = source('youm7-custody-law', youm7, L('Custody age and conditions', 'سن الحضانة وشروطها'),
  'https://www.youm7.com/story/2026/4/19/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D8%A3%D8%AD%D9%88%D8%A7%D9%84-%D8%A7%D9%84%D8%B4%D8%AE%D8%B5%D9%8A%D8%A9-%D9%8A%D8%AD%D8%AF%D8%AF-%D8%B3%D9%86-%D8%A7%D9%84%D8%AD%D8%B6%D8%A7%D9%86%D8%A9-%D9%88%D8%B4%D8%B1%D9%88%D8%B7%D9%87%D8%A7-%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%8A%D9%87%D8%A7/7380613',
  L('The custody rules in the personal status law. It is a news report, not legal advice.', 'قواعد الحضانة في قانون الأحوال الشخصية. ده خبر مش استشارة قانونية.'), '2026-04-19');
const caseDocuments = source('youm7-family-documents', youm7, L('Documents for Family Court cases', 'مستندات دعاوى محكمة الأسرة'),
  'https://www.youm7.com/story/2022/8/29/%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%AD%D9%88%D8%A7%D8%A1-%D8%AA%D8%B9%D8%B1%D9%81%D9%8A-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B7%D9%84%D9%88%D8%A8%D8%A9-%D9%84%D8%A5%D9%82%D8%A7%D9%85%D8%A9-%D8%AF%D8%B9%D8%A7%D9%88%D9%89-%D9%82%D8%B6%D8%A7%D8%A6%D9%8A%D8%A9-%D8%A8%D9%85%D8%AD%D9%83%D9%85%D8%A9/5885991',
  L('The papers for custody and maintenance cases. It is from 2022.', 'ورق دعاوى الحضانة والنفقة. من سنة 2022.'), '2022-08-29');

export const custodyMaintenance = procedure({
  id: 'custody-maintenance',
  category: 'legal',
  title: L('Child custody and maintenance in the Family Court', 'حضانة الأطفال والنفقة في محكمة الأسرة'),
  keywords: {
    en: ['child custody', 'custody of my children', 'child support', 'alimony', 'child maintenance', 'wife maintenance', 'nafaqa', 'family court'],
    ar: ['حضانة الأطفال', 'حضانة ابني', 'حضانة بنتي', 'سن الحضانة', 'النفقة', 'نفقة الأولاد', 'محكمة الأسرة'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [settlement, custodyAge, caseDocuments],
  steps: [
    ...steps(settlement, [
      ['settlement', 'Start at the family dispute settlement office. It is required before cases such as custody, maintenance and khula, and it is free.', 'ابدأ بمكتب تسوية المنازعات الأسرية. لازم قبل دعاوى زي الحضانة والنفقة والخلع، ومن غير رسوم.'],
      ['time', 'The office has 15 days from your request to reach an agreement. If it fails, you can take the matter to the Family Court.', 'المكتب قدامه 15 يوم من تاريخ الطلب للوصول لاتفاق. ولو فشل تقدر ترفع الأمر لمحكمة الأسرة.'],
    ]),
    ...steps(custodyAge, [
      ['mother', 'The mother comes first for custody. Her marrying a foreigner does not end it automatically: the judge decides what is best for the child.', 'الأم أول من يستحق الحضانة. وجوازها من أجنبي مش بيسقطها تلقائيًا: القاضي بيقدر مصلحة الطفل.'],
      ['age', 'Women’s custody ends when a boy or girl turns 15. The judge may then let the child choose to stay, without custody pay, until a boy comes of age or a girl marries.', 'حضانة النساء بتنتهي لما الولد أو البنت يتموا 15 سنة. وبعدها القاضي ممكن يخير الطفل يفضل مع الحاضنة من غير أجر حضانة، لحد ما الولد يبلغ سن الرشد أو البنت تتجوز.'],
    ]),
    ...steps(caseDocuments, [
      ['custody-papers', 'For custody: the child’s birth certificate, the marriage document or the divorce paper, and proof of your relation to the child if you are not a parent.', 'للحضانة: شهادة ميلاد الطفل، ووثيقة الجواز أو إشهار الطلاق، وما يثبت قرابتك بالطفل لو مش الأب أو الأم.'],
      ['maintenance-papers', 'For a wife’s maintenance: the marriage document and, if you can, proof of the husband’s means, such as a payslip or commercial register.', 'للنفقة الزوجية: وثيقة الجواز، ولو تقدر ما يثبت دخل الزوج زي مفردات المرتب أو السجل التجاري.'],
      ['petition', 'The claim carries the settlement request number and date, and a lawyer’s stamp. The court clerk sets the fee, paid at the treasury.', 'صحيفة الدعوى بيتكتب فيها رقم وتاريخ طلب التسوية وعليها دمغة محاماة. ورئيس القلم بيحدد الرسم وبيتدفع في الخزينة.'],
    ]),
  ],
  notEstablished: [L('The court fees and how long a case takes', 'رسوم المحكمة ومدة القضية'), L('The rules for Christians, which differ', 'قواعد المسيحيين، ودي مختلفة'), L('What applies to your own case: ask a lawyer', 'إيه اللي بينطبق على حالتك: اسأل محامي')],
});

// ——— Complaint against a shop or seller ———

const complaintChannels = source('youm7-consumer-channels', youm7, L('How to reach the Consumer Protection Agency', 'طرق التواصل مع جهاز حماية المستهلك'),
  'https://www.youm7.com/story/2026/11/16/%D8%B7%D8%B1%D9%82-%D8%A7%D9%84%D8%AA%D9%88%D8%A7%D8%B5%D9%84-%D9%85%D8%B9-%D8%AC%D9%87%D8%A7%D8%B2-%D8%AD%D9%85%D8%A7%D9%8A%D8%A9-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%87%D9%84%D9%83-%D9%84%D8%AA%D9%82%D8%AF%D9%8A%D9%85-%D8%A7%D9%84%D8%B4%D9%83%D8%A7%D9%88%D9%89-%D8%AA%D9%81%D8%A7%D8%B5%D9%8A%D9%84/7618955',
  L('The hotline, messaging number and other ways to complain.', 'الخط الساخن ورقم الواتساب وطرق الشكوى التانية.'), '2026-11-16');
const complaintPapers = source('youm7-consumer-steps', youm7, L('Steps to complain about a faulty product', 'خطوات الشكوى من منتج فيه عيب'),
  'https://www.youm7.com/story/2026/3/26/%D8%B9%D9%86%D8%AF%D9%83-%D9%85%D9%86%D8%AA%D8%AC-%D9%81%D9%8A%D9%87-%D9%85%D8%B4%D9%83%D9%84%D8%A9-%D8%A5%D9%84%D9%8A%D9%83-%D8%AE%D8%B7%D9%88%D8%A7%D8%AA-%D8%AA%D9%82%D8%AF%D9%8A%D9%85-%D8%B4%D9%83%D9%88%D9%89-%D9%84%D8%AC%D9%87%D8%A7%D8%B2-%D8%AD%D9%85%D8%A7%D9%8A%D8%A9/7354155',
  L('Trying the seller first, the channels and what to attach.', 'التعامل مع البائع الأول، وطرق الشكوى، والمرفقات.'), '2026-03-26');
const returnRights = source('elbalad-consumer-returns', elbalad, L('14 days to return and 30 days for defects', '14 يوم للاسترجاع و30 يوم للعيوب'),
  'https://www.elbalad.news/7091826',
  L('The return and defect periods under the consumer protection law.', 'مدد الاسترجاع والعيوب في قانون حماية المستهلك.'), '2026-09-01');
const complaintRules = source('youm7-consumer-rules', youm7, L('Complaints must be answered within 30 days', 'الرد على الشكاوى خلال 30 يوم'),
  'https://www.youm7.com/story/2020/12/7/%D8%A7%D9%84%D9%82%D8%A7%D9%86%D9%88%D9%86-%D9%8A%D9%84%D8%B2%D9%85-%D8%A8%D9%81%D8%AD%D8%B5-%D8%B4%D9%83%D8%A7%D9%88%D9%89-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%87%D9%84%D9%83%D9%8A%D9%86-%D9%88%D8%A7%D9%84%D8%B1%D8%AF-%D8%B9%D9%84%D9%8A%D9%87%D8%A7-%D8%AE%D9%84%D8%A7%D9%84-%D9%85%D8%AF%D8%A9-%D8%A3%D9%82%D8%B5%D8%A7%D9%87%D8%A7/5099538',
  L('What the executive regulations ask a complaint to contain and the time limit.', 'اللائحة التنفيذية بتطلب إيه في الشكوى والمدة.'), '2020-12-07');

export const consumerComplaint = procedure({
  id: 'consumer-complaint',
  category: 'help',
  title: L('Complain about a shop or a product (consumer protection)', 'شكوى ضد محل أو منتج (حماية المستهلك)'),
  keywords: {
    en: ['consumer protection', 'complain about a shop', 'complain about a product', 'faulty product', 'return a product', 'shop refuses a refund', 'shop sold me', 'sold me a broken', 'broken product', 'defective product', 'ashtki men ma7al', 'el ma7al ba3li'],
    ar: ['حماية المستهلك', 'شكوى ضد محل', 'استرجاع سلعة', 'منتج فيه عيب', 'المحل رافض يرجع الفلوس', 'اشتكي محل', 'اشتكي من محل', 'اشتكي على محل', 'المحل باعلي', 'باعلي حاجة مضروبة', 'رجعت المنتج'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [complaintPapers, returnRights, consumerHotline, complaintChannels, complaintRules],
  steps: [
    ...steps(complaintPapers, [
      ['seller', 'Try to settle it with the seller first.', 'حاول تحل المشكلة مع البائع الأول.'],
    ]),
    ...steps(returnRights, [
      ['return', 'You can exchange or return most goods within 14 days of receiving them, without giving a reason. Some goods are excluded, such as perishables and custom-made items.', 'تقدر تستبدل أو ترجع أغلب السلع خلال 14 يوم من استلامها من غير ما تبدي سبب. وفيه استثناءات زي السلع اللي بتتلف بسرعة والمتفصلة مخصوص.'],
      ['defect', 'If the goods are faulty or not as described, you have 30 days from receiving them, and the seller has a week to exchange or refund.', 'لو السلعة فيها عيب أو مش مطابقة، عندك 30 يوم من الاستلام، والبائع قدامه أسبوع يستبدلها أو يرد تمنها.'],
    ]),
    ...steps(consumerHotline, [
      ['hotline', 'The agency’s hotline, 19588, takes complaints and questions around the clock, every day, official holidays included. The agency also has a smartphone app for contacting it.', 'الخط الساخن للجهاز 19588 بيستقبل الشكاوى والاستفسارات على مدار الساعة، كل يوم حتى الإجازات الرسمية. وللجهاز كمان تطبيق على الموبايل للتواصل معاه.'],
    ]),
    ...steps(complaintChannels, [
      ['contact', 'Complain to the Consumer Protection Agency: call 19588 from a landline, message 01577779999 on WhatsApp, use its app or website, or visit.', 'قدم شكوى لجهاز حماية المستهلك: كلم 19588 من تليفون أرضي، أو ابعت واتساب على 01577779999، أو من التطبيق أو الموقع، أو روح بنفسك.'],
    ]),
    ...steps(complaintPapers, [
      ['attach', 'Attach the invoice or other proof of purchase and your details.', 'ارفق الفاتورة أو أي إثبات شراء وبياناتك.'],
    ]),
    ...steps(complaintRules, [
      ['include', 'Give your name, address, phone and national ID details, the seller’s name and address, the product and its price, and what happened.', 'اكتب اسمك وعنوانك وتليفونك وبيانات بطاقتك، واسم البائع وعنوانه، والمنتج وسعره، والمشكلة.'],
      ['reply', 'The agency has at most 30 days from registering the complaint to examine and answer it.', 'الجهاز قدامه 30 يوم بالكتير من تسجيل الشكوى عشان يفحصها ويرد.'],
    ]),
  ],
  notEstablished: [L('A deadline for filing the complaint itself', 'آخر ميعاد لتقديم الشكوى نفسها'), L('The rules for services, cars and property', 'قواعد الخدمات والعربيات والعقارات')],
});

// ——— Complaint against a mobile or internet company ———

const ntraHours = source('mcit-ntra-complaints', mcit, L('The regulator’s complaint line and its hours', 'خط شكاوى جهاز تنظيم الاتصالات ومواعيده'),
  'https://mcit.gov.eg/Ar/Media_Center/Latest_News/News/63315',
  L('The 155 number, its hours and the other channels. It is from 2021.', 'رقم 155 ومواعيده وطرق الشكوى التانية. من سنة 2021.'), '2021-04-18');
const ntraFirst = source('youm7-ntra-conditions', youm7, L('Conditions for complaining to the telecom regulator', 'ضوابط الشكوى لجهاز تنظيم الاتصالات'),
  'https://www.youm7.com/story/2024/6/25/%D9%83%D9%8A%D9%81-%D8%AA%D8%AA%D9%82%D8%AF%D9%85-%D8%A8%D8%B4%D9%83%D9%88%D9%89-%D8%B6%D8%AF-%D8%B4%D8%B1%D9%83%D8%A9-%D9%85%D8%AD%D9%85%D9%88%D9%84/6619155',
  L('Complaining to the company first, and when to go to the regulator.', 'الشكوى للشركة الأول، وإمتى تروح للجهاز.'), '2024-06-25');
const ntraAnswer = source('youm7-ntra-time', youm7, L('How long the telecom regulator takes', 'مدة رد جهاز تنظيم الاتصالات'),
  'https://www.youm7.com/story/2024/11/1/%D9%83%D9%8A%D9%81-%D8%AA%D8%AA%D9%82%D8%AF%D9%85-%D8%A8%D8%B4%D9%83%D9%88%D9%89-%D8%B6%D8%AF-%D8%B4%D8%B1%D9%83%D8%A9-%D9%85%D8%AD%D9%85%D9%88%D9%84-%D8%A5%D9%84%D9%8A%D9%83-%D9%86%D9%88%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%B4%D9%83%D8%A7%D9%88%D9%89-%D9%88%D9%85%D8%AF%D8%A9/6760179',
  L('What can be complained about and the investigation time.', 'ينفع تشتكي من إيه ومدة الفحص.'), '2024-11-01');

export const telecomComplaint = procedure({
  id: 'telecom-complaint',
  category: 'utilities',
  title: L('Complain about a mobile or internet company', 'شكوى ضد شركة المحمول أو الإنترنت'),
  keywords: {
    en: ['complain about my mobile company', 'mobile company complaint', 'internet complaint', 'telecom complaint', 'ntra', 'complain about vodafone', 'complain about orange', 'complain about etisalat'],
    ar: ['شكوى شركة المحمول', 'أشتكي شركة المحمول', 'شكوى الإنترنت', 'جهاز تنظيم الاتصالات', 'شكوى فودافون', 'شكوى أورنج', 'شكوى اتصالات'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [ntraFirst, ntraHours, ntraAnswer],
  steps: [
    ...steps(ntraFirst, [
      ['company', 'Complain to the company first and keep the complaint number.', 'اشتكي للشركة الأول واحتفظ برقم الشكوى.'],
      ['wait', 'If it is not solved after 48 hours, you can go to the National Telecom Regulatory Authority.', 'لو ما اتحلتش بعد 48 ساعة، تقدر تروح للجهاز القومي لتنظيم الاتصالات.'],
    ]),
    ...steps(ntraHours, [
      ['call', 'Call 155, every day from 8 a.m. to 10 p.m., or use the authority’s online channels.', 'كلم 155، كل يوم من 8 الصبح لـ10 بالليل، أو استخدم قنوات الجهاز أونلاين.'],
    ]),
    ...steps(ntraAnswer, [
      ['time', 'The authority investigates within five working days at most.', 'الجهاز بيفحص الشكوى خلال 5 أيام عمل بالكتير.'],
    ]),
  ],
  notEstablished: [L('A deadline for filing', 'آخر ميعاد للشكوى'), L('What to do if you disagree with the answer', 'تعمل إيه لو مش موافق على الرد')],
});

// ——— University study for foreigners ———

const admission = source('sis-study-in-egypt', sis, L('Applying to Egyptian universities for 2026/2027', 'التقديم للجامعات المصرية للعام 2026/2027'),
  'https://sis.gov.eg/en/egyptians-abroad-portal/education/university-education/apply-now-for-admission-academic-year-20262027/',
  L('Where to apply and the documents for international students. It gives no fees or deadlines.', 'التقديم منين ومستندات الطلاب الوافدين. من غير رسوم ولا مواعيد.'), '2026-07-08');
const admissionSteps = source('youm7-study-steps', youm7, L('The steps on the Study in Egypt platform', 'خطوات التقديم على منصة ادرس في مصر'),
  'https://www.youm7.com/story/2026/1/29/%D8%AC%D8%A7%D9%85%D8%B9%D8%A9-%D8%A7%D9%84%D8%B9%D8%A7%D8%B5%D9%85%D8%A9-%D8%AA%D9%88%D8%B6%D8%AD-%D8%AE%D8%B7%D9%88%D8%A7%D8%AA-%D8%A7%D9%84%D8%AA%D9%82%D8%AF%D9%85-%D9%84%D9%84%D8%B7%D9%84%D8%A7%D8%A8-%D8%A7%D9%84%D9%88%D8%A7%D9%81%D8%AF%D9%8A%D9%86-%D8%B9%D8%A8%D8%B1-%D9%85%D9%86%D8%B5%D8%A9-%C2%AB%D8%A7%D8%AF%D8%B1%D8%B3/7285854',
  L('The steps from creating an account to enrolment, as one university explains them.', 'الخطوات من فتح الحساب لحد القيد، حسب شرح جامعة.'), '2026-01-29');

export const studyForeigner = procedure({
  id: 'study-foreigner',
  category: 'education',
  title: L('Study at an Egyptian university as a foreigner', 'الدراسة في الجامعات المصرية للوافدين'),
  keywords: {
    en: ['study in egypt', 'international student', 'university for foreigners', 'study at an egyptian university', 'apply to university in egypt'],
    ar: ['ادرس في مصر', 'طالب وافد في الجامعة', 'جامعة للوافدين', 'الدراسة في مصر للأجانب', 'التقديم للوافدين'],
  },
  audiences: ['expat', 'tourist'],
  sources: [admission, admissionSteps],
  steps: [
    ...steps(admission, [
      ['platform', 'Apply on the Study in Egypt platform. It covers public, national, private and technological universities.', 'قدم على منصة ادرس في مصر. بتشمل الجامعات الحكومية والأهلية والخاصة والتكنولوجية.'],
      ['documents', 'Have copies of your school certificate, a valid passport or refugee card, your birth certificate, a personal photo and any aptitude test result.', 'جهز صور من شهادتك الدراسية، وجواز سفر ساري أو بطاقة لاجئ، وشهادة الميلاد، وصورة شخصية، ونتيجة اختبار القدرات لو فيه.'],
    ]),
    ...steps(admissionSteps, [
      ['account', 'Create an account, choose the programme and level, upload the documents and put your choices in order.', 'اعمل حساب، واختار البرنامج والمرحلة، وارفع المستندات، ورتب رغباتك.'],
      ['acceptance', 'After review you get a preliminary acceptance, then you pay the fees and receive the final one.', 'بعد المراجعة بيوصلك قبول مبدئي، وبعدين تدفع الرسوم وتستلم القبول النهائي.'],
      ['enrol', 'Take your file to the university to finish enrolment.', 'روح بملفك للجامعة عشان تكمل القيد.'],
    ]),
  ],
  notEstablished: [L('The current fees', 'الرسوم الحالية'), L('Deadlines, minimum grades and certificate equivalence', 'المواعيد والحد الأدنى ومعادلة الشهادة'), L('The student visa steps', 'خطوات تأشيرة الطالب')],
});

export const gapsRightsProcedures: Procedure[] = [
  foreignDrivingLicence, visaOverstay, electricityNameChange, custodyMaintenance, consumerComplaint, telecomComplaint, studyForeigner,
];
