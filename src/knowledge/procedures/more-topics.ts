import { L, procedure, residenceContact, steps } from './ministries';
import { fiveYearVisa } from './cabinet-sources';
import { residenceOffices, residenceSections } from './residence-sections';
import type { Fee, Localized, Procedure, Source } from './types';

/**
 * Topics people asked about in a 91-question test on 10 December 2026 that the catalog did not cover, read in a
 * browser the same day on sites already on the trusted list: the traffic portal's questions and answers, the
 * Ministry of Interior's residence sections, the Ministry of Labour's page on work permits for foreigners, four
 * commercial register services on the Digital Egypt portal, and Telecom Egypt's questions and answers on mobile
 * lines, digital identity checks and home internet. None of them shows a publication date. A fee appears only
 * where the text states the amount. The English is a translation of the Arabic.
 *
 * Looked for and not found on a readable site of the trusted list: renewing a national ID or changing its address
 * (the civil status site asks for sign-in), driving on a foreign or international licence, how much cash a traveller
 * may carry, final registration of property at the real estate registry, paying the electricity bill (the portal's
 * electricity services are still marked coming soon), opening a bank account as a foreigner, and the tax card.
 */
const READ = { publishedDate: null, checkedAt: '2026-12-10', reviewBy: '2027-01-09', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, ...READ });

const trafficPortal = L('Ministry of Interior, Egypt traffic portal', 'وزارة الداخلية، بوابة مرور مصر');
const labour = L('Ministry of Labour', 'وزارة العمل');
const portal = L('Digital Egypt portal', 'بوابة مصر الرقمية');
const telecom = L('Telecom Egypt (WE), a company', 'المصرية للاتصالات (WE)، شركة');

// ——— Driving licences ———

export const trafficFaq = page('traffic-faq', trafficPortal,
  L('Traffic portal: questions and answers on driving licences', 'بوابة المرور: الأسئلة الشائعة عن رخص القيادة'),
  'https://traffic.moi.gov.eg/Arabic/Pages/FAQ.aspx',
  L('The kinds of driving licence, the conditions, documents, test, validity and renewal, quoted from the traffic law and its regulations. The portal’s footer is dated 2019, so check at the traffic department. It does not establish the fee amounts or how long it takes.', 'أنواع رخص القيادة وشروطها ومستنداتها والاختبار والمدة والتجديد، منقولة من قانون المرور ولائحته. تذييل البوابة مؤرخ 2019، فاتأكد في قسم المرور. المعلومات دي مش بتحدد قيمة الرسوم ولا المدة.'));

const licenceWhere: [string, string, string] = ['where', 'Apply on the form at the traffic department of the governorate where you live.', 'قدّم الطلب على النموذج في قسم مرور المحافظة اللي فيها محل إقامتك.'];
const licenceIdentity: [string, string, string] = ['identity', 'Prove who you are, where you live and your age with your national ID card or passport. A foreigner uses one of these if they have it, or the residence card from the passports, emigration and nationality administration.', 'إثبات الشخصية ومحل الإقامة والسن ببطاقة الرقم القومي أو جواز السفر. وللأجانب واحدة من دول لو موجودة، أو بطاقة الإقامة من مصلحة وثائق السفر والهجرة والجنسية.'];
const licenceValidity: [string, string, string] = ['validity', 'A private licence is valid for ten years, a private motorcycle licence for five, a third, second or first grade licence for three, and a learner licence for six months.', 'رخصة القيادة الخاصة سارية 10 سنين، ورخصة الدراجة النارية الخاصة 5 سنين، والدرجة التالتة والتانية والأولى 3 سنين، ورخصة التعلم 6 شهور.'];
const licenceMedical: [string, string, string] = ['medical', 'For a private car, farm tractor or private motorcycle licence, have two medical certificates: one from a doctor (sound body, hearing and blood group) and one from an eye doctor. Eyesight must be at least 6/12 in one eye and 6/36 in the other, or 6/18 in each eye. Glasses are allowed.', 'لرخصة الملاكي أو الجرار الزراعي أو الدراجة النارية الخاصة: شهادتين طبيتين، واحدة من طبيب (سلامة البنية والسمع وفصيلة الدم) وواحدة من طبيب عيون. لازم الإبصار مايقلش عن 6/12 في عين و6/36 في التانية، أو 6/18 في كل عين، والنظارة الطبية مسموحة.'];
const licenceUnknown = [L('The fee amounts and how long it takes', 'قيمة الرسوم والمدة'), L('Whether anything changed since 2019', 'لو في حاجة اتغيرت من 2019'), L('Driving in Egypt on a foreign or international licence', 'السواقة في مصر برخصة أجنبية أو دولية')];

