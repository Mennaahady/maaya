import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Water, gas, rental contracts, divorce and inheritance, read on 13 December 2026. Water comes from the Holding
 * Company for Water (hcww.com.eg) and leases from the real estate registry (rern.gov.eg). For gas, divorce and the
 * inheritance declaration no official text was readable on a trusted site, so they rest on news reports, and each
 * step says what a report says. All sites were already trusted. The English is a translation or summary of the Arabic.
 *
 * Looked for and not found: connection fees for water or gas, an official list for changing a gas account’s name,
 * official steps or fees for divorce, and the fee or the competent court for an inheritance declaration.
 */
const READ = { checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const source = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const water = L('Holding Company for Water and Wastewater', 'الشركة القابضة لمياه الشرب والصرف الصحي');
const registry = L('Ministry of Justice, real estate publicity and notarisation sector', 'وزارة العدل، قطاع الشهر العقاري والتوثيق');
const youm7 = L('Youm7, a news site', 'اليوم السابع، موقع إخباري');
const elwatan = L('El Watan, a news site', 'الوطن، موقع إخباري');

// ——— Water ———

const waterNew = source('hcww-new-connection', water, L('Connecting drinking water for the first time (homes)', 'توصيل خدمة مياه الشرب (عداد رئيسي) أول مرة'),
  'https://www.hcww.com.eg/%D8%AA%D9%88%D8%B5%D9%8A%D9%84-%D8%AE%D8%AF%D9%85%D8%A9-%D9%85%D9%8A%D8%A7%D9%87-%D8%A7%D9%84%D8%B4%D8%B1%D8%A8-%D8%B9%D8%AF%D8%A7%D8%AF-%D8%B1%D8%A6%D9%8A%D8%B3%D9%8A-%D8%A3%D9%88%D9%84-%D9%85',
  L('The papers, steps and time for a new home connection. It states no amounts.', 'ورق وخطوات ومدة توصيل المياه لأول مرة للبيت. من غير مبالغ.'));
const waterName = source('hcww-name-change', water, L('Moving the water account and meter to another name', 'نقل ملكية الاشتراك و العداد'),
  'https://www.hcww.com.eg/%D9%86%D9%82%D9%84-%D9%85%D9%84%D9%83%D9%8A%D8%A9-%D8%A7%D9%84%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83-%D9%88-%D8%A7%D9%84%D8%B9%D8%AF%D8%A7%D8%AF',
  L('The papers, steps and time to change the name on a water account. It states no amounts.', 'ورق وخطوات ومدة تغيير الاسم على اشتراك المياه. من غير مبالغ.'), '2022-07-21');
const waterPlatform = source('hcww-digital-platform', water, L('The digital platform for water services', 'المنصة الرقمية لخدمات مياه الشرب والصرف الصحي'),
  'https://dsp.hcww.com.eg/',
  L('What can be done online, including looking up and paying bills, and the short number.', 'اللي ينفع يتعمل أونلاين، ومنه الاستعلام ودفع الفواتير، والرقم المختصر.'));

export const waterNewConnection = procedure({
  id: 'water-new-connection',
  category: 'utilities',
  title: L('Connect water to a home (new water meter)', 'توصيل المياه وتركيب عداد مياه جديد'),
  keywords: {
    en: ['new water meter', 'water connection', 'connect water', 'water to my flat', '3adad maya', 'tarkib 3adad el maya'],
    ar: ['عداد مياه', 'عداد المياه', 'توصيل مياه', 'توصيل المياه', 'تركيب عداد المياه'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [waterNew],
  steps: steps(waterNew, [
    ['who', 'This is for homes in buildings the district has approved.', 'ده للمباني السكنية الصادر لها موافقة من الحي المختص.'],
    ['papers', 'Bring: your national ID, proof you own or occupy the home, the district’s approval, drawings and a sketch of the place, a recent electricity receipt if there is one, the nearest neighbour’s water receipt, and your phone and email.', 'هات: بطاقة الرقم القومي، وسند الملكية أو الحيازة، وموافقة الجهة الإدارية، والرسومات الهندسية وكروكي للمكان، وإيصال كهربا حديث لو فيه، وإيصال مياه أقرب جار، ورقم تليفونك وإيميلك.'],
    ['apply', 'Fill in the request at the water company’s customer service centre and pay the inspection and file fee. A technician inspects.', 'املأ الطلب في مركز خدمة العملاء بشركة المياه وادفع قيمة المعاينة والملف. وبعدها فني بيعاين.'],
    ['estimate', 'Collect the estimate, pay in cash or instalments, get the digging permits, and sign the contract after the work is done.', 'استلم المقايسة، وادفع نقدي أو قسط، وطلع تصاريح الحفر، وامضي العقد بعد التنفيذ.'],
    ['time', 'The whole process is given as 14 working days.', 'إجمالي المدة 14 يوم عمل.'],
  ]),
  notEstablished: [L('The fees', 'الرسوم')],
});

export const waterNameChange = procedure({
  id: 'water-name-change',
  category: 'utilities',
  title: L('Put the water meter in your name', 'نقل عداد المياه باسمك'),
  keywords: {
    en: ['water in my name', 'water meter in my name', 'transfer water meter', 'water account name'],
    ar: ['عداد المياه باسمي', 'نقل ملكية عداد المياه', 'تغيير اسم عداد المياه', 'وصل المياه باسمي'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [waterName],
  steps: steps(waterName, [
    ['papers', 'Bring: the new customer’s national ID, proof of ownership or occupancy, an official waiver or notarised power of attorney from the old customer, a copy of the last bill and the latest meter reading.', 'هات: بطاقة العميل الجديد، وسند الملكية أو الحيازة، وتنازل رسمي أو توكيل موثق من العميل السابق، وصورة آخر فاتورة، وآخر قراءة للعداد.'],
    ['heirs', 'For heirs, add the inheritance declaration and the heirs’ notarised agreement to give up their share to one of them.', 'للورثة، ضيف إعلام الوراثة وتنازل رسمي أو توكيل موثق من باقي الورثة لصالح واحد منهم.'],
    ['apply', 'Fill in the form at customer service. The old customer signs the waiver in front of the staff member, you pay for an inspection, and all money owed on the account must be settled.', 'املأ الطلب في خدمة العملاء. العميل القديم بيمضي التنازل قدام الموظف، وبتدفع المعاينة، ولازم تتسدد كل المديونية.'],
    ['time', 'Sign the contract and the bill takes the new name. The time is given as 7 working days.', 'امضي العقد والفاتورة هتتكتب بالاسم الجديد. المدة 7 أيام عمل.'],
  ]),
  notEstablished: [L('The fees', 'الرسوم')],
});

export const waterBill = procedure({
  id: 'water-bill',
  category: 'utilities',
  title: L('Pay the water bill', 'دفع فاتورة المياه'),
  keywords: {
    en: ['water bill', 'pay water', 'fatoret el maya', 'fatoret el mayya'],
    ar: ['فاتورة المياه', 'فاتورة الميه', 'ادفع المياه', 'استعلام فاتورة المياه'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [waterPlatform],
  steps: steps(waterPlatform, [
    ['platform', 'The water company’s digital platform looks up and pays bills, including through Fawry, after you sign in with your mobile number.', 'المنصة الرقمية لشركة المياه فيها الاستعلام ودفع الفواتير، ومنها عن طريق فوري، بعد ما تدخل برقم موبايلك.'],
    ['more', 'It also takes meter readings and complaints. The short number is 125.', 'وفيها كمان تسجيل قراءة العداد والشكاوى. الرقم المختصر 125.'],
  ]),
  notEstablished: [L('Which water companies are on the platform so far', 'أنهي شركات مياه دخلت المنصة لحد دلوقتي')],
});

// ——— Natural gas ———

const gasContract = source('youm7-gas-contract', youm7, L('Paying for a home gas connection in instalments, and the contract papers', 'تقسيط الغاز للمنازل والأوراق المطلوبة للتعاقد'),
  'https://www.youm7.com/story/2025/4/2/%D8%A3%D9%87%D9%85-%D8%A7%D9%84%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%B9%D9%86-%D8%AA%D9%82%D8%B3%D9%8A%D8%B7-%D8%A7%D9%84%D8%BA%D8%A7%D8%B2-%D9%84%D9%84%D9%85%D9%86%D8%A7%D8%B2%D9%84-%D9%88%D8%A7%D9%84%D8%A3%D9%88%D8%B1%D8%A7%D9%82-%D8%A7%D9%84%D9%85%D8%B7%D9%84%D9%88%D8%A8%D8%A9-%D9%84%D9%84%D8%AA%D8%B9%D8%A7%D9%82%D8%AF-%D8%AA%D9%81%D8%A7%D8%B5%D9%8A%D9%84/6940069',
  L('The contract papers and instalments as reported in 2025. Companies report different instalment periods.', 'ورق التعاقد والتقسيط حسب المنشور سنة 2025. الشركات بتقول مدد تقسيط مختلفة.'), '2025-04-02');
const gasName = source('elwatan-gas-name', elwatan, L('Moving a home gas meter to your name online', 'انقل ملكية عداد الغاز الطبيعي المنزلي باسمك أونلاين'),
  'https://www.elwatannews.com/news/details/7584114',
  L('The steps and papers to change the name, as reported from the Ministry of Petroleum.', 'خطوات وورق تغيير الاسم نقلًا عن وزارة البترول.'), '2024-09-28');

// Read on 2026-12-26: the Ministry's own statement, which says the same about instalments as the 2025 news report.
const gasInstalments: Source = {
  ...source('mop-gas-instalments', { en: 'Ministry of Petroleum and Mineral Resources', ar: 'وزارة البترول والثروة المعدنية' },
    L('Instalments for a home gas connection are back, with no down payment or interest', 'عودة نظام التقسيط لتوصيل الغاز الطبيعي للمنازل دون مقدم أو فوائد'),
    'https://www.petroleum.gov.eg/ar-eg/media-center/news/news-pages/Pages/mop_210112024_07.aspx',
    L('That on 21 November 2024 the Ministry brought back instalments for the national home gas connection project: no down payment, no interest, collected with the monthly bill over seven years. It does not say whether this still applies.', 'إن في 21 نوفمبر 2024 الوزارة رجّعت نظام تقسيط مساهمة عملاء المشروع القومي لتوصيل الغاز للمنازل: من غير مقدم ولا فوايد، بيتحصل مع الفاتورة الشهرية على 7 سنين. مش بيقول لو لسه ساري.'), '2024-11-21'),
  id: 'mop-gas-instalments-2026-12-26',
  checkedAt: '2026-12-26',
  reviewBy: '2027-01-25',
};

export const gasNewConnection = procedure({
  id: 'gas-new-connection',
  category: 'utilities',
  title: L('Connect natural gas to a home', 'توصيل الغاز الطبيعي للبيت'),
  keywords: {
    en: ['natural gas connection', 'connect gas', 'gas to my flat', 'gas meter', 'tawsil el ghaz'],
    ar: ['توصيل الغاز', 'الغاز الطبيعي', 'عداد الغاز', 'تعاقد الغاز'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [gasContract, gasInstalments],
  steps: [
    ...steps(gasContract, [
      ['papers', 'Bring your lease or ownership papers (with the original to show), a recent electricity receipt in your name, and your national ID or passport with a copy.', 'هات عقد الإيجار أو مستندات الملكية (والأصل للاطلاع)، وإيصال كهربا حديث باسمك، وبطاقتك أو جواز السفر وصورة.'],
      ['apply', 'Sign the contract with the gas company.', 'اتعاقد مع شركة الغاز.'],
    ]),
    ...steps(gasInstalments, [
      ['instalments', 'In a statement of 21 November 2024 the Ministry of Petroleum brought back instalments for a home gas connection: no down payment and no interest, collected with the monthly bill over seven years.', 'في بيان 21 نوفمبر 2024 وزارة البترول رجّعت التقسيط لتوصيل الغاز للمنازل: من غير مقدم ولا فوايد، بيتحصل مع الفاتورة الشهرية على 7 سنين.'],
    ]),
  ],
  notEstablished: [L('The connection fee', 'تكلفة التوصيل'), L('How long the connection takes', 'التوصيل بياخد قد إيه')],
});

export const gasNameChange = procedure({
  id: 'gas-name-change',
  category: 'utilities',
  title: L('Put the gas meter in your name', 'نقل عداد الغاز باسمك'),
  keywords: {
    en: ['gas in my name', 'gas meter in my name', 'gas account name', 'transfer gas meter'],
    ar: ['عداد الغاز باسمي', 'نقل ملكية عداد الغاز', 'تغيير اسم عداد الغاز'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [gasName],
  steps: steps(gasName, [
    ['company', 'Apply on the website of the gas company for your area, with its meter transfer form.', 'قدم على موقع شركة الغاز اللي تبع منطقتك، بطلب نقل ملكية العداد.'],
    ['papers', 'Attach the new owner’s ID or passport copy, a recent utility receipt in the new owner’s name, and the old owner’s waiver of the meter.', 'ارفق صورة بطاقة أو جواز المالك الجديد، وإيصال مرافق حديث باسمه، وتنازل المالك الأصلي عن العداد.'],
  ]),
  notEstablished: [L('The company’s own list of papers and fee', 'قائمة الشركة نفسها للورق والرسوم')],
});

// ——— Rental contract: proving its date ———

const leaseDate = source('rern-lease-date', registry, L('Proving the date of a rental contract', 'اثبات تاريخ على عقد إيجار'),
  'https://rern.gov.eg/service-details/7003fa15-b9be-4402-8351-3edf131531f0',
  L('The fee, papers and steps to have the date of a rental contract proved. It does not give the price of the secured form.', 'رسوم وورق وخطوات إثبات تاريخ عقد الإيجار. مش بيحدد تمن النموذج المؤمن.'));
const leaseEnforceable = source('rern-lease-enforceable', registry, L('A rental contract with the enforcement formula', 'عقد إيجار مذيل بالصيغة التنفيذية'),
  'https://rern.gov.eg/service-details/0aa2a70e-354d-4975-97ea-7e2924f56026',
  L('Notarising a lease both parties attend, so that it carries the enforcement formula.', 'توثيق عقد الإيجار بحضور الطرفين وتذييله بالصيغة التنفيذية.'));

export const leaseRegistration = procedure({
  id: 'lease-registration',
  category: 'property',
  title: L('Register a rental contract at the notary (lease date)', 'توثيق عقد الإيجار وإثبات تاريخه في الشهر العقاري'),
  keywords: {
    en: ['register rental contract', 'register my lease', 'rent contract notary', 'lease date', 'rental agreement', 'tawtheeq 3a2d el egar'],
    ar: ['عقد إيجار', 'إثبات تاريخ', 'توثيق عقد الإيجار', 'تسجيل عقد الإيجار', 'الصيغة التنفيذية'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [leaseDate, leaseEnforceable],
  steps: [
    ...steps(leaseDate, [
      ['bring', 'Bring the original rental contract, your national ID (a foreigner brings a passport with a residence valid on the contract’s date, and a translator if needed) and a phone number. A representative proves their capacity.', 'هات أصل عقد الإيجار، وبطاقتك (والأجنبي جواز سفره وإقامة سارية في تاريخ العقد، ومترجم لو محتاج)، ورقم تليفون. والوكيل يثبت صفته.'],
      ['book', 'At offices that work by appointment, book through the app or Digital Egypt; at others take a number on the spot.', 'في المكاتب اللي بالحجز المسبق احجز من التطبيق أو مصر الرقمية، وفي غيرها خد رقم من المكتب.'],
      ['finish', 'After the review you pay electronically, sign and give your fingerprint, and the branch head stamps it.', 'بعد المراجعة بتدفع إلكترونيًا، وتمضي وتبصم، ورئيس المكتب بيختم.'],
    ]),
    ...steps(leaseEnforceable, [
      ['enforceable', 'For a lease you can enforce directly, landlord and tenant both attend and have it notarised with the enforcement formula. A further proportional fee set by law applies.', 'لو عايزين عقد بالصيغة التنفيذية، المؤجر والمستأجر يحضروا الاتنين ويوثقوه. وعليه رسم نسبي إضافي حسب القانون.'],
    ]),
  ],
  fees: [
    { id: 'date', label: L('Proving the date (plus the secured form)', 'إثبات التاريخ (غير تمن النموذج المؤمن)'), amountEgp: 35, sourceId: leaseDate.id },
    { id: 'enforceable', label: L('Enforceable lease, starting fee (plus the form and the proportional fee)', 'العقد بالصيغة التنفيذية، رسم مبدئي (غير النموذج والرسم النسبي)'), amountEgp: 57, sourceId: leaseEnforceable.id },
  ],
  notEstablished: [L('The price of the secured form', 'تمن النموذج المؤمن')],
});

// ——— Divorce ———

const court = source('youm7-divorce-court', youm7, L('How divorce works in the Family Court', 'كيف يتم الطلاق في محكمة الأسرة'),
  'https://www.youm7.com/story/2026/1/22/%D8%AD%D9%8A%D9%86-%D8%AA%D9%86%D8%AA%D9%87%D9%89-%D8%A7%D9%84%D9%85%D9%88%D8%AF%D8%A9-%D9%88%D8%AA%D8%A8%D8%AF%D8%A3-%D8%A7%D9%84%D8%AD%D9%82%D9%88%D9%82-%D9%83%D9%8A%D9%81-%D9%8A%D8%AA%D9%85-%D8%A7%D9%84%D8%B7%D9%84%D8%A7%D9%82-%D9%81%D9%89-%D9%85%D8%AD%D9%83%D9%85%D8%A9/7274362',
  L('The settlement office, the Family Court and the papers. It is a news report, not legal advice.', 'مكتب التسوية ومحكمة الأسرة والورق. ده خبر مش استشارة قانونية.'), '2026-01-22');
const khula = source('elwatan-khula', elwatan, L('Khula: how it works', 'إجراءات الخلع'), 'https://www.elwatannews.com/news/details/8240970',
  L('What a wife does to ask for khula, as a lawyer explains it.', 'الزوجة بتعمل ايه عشان تطلب الخلع، حسب شرح محامي.'), '2026-03-08');
const registerRuling = source('elwatan-register-divorce', elwatan, L('Registering a divorce ruling', 'تسجيل حكم الطلاق'), 'https://www.elwatannews.com/news/details/6460304',
  L('How a court ruling reaches the civil registry.', 'حكم المحكمة بيتسجل في السجل المدني إزاي.'), '2023-03-03');

export const divorceSteps = procedure({
  id: 'divorce-steps',
  category: 'papers',
  title: L('Divorce and khula: the steps', 'الطلاق والخلع: الخطوات'),
  keywords: {
    en: ['how to get a divorce', 'file for divorce', 'i want a divorce', 'khula', 'khol3', 'talaq'],
    ar: ['الخلع', 'ارفع قضية طلاق', 'عايزة اتطلق', 'عايز اطلق', 'إجراءات الطلاق'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [court, khula, registerRuling],
  steps: [
    ...steps(court, [
      ['settlement', 'A court divorce starts at the family dispute settlement office. If reconciliation fails, it gives a certificate saying so.', 'الطلاق عن طريق المحكمة بيبدأ بمكتب تسوية المنازعات الأسرية. ولو مفيش صلح بيديك شهادة بعدم التسوية.'],
      ['file', 'Then file in the Family Court: the marriage document, your ID, the no-settlement certificate, papers proving harm where that is the ground, and the claim signed by a lawyer.', 'بعدها ترفع الدعوى في محكمة الأسرة: وثيقة الجواز، والبطاقة، وشهادة عدم التسوية، ومستندات الضرر لو ده السبب، وصحيفة الدعوى موقعة من محامي.'],
    ]),
    ...steps(khula, [
      ['khula', 'For khula, the wife returns the advance dowry by official bailiff notice, which is deposited at the court if the husband refuses to take it, and gives up the deferred dowry and maintenance. A lawyer quoted says the case may take up to about six months.', 'في الخلع الزوجة بترد مقدم الصداق بإنذار على يد محضر ولو رفض يستلمه بيتودع في خزينة المحكمة، وبتتنازل عن المؤخر ونفقة العدة والمتعة. وفي رأي محامي القضية ممكن تاخد لحد حوالي 6 شهور.'],
    ]),
    ...steps(registerRuling, [
      ['register', 'After a ruling, take an official copy with the enforcement formula and a certificate on appeal, get the court’s letter to the civil registry and hand it in. The computerised divorce document can then be issued.', 'بعد الحكم، خد صورة رسمية بالصيغة التنفيذية وشهادة بالاستئناف، وخطاب من المحكمة للسجل المدني وسلمه. وبعدها تقدر تطلع وثيقة الطلاق المميكنة.'],
    ]),
  ],
  notEstablished: [L('The fees', 'الرسوم'), L('What applies to your own case: ask a lawyer', 'إيه اللي بينطبق على حالتك: اسأل محامي')],
});

// ——— Inheritance declaration ———

const inheritance = source('youm7-inheritance-steps', youm7, L('The inheritance declaration: the steps', 'إعلام الوراثة: خطوات استخراجه'),
  'https://www.youm7.com/story/2026/8/22/%D8%A5%D8%B9%D9%84%D8%A7%D9%85-%D8%A7%D9%84%D9%88%D8%B1%D8%A7%D8%AB%D8%A9-%D9%85%D9%81%D8%AA%D8%A7%D8%AD-%D8%AA%D9%82%D8%B3%D9%8A%D9%85-%D8%A7%D9%84%D8%AA%D8%B1%D9%83%D8%A9-%D9%88%D8%A5%D8%AB%D8%A8%D8%A7%D8%AA-%D8%A3%D9%86%D8%B5%D8%A8%D8%A9-%D8%A7%D9%84%D9%88%D8%B1%D8%AB%D8%A9-3-%D8%AE%D8%B7%D9%88%D8%A7%D8%AA/7519551',
  L('Where to apply, the papers and the hearing. It states no fee.', 'تقدم فين، والورق، والجلسة. من غير رسوم.'), '2026-08-22');

export const inheritanceDeclaration = procedure({
  id: 'inheritance-declaration',
  category: 'papers',
  title: L('Get an inheritance declaration', 'استخراج إعلام الوراثة'),
  keywords: {
    en: ['inheritance declaration', 'inheritance certificate', 'heirs', 'e3lam wersa', 'e3lam el weratha'],
    ar: ['إعلام الوراثة', 'إعلام وراثة', 'الميراث', 'الورثة', 'تقسيم التركة'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [inheritance],
  steps: steps(inheritance, [
    ['apply', 'One heir applies to the Family Court with the dead person’s name and date of death and the heirs’ details.', 'واحد من الورثة يقدم طلب لمحكمة الأسرة باسم المتوفي وتاريخ الوفاة وبيانات الورثة.'],
    ['papers', 'Papers: the death certificate or an official extract, the applicant’s national ID copy, and the names and details of the heirs.', 'الورق: أصل شهادة الوفاة أو مستخرج رسمي، وصورة بطاقة مقدم الطلب، وأسماء وبيانات الورثة.'],
    ['hearing', 'The other heirs are notified of the hearing, which they need not all attend. Witnesses are heard and the declaration names the heirs and their shares.', 'باقي الورثة بيتعلنوا بميعاد الجلسة، ومش لازم كلهم يحضروا. المحكمة بتسمع الشهود والإعلام بيحدد الورثة وأنصبتهم.'],
    ['later', 'It can be asked for years after the death. It does not itself divide the estate.', 'ينفع يتطلب بعد سنين من الوفاة. وهو نفسه مش بيقسم التركة.'],
  ]),
  notEstablished: [L('The fees', 'الرسوم'), L('Which court, by where you live', 'أنهي محكمة حسب سكنك')],
});

export const gapsHomeProcedures: Procedure[] = [
  waterNewConnection, waterNameChange, waterBill, gasNewConnection, gasNameChange, leaseRegistration, divorceSteps, inheritanceDeclaration,
];
