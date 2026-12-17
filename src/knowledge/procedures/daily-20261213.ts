import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Daily coverage, 13 December 2026. Two sections of the Ministry of Interior's passports site (moi.gov.eg, already
 * trusted) and one page of the Central Bank of Egypt (cbe.org.eg, already trusted), read in a browser the same day.
 * The passports sections show no publication date and their footer is dated 2019; the nationality section shows each
 * topic in a tab of one address. The Central Bank page says it was last updated on 2 February 2025. A fee appears only
 * where the text states the amount. The English is a translation of the Arabic.
 *
 * Looked for and not found on a readable site of the trusted list: the passports sections of Giza (the address that
 * would hold them answers with a server error), the step-by-step sign-up inside the InstaPay app, whether InstaPay
 * transfers carry a fee, registering a lease with the police, complaining about a taxi driver, which hospitals accept
 * foreigners, and where to change money.
 */
const READ = { checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const passports = L('Ministry of Interior, passports, emigration and nationality', 'وزارة الداخلية، الجوازات والهجرة والجنسية');
const since2019 = L('Whether anything changed since 2019', 'لو في حاجة اتغيرت من 2019');

// ——— Travel movements certificate ———

const movements = page('moi-movements-certificate', passports,
  L('Passports administration: movements certificates for different bodies', 'الجوازات: شهادات التحركات اللي بتتقدم لجهات مختلفة'),
  'https://moi.gov.eg/passports/certificate/index/1',
  L('Who can get a certificate of their entries to and exits from Egypt, where to apply, the papers, and the fees by the length of the period. The footer is dated 2019, so check at the passports administration. It does not establish how long it takes or the fee for a period longer than 31 years.', 'مين يقدر يطلع شهادة بدخوله وخروجه من مصر، وفين يقدّم، والأوراق، والرسوم حسب طول المدة. التذييل مؤرخ 2019، فاتأكد في الجوازات. المعلومات دي مش بتحدد بتاخد قد إيه ولا رسم مدة أطول من 31 سنة.'));

const movementsFee = (id: string, en: string, ar: string, amountEgp: number) => ({ id, label: L(en, ar), amountEgp, sourceId: movements.id });

export const movementsCertificate = procedure({
  id: 'movements-certificate',
  category: 'travel',
  title: L('Certificate of your entries to and exits from Egypt (movements certificate)', 'شهادة التحركات (دخولك وخروجك من مصر)'),
  keywords: {
    en: ['movements certificate', 'entry and exit certificate', 'certificate of entries and exits', 'entry and exit record', 'proof of entry and exit dates', 'shahadet ta7arokat', 'shahadet el ta7arokat'],
    ar: ['شهادة تحركات', 'شهادة التحركات', 'تحركات', 'شهادة دخول وخروج', 'شهادة بالدخول والخروج', 'سجل السفر', 'إثبات السفر'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [movements],
  steps: steps(movements, [
    ['what', 'The passports administration issues a certificate of your entries to and exits from Egypt, from the records it holds, for you to hand to an official body.', 'الجوازات بتطلع شهادة بدخولك وخروجك من مصر من السجلات اللي عندها، عشان تقدمها لجهة رسمية.'],
    ['foreigners', 'A foreigner can get one only if they hold a residence permit in Egypt.', 'الأجنبي يقدر ياخدها بس لو معاه إقامة سارية في مصر.'],
    ['where', 'Apply at the monitoring and registration department at the passports headquarters, or at a passports section in a governorate capital. For the central region, applications are taken only at the headquarters department.', 'قدّم في إدارة المراقبة والتسجيل في ديوان عام الجوازات، أو في قسم جوازات في عاصمة المحافظة. وللمنطقة المركزية الطلبات بتتقبل في إدارة المراقبة والتسجيل بالديوان العام بس.'],
    ['papers', 'Bring a request from you with a true copy of your passport or ID card. For a government body, add a letter from the body that asks for it.', 'هات طلب منك ومعاه صورة طبق الأصل من الباسبور أو البطاقة. ولو للجهات الحكومية ضيف خطاب من الجهة اللي طالباها.'],
    ['who', 'Apply in person, or through someone with a general or special power of attorney that clearly gives the right to deal with the passports administration, to apply for this certificate and to receive it for you.', 'قدّم بنفسك، أو حد معاه توكيل عام أو خاص فيه صراحة حق التعامل مع الجوازات، وتقديم طلب الشهادة واستلامها نيابة عنك.'],
    ['military', 'No power of attorney is needed for a certificate going to the armed forces’ organisation and administration authority, so a son enrolled at a school or university can get a Defence Ministry permit to visit his father or mother outside Egypt.', 'مش محتاج توكيل لو الشهادة رايحة لهيئة التنظيم والإدارة للقوات المسلحة، عشان الابن المقيد في مدرسة أو جامعة ياخد إذن سفر من وزارة الدفاع يزور والده أو والدته بره.'],
    ['court', 'For a court, first get a permit from that court naming the period, and hand it to the legal affairs department of the passports administration. For the public prosecution, get a permit from it naming the period, for the monitoring and registration department.', 'لو الشهادة للمحكمة لازم تجيب تصريح من المحكمة بالمدة المطلوبة، ويتقدم لإدارة الشؤون القانونية في الجوازات. ولو للنيابة العامة هات تصريح منها بالمدة، ويتقدم لإدارة المراقبة والتسجيل.'],
  ]),
  fees: [
    movementsFee('years-1-8', 'Period of 1 to 8 years', 'مدة من سنة لـ 8 سنين', 47),
    movementsFee('years-9-16', 'Period of 9 to 16 years', 'مدة من 9 لـ 16 سنة', 51),
    movementsFee('years-17-25', 'Period of 17 to 25 years', 'مدة من 17 لـ 25 سنة', 55.5),
    movementsFee('years-26-28', 'Period of 26 to 28 years', 'مدة من 26 لـ 28 سنة', 57),
    movementsFee('years-29-31', 'Period of 29 to 31 years', 'مدة من 29 لـ 31 سنة', 58.5),
    movementsFee('urgent', 'Urgent service (optional)', 'الخدمة العاجلة (اختيارية)', 100),
  ],
  notEstablished: [L('How long it takes', 'بتاخد قد إيه'), L('What else the son brings for the Defence Ministry permit', 'الابن بيقدّم إيه تاني عشان إذن السفر من وزارة الدفاع'), since2019],
});

// ——— Nationality: another nationality, getting it back, and the certificate ———

const nationalitySection = page('moi-nationality-section', passports,
  L('Passports administration: nationality services', 'الجوازات: في مجال الجنسية'),
  'https://moi.gov.eg/passports/nationality/index2/0',
  L('Permission for an Egyptian to take a foreign nationality, keeping or giving up the Egyptian one; getting Egyptian nationality back; and proving Egyptian nationality and its certificate, with the papers and the fees stated. The footer is dated 2019, so check at the nationality section. It does not establish the full list of papers to prove nationality or the stamp duties added to the fees.', 'إذن المصري إنه ياخد جنسية أجنبية مع الاحتفاظ بالمصرية أو من غيره، ورد الجنسية المصرية، وإثبات الجنسية المصرية وشهادتها، بالأوراق والرسوم المذكورة. التذييل مؤرخ 2019، فاتأكد في قسم الجنسية. المعلومات دي مش بتحدد كل أوراق إثبات الجنسية ولا قيمة الدمغات المضافة على الرسوم.'));

export const foreignNationalityPermission = procedure({
  id: 'foreign-nationality-permission',
  category: 'papers',
  title: L('Taking another nationality as an Egyptian, and getting Egyptian nationality back', 'إذن التجنس بجنسية أجنبية للمصري، ورد الجنسية المصرية'),
  keywords: {
    en: ['second nationality', 'another nationality', 'foreign nationality', 'second passport', 'keep my egyptian nationality', 'keep egyptian nationality', 'lose my egyptian nationality', 'give up egyptian nationality', 'renounce egyptian nationality', 'get my egyptian nationality back', 'restore egyptian nationality', 'permission to naturalise', 'permission to naturalize', 'gensya tanya', 'gensya agnabeya', 'eltagannos'],
    ar: ['جنسية تانية', 'جنسية ثانية', 'جنسية أجنبية', 'التجنس بجنسية أجنبية', 'إذن التجنس', 'إذن بالتجنس', 'الاحتفاظ بالجنسية المصرية', 'احتفظ بالجنسية المصرية', 'أخسر الجنسية المصرية', 'التنازل عن الجنسية المصرية', 'رد الجنسية المصرية', 'استرجاع الجنسية المصرية', 'ترجع الجنسية المصرية', 'ارجع الجنسية المصرية', 'أرجع الجنسية المصرية', 'ارجع جنسيتي المصرية', 'gensyty el masreya'],
  },
  audiences: ['egyptian'],
  sources: [nationalitySection],
  steps: steps(nationalitySection, [
    ['where', 'Apply on the form made for it at the nationality section of the passports administration, or at an Egyptian consulate outside Egypt, yourself or through someone with a special power of attorney for passports and nationality.', 'قدّم على النموذج المعد لكده في قسم الجنسية بالجوازات، أو في قنصلية مصرية بره، بنفسك أو بوكيل معاه توكيل خاص بالجوازات والجنسية.'],
    ['two-kinds', 'There are two kinds of permission: to take the foreign nationality and keep the Egyptian one, or to take it and give up the Egyptian one.', 'الإذن نوعين: تاخد الجنسية الأجنبية وتحتفظ بالمصرية، أو تاخدها من غير ما تحتفظ بالمصرية.'],
    ['keep-papers', 'To keep the Egyptian nationality, bring proof you are Egyptian (your birth certificate and your father’s; your grandfather’s is asked for in some cases) and a true copy of your valid foreign passport.', 'عشان تحتفظ بالمصرية هات ما يثبت إنك مصري (شهادة ميلادك وشهادة ميلاد والدك، وشهادة ميلاد الجد بتتطلب في بعض الحالات) وصورة طبق الأصل من جوازك الأجنبي الساري.'],
    ['keep-military', 'To ask to be excepted from military service as a dual national, add true copies of your ID card and military card, and a movements certificate for the past three years addressed to the conscription department.', 'ولو عايز استثناء من الخدمة العسكرية عشان مزدوج الجنسية ضيف صورة طبق الأصل من البطاقة وبطاقة التجنيد، وشهادة تحركات آخر 3 سنين موجهة لإدارة التجنيد.'],
    ['keep-decision', 'If it is approved, a decision of the Minister of Interior is issued within three months of applying, with no fee.', 'لو اتوافق، بيصدر قرار من وزير الداخلية خلال 3 شهور من التقديم، من غير رسوم.'],
    ['drop-papers', 'To give up the Egyptian nationality, bring the same proof that you are Egyptian, a copy of your valid foreign passport if you already hold that nationality, and, if an agent applies, an official special power of attorney to give up Egyptian nationality.', 'عشان تتنازل عن المصرية هات نفس إثبات إنك مصري، وصورة جوازك الأجنبي الساري لو خدت الجنسية فعلاً، ولو وكيل هو اللي بيقدّم هات توكيل رسمي خاص بالتنازل عن الجنسية المصرية.'],
    ['drop-decision', 'If it is approved, a Minister of Interior decision is issued within three months, and you lose Egyptian nationality from the day you actually take the foreign one.', 'لو اتوافق، بيصدر قرار وزاري خلال 3 شهور، وبتعتبر فقدت الجنسية المصرية من يوم ما دخلت الجنسية الأجنبية فعلاً.'],
    ['keep-later', 'Within one year of losing it, you may ask to keep Egyptian nationality.', 'خلال سنة من فقدها فعلاً، تقدر تطلب الاحتفاظ بالجنسية المصرية.'],
    ['restore', 'After that year, you can apply at any time to have Egyptian nationality restored, at the nationality section or a consulate, yourself or with an official special power of attorney for it. Bring your valid foreign passport and the fees and stamps.', 'بعد السنة دي، تقدر تقدّم في أي وقت على رد الجنسية المصرية، في قسم الجنسية أو القنصلية، بنفسك أو بتوكيل رسمي خاص برد الجنسية. هات جوازك الأجنبي الساري والرسوم والدمغات.'],
    ['restore-decision', 'If it is approved, a decision of the Minister of Interior is issued and published in the official gazette.', 'لو اتوافق، بيصدر قرار من وزير الداخلية وبيتنشر في الجريدة الرسمية.'],
  ]),
  fees: [
    { id: 'restore', label: L('Restoring Egyptian nationality', 'رد الجنسية المصرية'), amountEgp: 50.55, sourceId: nationalitySection.id },
  ],
  notEstablished: [L('The stamp duties added to the fee', 'قيمة الدمغات المضافة على الرسم'), L('How long restoring takes', 'رد الجنسية بياخد قد إيه'), since2019],
});

export const nationalityCertificate = procedure({
  id: 'nationality-certificate',
  category: 'papers',
  title: L('Proving Egyptian nationality and getting a nationality certificate', 'إثبات الجنسية المصرية وشهادة الجنسية'),
  keywords: {
    en: ['nationality certificate', 'certificate of nationality', 'egyptian nationality certificate', 'prove egyptian nationality', 'proof of egyptian nationality', 'proving nationality', 'shahadet gensya', 'shahadet el gensya', 'esbat gensya'],
    ar: ['شهادة الجنسية', 'شهادة جنسية', 'شهادة الجنسية المصرية', 'إثبات الجنسية', 'إثبات الجنسية المصرية', 'اثبات جنسية'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [nationalitySection],
  steps: steps(nationalitySection, [
    ['form', 'Apply to prove Egyptian nationality on the form made for it, with the documents asked for under the nationality laws in force over time, from decree-law 19 of 1929 to law 26 of 1975.', 'قدّم طلب إثبات الجنسية المصرية على النموذج المعد لكده، بالمستندات المطلوبة حسب قوانين الجنسية المتتالية، من المرسوم بقانون 19 لسنة 1929 لحد القانون 26 لسنة 1975.'],
    ['ancestors', 'The documents show that your ancestors lived in Egypt between 1914 and 1929.', 'المستندات بتثبت إن أصولك كانوا عايشين في مصر في الفترة من 1914 لحد 1929.'],
    ['certificate', 'For a nationality certificate, also bring 4 recent photos and the certificate fee.', 'ولو عايز شهادة جنسية هات كمان 4 صور حديثة ورسم الشهادة.'],
    ['where', 'Nationality requests go to the nationality section of the passports administration, or to an Egyptian consulate outside Egypt.', 'طلبات الجنسية بتتقدم لقسم الجنسية بالجوازات، أو لقنصلية مصرية بره.'],
  ]),
  fees: [
    { id: 'certificate', label: L('Nationality certificate', 'رسم شهادة الجنسية'), amountEgp: 6, sourceId: nationalitySection.id },
  ],
  notEstablished: [L('The exact documents that prove your ancestors lived in Egypt', 'المستندات بالظبط اللي بتثبت إقامة أصولك في مصر'), L('How long it takes', 'بتاخد قد إيه'), since2019],
});

// ——— InstaPay and the instant payment network ———

const cbe = L('Central Bank of Egypt', 'البنك المركزي المصري');

const ipn = page('cbe-instant-payment-network', cbe,
  L('Central Bank of Egypt: the instant payment network', 'البنك المركزي المصري: شبكة المدفوعات اللحظية'),
  'https://www.cbe.org.eg/ar/payment-systems-and-services/instant-payment-network',
  L('What the instant payment network and its InstaPay app do, the transfer limits, the banks that take part, and receiving money sent from other countries. Last updated 2 February 2025. It does not establish how to sign up in the app, whether transfers carry a fee, or whether a foreigner’s account can be linked.', 'شبكة المدفوعات اللحظية وتطبيقها إنستاباي بيعملوا إيه، وحدود التحويل، والبنوك المشتركة، واستقبال الفلوس من بره. آخر تحديث 2 فبراير 2025. المعلومات دي مش بتحدد خطوات التسجيل في التطبيق، ولا لو التحويل عليه رسوم، ولا لو حساب الأجنبي ينفع يتربط.'),
  '2025-02-02');

export const instapay = procedure({
  id: 'instapay',
  category: 'papers',
  title: L('InstaPay and instant transfers between banks', 'إنستاباي والتحويل اللحظي بين البنوك'),
  keywords: {
    en: ['instapay', 'insta pay', 'instant payment network', 'instant transfer', 'instant bank transfer', 'ipn', 'instapay limit', 'transfer limit', 'send money instantly', 'transfer money', 'send money to egypt'],
    ar: ['انستاباي', 'انستا باي', 'إنستاباي', 'إنستا باي', 'انستاباى', 'شبكة المدفوعات اللحظية', 'المدفوعات اللحظية', 'تحويل لحظي', 'التحويل اللحظي', 'حد التحويل', 'احول فلوس', 'أحول فلوس', 'تحويل فلوس', 'ابعت فلوس', 'أبعت فلوس'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [ipn],
  steps: steps(ipn, [
    ['network', 'The instant payment network links all the banks working in Egypt. It started on 22 March 2022 and works around the clock, every day, holidays included.', 'شبكة المدفوعات اللحظية بتربط كل البنوك اللي شغالة في مصر. بدأت في 22 مارس 2022 وشغالة 24 ساعة كل يوم، حتى في الإجازات الرسمية.'],
    ['app', 'InstaPay is the network’s mobile app, from Banque Misr. You can link your accounts at different banks to this one app. Banks also offer the network through their own internet banking and mobile banking apps.', 'إنستاباي هو تطبيق الموبايل بتاع الشبكة، من بنك مصر. تقدر تربط حساباتك في بنوك مختلفة على التطبيق ده. والبنوك كمان بتقدم خدمات الشبكة من خلال الإنترنت البنكي وتطبيق الموبايل البنكي بتاعها.'],
    ['banks', 'It works with accounts at the 36 banks that take part, among them the National Bank of Egypt, Banque Misr, Banque du Caire, Bank of Alexandria, CIB, QNB, HSBC, Citibank, Crédit Agricole, Emirates NBD and Housing and Development Bank.', 'بيشتغل مع الحسابات في الـ 36 بنك المشتركين، منهم البنك الأهلي المصري، وبنك مصر، وبنك القاهرة، وبنك الإسكندرية، والبنك التجاري الدولي، وبنك قطر الوطني الأهلي، وبنك اتش اس بي سي، وسيتي بنك، وكريدي أجريكول، وبنك الإمارات دبي الوطني، وبنك التعمير والإسكان.'],
    ['send', 'You can send money instantly to bank accounts, bank cards (credit cards included) and mobile wallets, and send it by a link or a QR code.', 'تقدر تحوّل فلوس لحظياً لحسابات البنوك والكروت البنكية (حتى كروت الائتمان) والمحافظ الإلكترونية، وتبعت فلوس بلينك أو كود QR.'],
    ['more', 'You can also ask someone to send you a set amount, check your balance and a short statement, donate, pay bills and top up phone credit.', 'وتقدر كمان تطلب مبلغ معين من حد، وتشوف رصيدك وكشف حساب مختصر، وتتبرع، وتدفع الفواتير وتشحن الرصيد.'],
    ['limits', 'InstaPay limits for each bank registered on the app: EGP 70,000 per transfer, EGP 120,000 a day, and EGP 400,000 a month.', 'حدود إنستاباي لكل بنك متسجل على التطبيق: 70,000 جنيه للتحويلة، و120,000 جنيه في اليوم، و400,000 جنيه في الشهر.'],
    ['remittances', 'Egyptians living in other countries can send money that arrives instantly in Egypt, through partner banks, money transfer companies and exchange companies, into accounts, bank cards and mobile wallets.', 'المصريين بره يقدروا يبعتوا فلوس توصل مصر لحظياً، من خلال بنوك وشركات تحويل وشركات صرافة متعاونة، على الحسابات والكروت البنكية والمحافظ الإلكترونية.'],
  ]),
  notEstablished: [L('How to sign up in the app step by step', 'خطوات التسجيل في التطبيق'), L('Whether a transfer carries a fee', 'لو التحويل عليه رسوم'), L('Whether a foreigner’s bank account can be linked', 'لو حساب الأجنبي في البنك ينفع يتربط')],
});

export const dailyCoverage20261213: Procedure[] = [movementsCertificate, foreignNationalityPermission, nationalityCertificate, instapay];