export const drivingLicenceNew = procedure({
  id: 'driving-licence-new',
  category: 'driving',
  title: L('Get a driving licence', 'استخراج رخصة قيادة'),
  keywords: {
    en: ['new driving licence', 'new driving license', 'get a driving licence', 'get a driving license', 'first driving licence', 'driving test', 'driving exam', 'learner licence', 'learner permit', 'driving school', 'private driving licence', 'professional driving licence', 'motorcycle licence'],
    ar: ['استخراج رخصة قيادة', 'اختبار القيادة', 'امتحان القيادة', 'امتحان السواقة', 'رخصة تعلم', 'مدرسة قيادة', 'رخصة قيادة خاصة', 'رخصة مهنية', 'رخصة درجة تالتة'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [trafficFaq],
  steps: steps(trafficFaq, [
    licenceWhere,
    ['kinds', 'A private licence is for people who do not drive for a living: a private car, a tourist hire car, a farm tractor for personal use and a light truck with a load of up to 2,000 kg. Professional drivers need a third, second or first grade licence. A private motorcycle licence is separate.', 'الرخصة الخاصة لمن القيادة مش مهنته: عربية ملاكي، وأجرة النقل السياحي، والجرار الزراعي للاستعمال الشخصي، والنقل الخفيف لحد 2000 كيلو. والسواق المحترف محتاج رخصة درجة تالتة أو تانية أو أولى. ورخصة الدراجة النارية الخاصة لوحدها.'],
    ['age', 'You must be at least 18 for a private or private motorcycle licence, and 21 for third, second or first grade.', 'لازم سنك مايقلش عن 18 سنة للرخصة الخاصة ورخصة الدراجة النارية الخاصة، و21 سنة للدرجة التالتة والتانية والأولى.'],
    ['conditions', 'You must be medically fit to drive (body and eyesight) and have a certificate of finishing a stage of school, or a literacy certificate from the adult education authority.', 'لازم تكون لائق طبيًا للقيادة (البنية والنظر)، ومعاك شهادة إتمام مرحلة دراسية أو شهادة محو أمية من هيئة تعليم الكبار.'],
    licenceIdentity,
    licenceMedical,
    ['professional', 'For a third, second or first grade licence, the governorate’s medical commission examines you, and you also hand in a criminal record certificate.', 'لرخص الدرجة التالتة والتانية والأولى: القومسيون الطبي في المحافظة هو اللي بيكشف عليك، وكمان بتقدم صحيفة الحالة الجنائية.'],
    ['test', 'After paying the test fee you take a test: first an oral one on traffic rules, signs and basic car mechanics, then a practical drive on the road. You need 80% of the marks to pass. Failing the oral part counts as one attempt.', 'بعد دفع رسم الاختبار بتدخل اختبار: الأول شفوي في قواعد وإشارات المرور ومبادئ ميكانيكا العربيات، وبعدين عملي في الطريق. لازم تجيب 80% من الدرجات. ولو سقطت في الشفوي بتتحسب مرة من مرات الاختبار.'],
    ['learner', 'To learn, you can get a temporary learner licence. It names the driving school or centre and the instructor, and you may learn only in uncrowded places the traffic department sets.', 'عشان تتعلم تقدر تطلع رخصة قيادة مؤقتة للتعلم. بيتكتب فيها اسم مدرسة أو مركز تعليم القيادة واسم المعلم، والتعليم بيكون في أماكن غير مزدحمة يحددها قسم المرور.'],
    ['grades', 'Second grade is given only three years after third grade, and first grade only three years after second.', 'الدرجة التانية ماتتصرفش إلا بعد 3 سنين على الأقل من التالتة، والأولى بعد 3 سنين على الأقل من التانية.'],
    ['issue', 'When you pass and meet the conditions, the licence is issued. The secured licence card costs no more than ten pounds, besides the set fees.', 'لما تنجح وتستوفي الشروط بتتصرفلك الرخصة. والرخصة المؤمنة مقابلها مايزيدش عن 10 جنيه، غير الرسوم المقررة.'],
    licenceValidity,
  ]),
  notEstablished: licenceUnknown,
});

export const drivingLicenceRenew = procedure({
  id: 'driving-licence-renew',
  category: 'driving',
  title: L('Renew a driving licence', 'تجديد رخصة القيادة'),
  keywords: {
    en: ['renew driving licence', 'renew driving license', 'renew my driving licence', 'driving licence renewal', 'driving license renewal', 'expired driving licence', 'expired driving license'],
    ar: ['تجديد رخصة القيادة', 'تجديد رخصة قيادة', 'تجديد رخصة السواقة', 'رخصة القيادة منتهية'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [trafficFaq],
  steps: steps(trafficFaq, [
    ['when', 'Renew within the 30 days after your licence expires.', 'التجديد بيكون خلال الـ30 يوم اللي بعد انتهاء مدة الرخصة.'],
    ['conditions', 'At every renewal you must still meet the conditions for getting that licence, except the driving test.', 'عند كل تجديد لازم تكون مستوفي شروط منح الرخصة، ما عدا الاختبار الفني.'],
    ['medical', 'Prove again that you are medically fit for that type of licence.', 'لازم تثبت اللياقة الطبية تاني حسب نوع الرخصة.'],
    ['fines', 'Show the certificate that you have paid the fines a court ordered for breaking the traffic law.', 'قدّم شهادة الوفاء بالغرامات المحكوم بها لمخالفة قانون المرور.'],
    licenceWhere,
    licenceIdentity,
    ['professional', 'For a third, second or first grade licence, also hand in a criminal record certificate. Someone working for the government or the public sector may hand in a certificate from their service file instead, with their employer’s agreement to the renewal.', 'لرخص الدرجة التالتة والتانية والأولى قدّم كمان صحيفة الحالة الجنائية. واللي شغال في الحكومة أو القطاع العام يكفيه شهادة من واقع ملف خدمته، مع موافقة جهة عمله على التجديد.'],
    ['late', 'If a professional driver started renewing in good time but could not finish within the 30 days for reasons outside their control, a temporary permit can be issued until it is done.', 'ولو السواق المحترف بدأ التجديد في وقت مناسب ومالحقش يخلصه في الـ30 يوم لأسباب خارجة عن إرادته، ممكن يتصرفله تصريح مؤقت لحد ما يخلص.'],
    licenceValidity,
  ]),
  notEstablished: licenceUnknown,
});

// ——— Visas and residence ———

const residenceForm: [string, string, string] = ['apply', 'Apply to the passports, emigration and nationality administration on its form, with the receipt showing you changed the value of the residence card fees and any overstay fines from dollars or another free currency into Egyptian pounds, at a bank in Egypt or an approved exchange company, no more than fifteen days before.', 'قدّم للإدارة العامة للجوازات والهجرة والجنسية على النموذج المعد، ومعاك إيصال تحويل ما يعادل رسوم بطاقة الإقامة وغرامات التخلف من الدولار أو عملة حرة للجنيه المصري، من بنك في مصر أو شركة صرافة معتمدة، بصلاحية ماتزيدش عن 15 يوم.'];

export const touristStayExtension = procedure({
  id: 'tourist-stay-extension',
  category: 'visiting',
  title: L('Stay longer as a visitor: tourist residence', 'تمديد الإقامة للزائر: الإقامة المؤقتة للسياحة'),
  keywords: {
    en: ['visa extension', 'extend my stay', 'stay longer', 'tourist residence'],
    ar: ['تمديد التأشيرة', 'تمديد الإقامة السياحية', 'إقامة سياحية', 'الإقامة المؤقتة للسياحة'],
  },
  audiences: ['tourist'],
  sources: [residenceSections, fiveYearVisa, residenceContact.source],
  steps: [...steps(residenceSections, [
    ['what', 'A visitor can be licensed for temporary residence for tourism, a visit or medical treatment. On renewal the most it can be given for is one year, and the length is not guaranteed.', 'الزائر ممكن ياخد ترخيص إقامة مؤقتة للسياحة أو الزيارة أو العلاج. والتجديد أقصى مدة له سنة، والمدة مش مضمونة.'],
  ]), ...steps(fiveYearVisa, [
    ['five-year-visa', 'A visa’s validity and the length of each stay it allows are not the same. In September 2025 the Cabinet approved that holders of a five-year visa may stay up to 180 days at a time, and may apply on arrival for a tourist residence card valid for 180 days instead of 90. The card stays valid if they leave and come back. This is only for that visa.', 'مدة صلاحية التأشيرة حاجة، ومدة الإقامة المسموحة في كل زيارة حاجة تانية. في سبتمبر 2025 وافق مجلس الوزراء إن حامل التأشيرة الخماسية يقعد لحد 180 يوم في المرة، وإنه يقدم أول ما يوصل على كارت إقامة للسياحة صالح 180 يوم بدل 90. والكارت يفضل ساري لو سافر ورجع. ده للتأشيرة دي بس.'],
  ]), ...steps(residenceSections, [
    residenceForm,
    residenceOffices,
    ['return', 'With tourist residence, to travel and come back without a new entry visa, get a return visa before you leave, and come back while it is still valid.', 'لو معاك إقامة مؤقتة للسياحة وعايز تسافر وترجع من غير تأشيرة دخول جديدة، اطلع تأشيرة عودة قبل ما تسافر وارجع وهي لسه سارية.'],
    ['premium', 'An optional premium service finishes temporary residence faster, for a service fee. Delivering the residence card to where you are is also optional.', 'في خدمة مميزة اختيارية بتخلص الإقامة المؤقتة بشكل عاجل مقابل رسوم. وتوصيل بطاقة الإقامة لمكانك خدمة اختيارية كمان.'],
    ['booking', 'Since 17 September 2025 the Ministry of Interior has had a trial website for booking an appointment before you go.', 'من 17 سبتمبر 2025 وزارة الداخلية عندها موقع تجريبي لحجز ميعاد مسبق قبل ما تروح.'],
  ]), ...residenceContact.steps],
  notEstablished: [L(`The documents, the fee amounts and how long it takes. ${residenceContact.ask.en}`, `المستندات وقيمة الرسوم والمدة. ${residenceContact.ask.ar}`), L('The overstay fine amounts', 'قيمة غرامات التخلف'), L('Whether an e-Visa can be extended online', 'لو التأشيرة الإلكترونية ممكن تتمد أونلاين')],
});

// The Labour page is read here, before the guide that cites it for the work permit step.
const workPermitPage = page('labour-foreign-work-permit', labour,
  L('Ministry of Labour: work permits for foreigners', 'وزارة العمل: ترخيص عمل الأجانب'),
  'https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D8%B5%D8%AD%D8%A7%D8%A8-%D8%A7%D9%84%D8%A7%D8%B9%D9%85%D8%A7%D9%84/%D8%A7%D9%84%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%88%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D8%B9%D9%85%D9%84/',
  L('How a company in Egypt gets a work permit for a foreigner, the documents, the steps and the yearly fees set by decree 146 of 2019. It does not establish how long it takes.', 'إزاي الشركة في مصر تطلع ترخيص عمل لأجنبي، والمستندات والخطوات والرسوم السنوية حسب القرار 146 لسنة 2019. المعلومات دي مش بتحدد المدة.'));

export const residenceTypes = procedure({
  id: 'residence-types',
  category: 'visiting',
  title: L('Kinds of residence and who can get them', 'أنواع الإقامة للأجانب ومين يستحقها'),
  keywords: {
    en: ['residence types', 'types of residence', 'residence by property', 'residence by buying property', 'property residence', 'residence by bank deposit', 'five year residence', 'three year residence', 'spouse residence', 'residence through marriage', 'retirement residence', 'residence for a newborn'],
    ar: ['أنواع الإقامة', 'إقامة بالعقار', 'إقامة بشراء شقة', 'إقامة بوديعة', 'الإقامة الخماسية', 'إقامة خماسية', 'الإقامة الثلاثية', 'إقامة ثلاثية', 'إقامة زوج مصرية', 'إقامة زوجة مصري', 'إقامة لمولود أجنبي'],
  },
  audiences: ['expat'],
  sources: [residenceSections, workPermitPage, residenceContact.source],
  steps: [...steps(residenceSections, [
    ['scope', 'This guide lists the kinds of residence that the Ministry of Interior names: temporary, three-year and five-year. Other kinds of residence may exist that the Ministry does not name, and this guide does not cover them. Residence is never automatic: it can be given only if you meet the conditions and the passports administration approves.', 'الدليل ده فيه أنواع الإقامة اللي وزارة الداخلية بتذكرها: المؤقتة والثلاثية والخماسية. ممكن يكون في أنواع إقامة تانية الوزارة مش بتذكرها، والدليل ده مش بيغطيها. الإقامة مش بتيجي أوتوماتيك: بتتمنح بس لو استوفيت الشروط ووافقت الإدارة العامة للجوازات.'],
    ['temporary', 'Temporary residence (not for tourism) can be given, among others, to: people working for the government or public sector; private-sector workers with a Ministry of Labour work permit; students at a university, institute or school, on their enrolment certificate; parents of students living here to study; volunteers at their own cost; husbands of Egyptian women (one year, sponsored by the wife); and the spouses and children of each.', 'الإقامة المؤقتة لغير السياحة من ضمن اللي ممكن ياخدوها: العاملين في الحكومة والقطاع العام، والعاملين في القطاع الخاص بترخيص عمل من وزارة العمل، والدارسين في الجامعات والمعاهد والمدارس بناءً على شهادة القيد الدراسية، وأولياء أمور الطلبة الدارسين، والمتطوعين على نفقتهم، وأزواج المصريات (سنة بكفالة الزوجة)، وزوجاتهم وأولادهم.'],
    ['temporary-family', 'It is also for: the parents of an investor who has five-year residence, sponsored by the investor and with a recommendation letter from the Investment Authority; a woman divorced from an Egyptian who has custody of his Egyptian children; and the husband and minor children of a foreign woman who has temporary residence in her own right.', 'وكمان لـ: والدين المستثمر الحاصل على الإقامة الخماسية، بكفالة ابنهم المستثمر وبخطاب توصية من هيئة الاستثمار، ومطلقة المصري الحاضنة لأولاد مصريين، والزوج والأولاد القصر للأجنبية الحاصلة على إقامة مؤقتة بصفتها الشخصية.'],
    ['temporary-more', 'It is also for: relatives of Egyptians up to the second degree (one year, renewable, sponsored by them); people over 50 who have lived here five years without a break and have an income or a relative to sponsor them; owners of property registered at the real estate registry worth at least 50,000 US dollars; and holders of a bank deposit of 50,000 dollars transferred from abroad, tied to the same period.', 'وكمان لـ: أقارب المصريين حتى الدرجة التانية (سنة قابلة للتجديد بكفالتهم)، واللي عدوا 50 سنة وعاشوا هنا 5 سنين متصلة ولهم مورد عيش أو كفيل قريب، وملاك عقار مسجل في الشهر العقاري بقيمة 50 ألف دولار على الأقل، وأصحاب وديعة بنكية 50 ألف دولار محولة من الخارج ومربوطة بنفس المدة.'],
    ['three-year', 'Three-year residence, renewable, can be given, among others, to: foreign husbands of Egyptian women; people with a Ministry of Labour work permit for the same period; foreigners receiving a monthly pension from the social insurance authority; owners of registered property worth at least 100,000 dollars; holders of a 100,000-dollar deposit transferred from abroad; and their spouses and children.', 'الإقامة الثلاثية (3 سنين قابلة للتجديد) من ضمن اللي ممكن ياخدوها: الأجانب أزواج المصريات، واللي معاهم ترخيص عمل من وزارة العمل بنفس المدة، واللي بياخدوا معاش شهري من التأمينات، وملاك عقار مسجل بقيمة 100 ألف دولار على الأقل، وأصحاب وديعة 100 ألف دولار محولة من الخارج، وزوجاتهم وأولادهم.'],
    ['five-year', 'Five-year residence, renewable, can be given, among others, to: foreign investors and their families; Egyptians who lost their nationality by taking another; children of an Egyptian mother; wives and widows of Egyptians; and owners of registered property worth at least 200,000 dollars, with their families.', 'الإقامة الخماسية (5 سنين قابلة للتجديد) من ضمن اللي ممكن ياخدوها: المستثمرين الأجانب وأسرهم، والمصريين اللي فقدوا جنسيتهم بالتجنس بجنسية تانية، وأبناء الأم المصرية، وزوجات وأرامل المصريين، وملاك عقار مسجل بقيمة 200 ألف دولار على الأقل وأسرهم.'],
    ['value', 'The property and deposit amounts above are the least value that counts, in US dollars. They are not fees.', 'مبالغ العقار والوديعة اللي فوق هي أقل قيمة بتتحسب، بالدولار. مش رسوم.'],
    ['property-money', 'For residence through property, show that the purchase money came from abroad in dollars or another free currency and was changed into pounds at an approved bank in Egypt, or a customs declaration that you had the money with you on arrival.', 'للإقامة بالعقار لازم تقدم ما يثبت إن تمن الشراء اتحول من الخارج بالدولار أو عملة حرة واتغير لجنيه في بنك معتمد في مصر، أو إقرار جمركي إنك دخلت الفلوس معاك وانت داخل البلد.'],
    ]), ...steps(workPermitPage, [
      ['work', 'A work permit is separate from residence. It comes from the Ministry of Labour, and the employer applies for it. See the guide on work permits for foreign staff.', 'ترخيص العمل حاجة منفصلة عن الإقامة. بيطلع من وزارة العمل وصاحب الشغل هو اللي بيقدم عليه. شوف دليل ترخيص عمل للأجانب.'],
    ]), ...steps(residenceSections, [
    ['travel', 'With temporary residence not for tourism, you need no return visa if you are away no more than six months or the rest of your residence, whichever is shorter. To be away longer, get a return visa before you leave. It can be valid for at most a year or the rest of your residence, whichever is shorter.', 'بالإقامة المؤقتة لغير السياحة مش محتاج تأشيرة عودة لو غبت مدة ماتزيدش عن 6 شهور أو مدة الإقامة، أيهما أقل. ولو هتغيب أكتر اطلع تأشيرة عودة قبل السفر. وتأشيرة العودة صالحة لحد سنة أو مدة الإقامة، أيهما أقل.'],
    ['newborn', 'A foreign baby born in Egypt: first add the baby to a parent’s passport, or get the baby a passport, at your embassy. Then apply to the residence administration with the Egyptian birth certificate for the first-settlement stamp and residence, so the baby can leave with you.', 'لو الأجنبي جاله مولود في مصر: يضيفه في جواز أحد الوالدين أو يطلعله جواز مستقل من سفارة بلده، وبعدين يقدم لإدارة الإقامة بشهادة الميلاد المصرية لختم أول تسوية ومنحه الإقامة، عشان يقدر يسافر مع والديه.'],
    residenceForm,
    residenceOffices,
  ]), ...residenceContact.steps],
  notEstablished: [L(`The documents for each type of residence. ${residenceContact.ask.en}`, `مستندات كل نوع إقامة. ${residenceContact.ask.ar}`), L('The fee amounts and how long it takes', 'قيمة الرسوم والمدة'), L('Other kinds of residence that the Ministry does not name', 'أنواع إقامة تانية الوزارة مش بتذكرها')],
});

// ——— Work permits for foreigners ———

const permitFee = (id: string, en: string, ar: string, amountEgp: number): Fee => ({ id, label: L(en, ar), amountEgp, sourceId: workPermitPage.id });

export const foreignerWorkPermit = procedure({
  id: 'foreigner-work-permit',
  category: 'work',
  title: L('Work permit for foreign staff', 'ترخيص عمل للأجانب'),
  keywords: {
    en: ['work permit', 'work visa', 'expat work permit', 'labour permit', 'work permit for a new job'],
    ar: ['تصريح عمل', 'ترخيص عمل', 'تصريح عمل للأجانب', 'ترخيص عمل الأجانب', 'تأشيرة عمل', 'تشغيل أجنبي', 'تصريح عمل لشغل جديد'],
  },
  audiences: ['expat'],
  sources: [workPermitPage, residenceSections],
  steps: [
    ...steps(workPermitPage, [
      ['who', 'The employer applies, not the foreigner: a company in Egypt asks the Ministry of Labour’s central administration for employment to approve bringing the foreigner from abroad, or to exempt them from that if they are already in Egypt.', 'صاحب الشغل هو اللي بيقدم، مش الأجنبي: الشركة في مصر بتطلب من الإدارة المركزية للتشغيل في وزارة العمل الموافقة على استقدام الأجنبي من بره، أو إعفاءه من الاستقدام لو هو موجود في مصر.'],
      ['experience', 'The foreigner needs at least three years’ experience in the same field, certified by the foreign ministry of their country or of the country they worked in, authenticated by an Egyptian embassy or by Egypt’s foreign ministry, and translated into Arabic. Some jobs also need the professional union’s approval (actors and musicians, engineers, doctors).', 'الأجنبي محتاج خبرة 3 سنين على الأقل في نفس المجال، معتمدة من خارجية بلده أو البلد اللي اشتغل فيه، وموثقة من السفارة المصرية أو مصدق عليها من الخارجية المصرية، ومترجمة للعربي. وبعض المهن محتاجة موافقة النقابة (المهن التمثيلية والموسيقية، المهندسين، الأطباء).'],
      ['company', 'The company hands in its own papers, among them the commercial register, tax card, social insurance form 2 and the list of its workers, and foreigners may be no more than 10% of its workers, counting all branches, except in special cases.', 'الشركة بتقدم أوراقها، منها السجل التجاري والبطاقة الضريبية واستمارة 2 تأمينات وكشف العمالة، ونسبة الأجانب ماتزيدش عن 10% من العاملين ولو تعددت الفروع، إلا في حالات خاصة.'],
      ['assistants', 'The company names two Egyptian assistants whose qualifications fit the foreigner’s, and the foreigner must train them.', 'الشركة بتحدد 2 مساعدين مصريين مؤهلاتهم تناسب الأجنبي، والأجنبي ملزم بتدريبهم.'],
      ['abroad', 'From abroad: after the company’s request, the passports administration is asked about the foreigner and an entry visa for work. The foreigner may not enter until the security approval is out. Within 60 days of arrival, the company hands the original passport to the ministry, or the request lapses.', 'لو الأجنبي بره: بعد طلب الشركة بيتخاطب الجوازات للاستعلام ومنح تأشيرة دخول للعمل، والأجنبي مايدخلش إلا بعد صدور الموافقة الأمنية. وخلال 60 يوم من دخوله الشركة لازم تقدم أصل جوازه للوزارة، وإلا الطلب يعتبر كأن لم يكن.'],
      ['in-egypt', 'Already in Egypt: the company asks for an exemption from bringing them from abroad, with the original passport, and pays the exemption fee besides the year’s permit fee.', 'لو الأجنبي جوه مصر: الشركة بتطلب الإعفاء من الاستقدام ومعاها أصل الجواز، وبتدفع رسم الإعفاء غير رسم السنة.'],
      ['permit', 'After approval, the company’s representative goes to its labour directorate (or an investment or petroleum office) with forms 1 and 2, the security inquiry form, the original approval letter, six 4×6 photos, the original passport, and the fee paid electronically.', 'بعد الموافقة مندوب الشركة بيروح المديرية التابعة لها (أو مكتب الاستثمار أو البترول) ومعاه نموذج 1 ونموذج 2 تراخيص ونموذج الاستعلام الأمني وأصل خطاب الموافقة و6 صور 4×6 وأصل الجواز، والرسم بيتدفع إلكترونيًا.'],
      ['hiv', 'The foreigner also needs a certificate that they are free of HIV from a Ministry of Health laboratory or a government hospital. People married to Egyptians and their children, foreigners who have not left Egypt in ten years, and those who left only for Hajj do not need it.', 'وكمان شهادة خلو من الإيدز من معامل وزارة الصحة أو مستشفى حكومي. ومعفيين منها: المتزوجين من مصريين وأولادهم، والأجانب اللي ماخرجوش من مصر 10 سنين، واللي خرجوا للحج بس.'],
      ['receipt', 'The receipt (form 4) counts as a temporary work permit until the security approval comes. Then the permit card is issued.', 'الإيصال (نموذج 4) بيعتبر ترخيص عمل مؤقت لحد ما الموافقة الأمنية توصل، وبعدها بتطلع بطاقة الترخيص.'],
      ['renew', 'The second and third years are renewed at the labour directorate or its offices. From the fourth year, the company applies to the ministry’s head office.', 'التجديد للسنة التانية والتالتة من المديرية أو مكاتبها. ومن السنة الرابعة الشركة بتقدم للديوان العام للوزارة.'],
      ['exempt', 'Greek, Sudanese, Tunisian, Palestinian and Lebanese nationals pay no permit fee, and Italians after five years of continuous residence.', 'اليونانيين والسودانيين والتونسيين والفلسطينيين واللبنانيين معفيين من رسوم الترخيص، والإيطاليين بعد إقامة متصلة 5 سنين.'],
      ['rises', 'The fee rises every year the permit is renewed, and is higher for workers beyond the company’s 10% share.', 'الرسم بيزيد كل سنة تجديد، وبيكون أعلى للعمالة اللي خارج نسبة الـ10%.'],
    ]),
    ...steps(residenceSections, [
      ['residence', 'Private-sector workers with a Ministry of Labour work permit can be given temporary residence (not for tourism), and so can their spouses and children.', 'العاملين في القطاع الخاص بترخيص عمل من وزارة العمل ممكن ياخدوا إقامة مؤقتة لغير السياحة، وزوجاتهم وأولادهم كمان.'],
      ['separate', 'A work permit is separate from residence. Residence is applied for at the passports administration, and it can be given only if that administration approves.', 'ترخيص العمل منفصل عن الإقامة. الإقامة بتتقدم عليها في الإدارة العامة للجوازات، وبتتمنح لو الإدارة وافقت.'],
    ]),
  ],
  fees: [
    permitFee('year-1', 'Work permit, first year, within the 10% share', 'ترخيص العمل، السنة الأولى، داخل النسبة', 5200),
    permitFee('year-1-over', 'Work permit, first year, beyond the 10% share', 'ترخيص العمل، السنة الأولى، خارج النسبة', 8200),
    permitFee('year-2', 'Work permit, second year, within the share', 'ترخيص العمل، السنة التانية، داخل النسبة', 6200),
    permitFee('year-3', 'Work permit, third year, within the share', 'ترخيص العمل، السنة التالتة، داخل النسبة', 7200),
    permitFee('exemption', 'Exemption from bringing the foreigner from abroad', 'رسم الإعفاء من الاستقدام', 15000),
  ],
  notEstablished: [L('How long it takes', 'المدة'), L('Whether the fees changed after decree 146 of 2019', 'لو الرسوم اتغيرت بعد القرار 146 لسنة 2019'), L('The work permit an Egyptian needs to work abroad, which is a different service', 'تصريح العمل اللي المصري بيحتاجه عشان يشتغل بره، ودي خدمة تانية')],
});

// ——— Commercial register (Digital Egypt portal) ———

const portalPage = (id: string, slug: string, title: Localized, scope: Localized): Source =>
  page(`digital-egypt-${id}`, portal, L(`Digital Egypt: ${title.en}`, `مصر الرقمية: ${title.ar}`), `https://digital.gov.eg/categories/terms/${encodeURIComponent(slug)}`, scope);

const registerTitle = L('Apply to register a sole proprietorship', 'طلب قيد سجل تجاري لمنشأة فردية');
const registerPage = portalPage('commercial-register-individual', 'طلب-قيد-أفراد', registerTitle,
  L('Who can apply online to register a business owned by one person, and the rules for its address and name. It does not establish the fee, the time, or how to register a company.', 'مين يقدر يقدم أونلاين على قيد منشأة فردية، وشروط عنوانها واسمها. المعلومات دي مش بتحدد الرسوم ولا المدة ولا قيد الشركات.'));
const biometricPage = portalPage('commercial-register-biometric', 'طلب-قيد-أفراد-بنظام-البيومتري',
  L('Register a sole proprietorship with face verification', 'طلب قيد أفراد بنظام التحقق البيومتري'),
  L('Registering a sole proprietorship online with a face check, and what happens after applying. It does not establish the fee or the time.', 'قيد منشأة فردية أونلاين بالتحقق من الوش، وإيه اللي بيحصل بعد التقديم. المعلومات دي مش بتحدد الرسوم ولا المدة.'));
const renewTitle = L('Renew an expired commercial register', 'تجديد سجل تجاري منتهي');
const renewPage = portalPage('commercial-register-renew', 'طلب-تجديد-سجل-تجاري', renewTitle,
  L('Who can renew a sole proprietorship’s commercial register online, and when. It does not establish the fee or the time.', 'مين يقدر يجدد سجل تجاري لمنشأة فردية أونلاين وإمتى. المعلومات دي مش بتحدد الرسوم ولا المدة.'));
const nameTitle = L('Reserve a trade name (no-confusion certificate)', 'حجز اسم تجاري (شهادة عدم التباس)');
const namePage = portalPage('trade-name-reservation', 'طلب-حجز-اسم-تجاري', nameTitle,
  L('Reserving a trade name for a company or business, and the rules for names. It does not establish the fee or the time.', 'حجز اسم تجاري لشركة أو منشأة، وقواعد الأسماء. المعلومات دي مش بتحدد الرسوم ولا المدة.'));

const openOnPortal = (title: Localized): [string, string, string] =>
  ['open', `Open the service “${title.en}” on the Digital Egypt portal, accept the terms, then sign in.`, `افتح خدمة «${title.ar}» على بوابة مصر الرقمية، ووافق على الشروط، وبعدين سجّل الدخول.`];
const noSecurityApproval: [string, string, string] = ['activity', 'The business’s activity must not need prior security approval or face any other legal bar.', 'لازم نشاط المنشأة مايكونش محتاج موافقات أمنية مسبقة ولا عليه أي مانع تاني.'];
const portalUnknown = [L('The fee amount', 'قيمة الرسوم'), L('How long it takes', 'المدة')];

export const commercialRegisterIndividual = procedure({
  id: 'commercial-register-individual',
  category: 'work',
  title: registerTitle,
  keywords: {
    en: ['commercial register', 'commercial registration', 'register a business', 'register my business', 'sole proprietorship', 'start a business', 'register a shop', 'open a business'],
    ar: ['سجل تجاري', 'السجل التجاري', 'قيد سجل تجاري', 'منشأة فردية', 'تسجيل نشاط تجاري'],
  },
  audiences: ['egyptian'],
  sources: [registerPage, biometricPage],
  steps: [
    ...steps(registerPage, [
      ['what', 'This lets the owner of a sole proprietorship (a business owned by one person) apply to enter it in the commercial register.', 'الخدمة دي بتخلي صاحب المنشأة الفردية يقدم طلب قيدها في السجل التجاري.'],
      ['who', 'Only the owner can apply, aged 21 or over, with a valid national ID card, using the national ID linked to their portal account.', 'صاحب الشأن بس هو اللي يقدم، وسنه 21 سنة أو أكتر، وبطاقته سارية، وبرقمه القومي المربوط بحسابه على البوابة.'],
      noSecurityApproval,
      ['address', 'For the business address, choose the governorate and the commercial register office shown on your chamber of commerce certificate.', 'في عنوان المنشأة اختار المحافظة والمكتب المثبتين في شهادة الغرفة التجارية.'],
      ['name', 'The trade name must be an original name, not one of the names of God, and not against public order or morals. Write it in Arabic, and in English if you have one.', 'السمة التجارية لازم تكون اسم مبتكر، ومش من أسماء الله الحسنى، وماتخالفش النظام العام أو الآداب، وتتكتب بالعربي وبالإنجليزي لو موجود.'],
      openOnPortal(registerTitle),
      ['documents', 'No required documents are listed for this service.', 'مفيش مستندات مطلوبة مكتوبة للخدمة دي.'],
    ]),
    ...steps(biometricPage, [
      ['face', 'Another route checks your identity by your face: a live photo with your phone’s camera and a liveness test. You must do it yourself. Failing it is not a refusal: you can try again or apply another way.', 'في طريقة تانية بتتحقق من هويتك بوشك: صورة حية بكاميرا الموبايل واختبار حيوية. لازم تعمله بنفسك. ولو مانجحتش ده مش رفض: تقدر تحاول تاني أو تقدم بطريقة تانية.'],
      ['review', 'Applying is not final registration. The office reviews the request, may ask for more papers or corrections, and may refuse it with a reason. You are told the result through the system.', 'التقديم مش قيد نهائي. المكتب بيراجع الطلب، وممكن يطلب مستندات أو تصحيحات، وممكن يرفضه مع ذكر السبب. وبيوصلك الرد على المنظومة.'],
    ]),
  ],
  notEstablished: [...portalUnknown, L('How to register a company (this is for a business owned by one person)', 'إزاي تقيد شركة (ده لمنشأة فردية بس)'), L('How to get a tax card', 'إزاي تطلع بطاقة ضريبية')],
});

export const commercialRegisterRenew = procedure({
  id: 'commercial-register-renew',
  category: 'work',
  title: renewTitle,
  keywords: { en: ['renew commercial register', 'commercial register renewal', 'renew commercial registration', 'expired commercial register'], ar: ['تجديد سجل تجاري', 'تجديد السجل التجاري', 'السجل التجاري منتهي'] },
  audiences: ['egyptian'],
  sources: [renewPage],
  steps: steps(renewPage, [
    ['what', 'This lets you apply to renew an expired commercial register.', 'الخدمة دي بتخليك تطلب تجديد سجل تجاري منتهي.'],
    ['who', 'Only for sole proprietorships, by an owner whose national ID is on the register entry, with a valid ID, using the national ID linked to their portal account.', 'للمنشآت الفردية بس، لصاحب الشأن اللي رقمه القومي مكتوب في صفحة القيد، وبطاقته سارية، وبرقمه القومي المربوط بحسابه على البوابة.'],
    noSecurityApproval,
    ['when', 'Ordinary renewal is open during the first 20 days of the last month the registration is valid.', 'التجديد العادي متاح في أول 20 يوم من آخر شهر في صلاحية القيد.'],
    ['dates', 'Keeping to the renewal dates is your responsibility. A request paid for after working hours is handled the next working day.', 'الالتزام بمواعيد التجديد مسؤوليتك. والطلب اللي بيتدفع بعد مواعيد العمل بيتنفذ يوم العمل اللي بعده.'],
    ['cancel', 'The office can cancel a renewal after it is done if it finds a reason. Then go to the office to fix it.', 'المكتب من حقه يلغي التجديد بعد ما يتم لو لقى سبب. ساعتها روح المكتب وصحح.'],
    openOnPortal(renewTitle),
    ['documents', 'Have ready: your commercial register details; your tax card details.', 'جهّز: بيانات السجل التجاري، وبيانات البطاقة الضريبية.'],
  ]),
  notEstablished: portalUnknown,
});

export const tradeNameReservation = procedure({
  id: 'trade-name-reservation',
  category: 'work',
  title: nameTitle,
  keywords: {
    en: ['trade name', 'reserve a company name', 'company name', 'register a company', 'start a company', 'no confusion certificate', 'business name'],
    ar: ['حجز اسم تجاري', 'اسم تجاري', 'اسم الشركة', 'شهادة عدم التباس', 'تأسيس شركة'],
  },
  audiences: ['egyptian'],
  sources: [namePage],
  steps: steps(namePage, [
    ['what', 'This lets you reserve a trade name and get a no-confusion certificate, for a company or business that exists or is being set up.', 'الخدمة دي بتخليك تحجز اسم تجاري وتاخد شهادة عدم التباس، لشركة أو منشأة قايمة أو تحت التأسيس.'],
    ['who', 'Only the legal representative of the company or business can apply. The name is checked electronically for confusion with others before it is reserved.', 'الممثل القانوني للشركة أو المنشأة بس هو اللي يقدم. والاسم بيتفحص إلكترونيًا إنه مش ملتبس مع غيره قبل ما يتحجز.'],
    ['one-person', 'A one-person company’s name comes from the owner’s name or its activity. A limited liability company’s may come from a partner’s name as written on their ID. A joint stock company’s must come from one of its activities and show that it is a joint stock company.', 'اسم شركة الشخص الواحد بيتشتق من اسم صاحبها أو من النشاط. وذات المسؤولية المحدودة ممكن من اسم أحد الشركاء زي ما هو في إثبات الشخصية. والمساهمة لازم من أحد أنشطتها ويبين إنها شركة مساهمة.'],
    ['arabic', 'The name must be in Arabic. A foreign-language version may sit beside it if it means the same.', 'الاسم لازم يكون بالعربي، وممكن يتكتب جنبه بلغة أجنبية لو بنفس المعنى.'],
    ['banned', 'Names may not break public order or morals, or use religious names, the names of God, or registered or famous trademarks. Words such as academy, institute or school are kept for places that give certificates, and “bank” for banks.', 'ممنوع الأسماء اللي تخالف النظام العام أو الآداب، والأسماء الدينية، وأسماء الله الحسنى، والعلامات التجارية المسجلة أو المشهورة. وكلمات زي أكاديمية ومعهد ومدرسة للجهات اللي بتدي شهادات بس، وكلمة بنك للبنوك بس.'],
    ['review', 'The investment authority reviews the name when the company is set up and may object to it, and the commercial register can cancel the reservation at a later stage if the name turns out to be confusing or against the rules.', 'هيئة الاستثمار بتراجع الاسم وقت طلب التأسيس ومن حقها تعترض، والسجل التجاري يقدر يلغي الحجز في أي مرحلة بعدها لو الاسم طلع ملتبس أو مخالف.'],
    openOnPortal(nameTitle),
    ['documents', 'Have ready: commercial register details; tax card details.', 'جهّز: بيانات السجل التجاري، وبيانات البطاقة الضريبية.'],
  ]),
  notEstablished: [...portalUnknown, L('The other steps to set up a company', 'باقي خطوات تأسيس الشركة')],
});

// ——— Mobile line and home internet (Telecom Egypt) ———

const mobileFaq = page('te-mobile-faq', telecom,
  L('Telecom Egypt: questions and answers on WE mobile lines', 'المصرية للاتصالات: أسئلة متكررة عن خطوط موبايل WE'),
  'https://te.eg/ar/about-te/faq',
  L('Where to buy a WE line, what to show, its price and how long it stays active. It covers this company only, not the other mobile companies.', 'تشتري خط WE منين وتاخد معاك إيه وسعره وصلاحيته. المعلومات دي عن الشركة دي بس، مش باقي شركات المحمول.'));
const ekycFaq = page('te-ekyc-faq', telecom,
  L('Telecom Egypt: questions and answers on digital identity checks (eKYC)', 'المصرية للاتصالات: الأسئلة الشائعة عن التحقق الرقمي (eKYC)'),
  'https://te.eg/ar/personal/ekyc-faqs',
  L('Why a mobile customer’s identity is checked digitally and how. It does not establish how a foreigner without a national ID does it.', 'ليه وإزاي بيتحقق من هوية عميل الموبايل رقميًا. المعلومات دي مش بتحدد الأجنبي اللي معهوش بطاقة رقم قومي بيعمله إزاي.'));
const broadbandFaq = page('te-broadband-faq', telecom,
  L('Telecom Egypt: questions and answers on home internet', 'المصرية للاتصالات: أسئلة متكررة عن الإنترنت الأرضي'),
  'https://te.eg/about-te/faq/fixed-broadband',
  L('The documents for a WE home internet contract, including for foreigners and tenants, and the router price. It does not establish the package prices or other internet companies.', 'مستندات التعاقد على إنترنت WE الأرضي، للأجانب والمستأجرين كمان، وسعر الراوتر. المعلومات دي مش بتحدد أسعار الباقات ولا شركات الإنترنت التانية.'));

export const mobileLineNew = procedure({
  id: 'mobile-line-new',
  category: 'utilities',
  title: L('Get a mobile line (SIM card) from WE', 'خط موبايل جديد (شريحة) من WE'),
  keywords: {
    en: ['sim card', 'sim', 'new sim', 'buy a sim card', 'mobile line', 'phone line', 'new mobile number', 'local number', 'register a sim', 'sim registration', 'ekyc'],
    ar: ['شريحة', 'شريحة موبايل', 'خط موبايل', 'خط جديد', 'رقم موبايل جديد', 'تسجيل الشريحة', 'نقل ملكية خط'],
  },
  audiences: ['egyptian', 'tourist', 'expat'],
  sources: [mobileFaq, ekycFaq],
  steps: [
    ...steps(mobileFaq, [
      ['where', 'You can buy a WE line at any Telecom Egypt branch. Lines cannot be booked in advance at the moment.', 'تقدر تشتري خط WE من أي فرع من فروع المصرية للاتصالات. مفيش حجز مسبق للخطوط حاليًا.'],
      ['documents', 'Egyptians show a valid national ID card. Non-Egyptians show a valid passport.', 'المصريين: بطاقة الرقم القومي سارية. وغير المصريين: جواز السفر ساري.'],
      ['validity', 'With no paid use, the line stays yours for 105 days from activation: 90 days to call and receive, 5 days to receive only, and 10 days stopped. After that it is cancelled for good.', 'لو مفيش استخدام مدفوع، الخط بيفضل بتاعك 105 يوم من التفعيل: 90 يوم إرسال واستقبال، و5 أيام استقبال بس، و10 أيام إيقاف. وبعدها ملكية الخط بتتلغي نهائيًا.'],
      ['stamp', 'A stamp duty of 51 piastres a month is taken from your first top-up.', 'بيتخصم 51 قرش شهريًا (ضريبة دمغة) من أول رصيد تشحنه.'],
      ['transfer', 'To move a line to another person, the old and the new owner both show their ID card to the nearest branch.', 'لنقل ملكية الخط: صاحب الخط القديم والجديد يقدموا بطاقاتهم في أقرب فرع.'],
    ]),
    ...steps(ekycFaq, [
      ['ekyc', 'Mobile companies must check your identity digitally (eKYC) under the telecom regulator’s rules. You enter your details, photograph your national ID card and take a selfie that is matched to it, on your phone with the line’s SIM in it.', 'شركات المحمول ملزمة بالتحقق من هويتك رقميًا (eKYC) حسب لوائح الجهاز القومي لتنظيم الاتصالات. بتدخل بياناتك وتصور بطاقة الرقم القومي وتاخد سيلفي بيتطابق معاها، من موبايلك والشريحة فيه.'],
      ['ekyc-tries', 'It usually takes a few minutes. If it fails you have five attempts in all; make sure the photos are clear and well lit, then call customer service if it still fails.', 'بياخد عادةً دقايق. ولو فشل عندك 5 محاولات، اتأكد إن الصور واضحة والإضاءة كويسة، ولو فضلت المشكلة كلم خدمة العملاء.'],
    ]),
  ],
  fees: [
    { id: 'line', label: L('New WE line, tax included', 'خط WE جديد شامل الضريبة'), amountEgp: 81.23, sourceId: mobileFaq.id },
    { id: 'transfer', label: L('Moving a line to another owner', 'نقل ملكية الخط'), amountEgp: 25, sourceId: mobileFaq.id },
    { id: 'sim-swap', label: L('Replacing the SIM card', 'استبدال الشريحة'), amountEgp: 5, sourceId: mobileFaq.id },
  ],
  notEstablished: [L('What the other mobile companies ask for', 'باقي شركات المحمول بتطلب إيه'), L('How a foreigner without a national ID completes the digital identity check', 'الأجنبي اللي معهوش بطاقة رقم قومي بيعمل التحقق الرقمي إزاي')],
});

export const homeInternetNew = procedure({
  id: 'home-internet-new',
  category: 'utilities',
  title: L('Get home internet from WE', 'التعاقد على إنترنت أرضي من WE'),
  keywords: {
    en: ['home internet', 'internet at home', 'fixed internet', 'broadband', 'adsl', 'wifi at home', 'internet contract', 'router'],
    ar: ['انترنت أرضي', 'نت أرضي', 'انترنت البيت', 'نت البيت', 'نت في البيت', 'واي فاي البيت', 'راوتر', 'اشتراك انترنت'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [broadbandFaq],
  steps: steps(broadbandFaq, [
    ['documents', 'Hand in a copy of the phone line holder’s ID. If the line was inherited, a copy of a direct heir’s ID.', 'صورة تحقيق شخصية صاحب الخط. ولو التليفون ورث: صورة بطاقة وريث مباشر.'],
    ['foreigners', 'Foreign customers hand in a copy of the line holder’s card, a copy of their passport and a copy of the flat’s rental contract.', 'العملاء الأجانب: صورة بطاقة صاحب الخط وصورة جواز السفر وصورة عقد إيجار الشقة.'],
    ['tenants', 'If you rent, hand in a copy of the rental contract and of the ID of the person who signs the contract.', 'لو مستأجر: صورة عقد الإيجار وصورة البطاقة الشخصية للمتعاقد.'],
    ['new-line', 'If the phone line is new, hand in a copy of its contract.', 'لو خط التليفون جديد: صورة من العقد.'],
    ['router', 'The router on offer now is the Premium router: 1,500 pounds in cash, or 50 pounds a month, both before 14% VAT. Holders of National Bank of Egypt or Banque Misr cards can pay over 6 or 12 months without interest.', 'الراوتر المتاح دلوقتي هو PREMIUM: 1500 جنيه كاش أو 50 جنيه اشتراك شهري، الاتنين من غير ضريبة القيمة المضافة 14%. وحاملي كروت البنك الأهلي وبنك مصر يقدروا يقسطوا على 6 أو 12 شهر من غير فوايد.'],
    ['vat', 'Top-ups are charged 14% VAT, so top up a little more than the package price to renew it.', 'ضريبة القيمة المضافة 14% بتتطبق على المبلغ المشحون، فاشحن أكتر من سعر الباقة شوية عشان تتجدد.'],
  ]),
  fees: [
    { id: 'router-cash', label: L('Premium router, cash, before VAT', 'راوتر PREMIUM كاش، من غير الضريبة'), amountEgp: 1500, sourceId: broadbandFaq.id },
    { id: 'router-monthly', label: L('Premium router, monthly, before VAT', 'راوتر PREMIUM اشتراك شهري، من غير الضريبة'), amountEgp: 50, unit: L('a month', 'في الشهر'), sourceId: broadbandFaq.id },
  ],
  notEstablished: [L('The package prices (they change often)', 'أسعار الباقات (بتتغير كتير)'), L('What other internet companies ask for', 'شركات الإنترنت التانية بتطلب إيه')],
});

export const moreTopicProcedures: Procedure[] = [
  drivingLicenceNew, drivingLicenceRenew, touristStayExtension, residenceTypes, foreignerWorkPermit,
  commercialRegisterIndividual, commercialRegisterRenew, tradeNameReservation, mobileLineNew, homeInternetNew,
];
