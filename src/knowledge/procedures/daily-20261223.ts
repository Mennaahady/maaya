import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Daily coverage, 23 December 2026. Four service pages of the Digital Egypt portal (digital.gov.eg, already trusted),
 * read in a browser the same day as a visitor who is not signed in: asking for a replacement of the work registration
 * certificate, checking that a certificate number is genuine, changing the profession written on it, and filing a
 * civil lawsuit as a registered lawyer. None shows a publication date or a fee. The English is a translation of the
 * Arabic.
 *
 * Looked for and not found: the fee for any of these; how long a replacement certificate takes; what happens to a
 * lawsuit after it is filed. The electricity bill calculator and the add-a-meter pages of the portal answered "404 Not
 * Found" today, so nothing was taken from them. The universal health insurance contact platform lists its entry points
 * as links that did not read as text, so it was left out. Registering a lease with the police, complaining about a
 * taxi driver, which hospitals accept foreigners, where to change money and giving blood were not looked for again.
 */
const READ = { checkedAt: '2026-12-23', reviewBy: '2027-01-22', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const portal = L('Digital Egypt portal', 'بوابة مصر الرقمية');
const noFee = L('Whether there is a fee, and how much', 'لو في رسوم وقيمتها كام');

const page = (id: string, title: Localized, slug: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher: portal, url: `https://digital.gov.eg/categories/terms/${encodeURIComponent(slug)}`, scope, publishedDate: null, ...READ });

// ——— Replacement of the work registration certificate ———

const replacementPage = page('digital-egypt-registration-replacement',
  L('Digital Egypt: replacement of the work registration certificate', 'مصر الرقمية: طلب استخراج بدل لشهادة القيد'),
  'استخراج-بدل-لشهادة-القيد',
  L('That a replacement of the work registration certificate can be asked for on the portal, and the papers and conditions it lists. It does not establish a fee, how long it takes, or where to collect it.', 'إن بدل شهادة القيد ممكن يتطلب من البوابة، والمستندات والشروط المكتوبة. المعلومات دي مش بتحدد رسوم ولا المدة ولا فين تستلمها.'));

export const registrationCertificateReplacement = procedure({
  id: 'registration-certificate-replacement',
  category: 'work',
  title: L('Replacement of a lost work registration certificate (kaab amal)', 'بدل شهادة القيد (كعب العمل)'),
  keywords: {
    en: ['replacement work registration certificate', 'lost work registration certificate', 'lost kaab amal', 'replacement kaab amal', 'kaab amal badal', 'badal kaab amal', 'badal shehadet el qaid'],
    ar: ['بدل شهادة القيد', 'بدل شهادة قيد', 'بدل كعب العمل', 'بدل كعب عمل', 'كعب العمل ضاع', 'ضاع كعب العمل', 'شهادة القيد ضاعت'],
  },
  audiences: ['egyptian'],
  sources: [replacementPage],
  steps: steps(replacementPage, [
    ['ask', 'Ask for a replacement of your work registration certificate on the Digital Egypt portal: accept the terms and sign in. No file has to be uploaded.', 'اطلب بدل شهادة القيد من بوابة مصر الرقمية: وافق على الشروط وسجّل دخول. مفيش ملفات مطلوب ترفعها.'],
    ['bring', 'Have ready your national ID card, your insurance number and the original of your qualification, to be looked at. A foreign qualification needs an equivalence from the Supreme Council of Universities, and a qualification from an Egyptian university must be in Arabic.', 'جهّز بطاقة الرقم القومي والرقم التأميني وأصل المؤهل الدراسي للاطلاع. المؤهل من بره مصر محتاج معادلة علمية من المجلس الأعلى للجامعات، والمؤهل من جامعة مصرية لازم يكون بالعربي.'],
    ['disability', 'If you have a disability, add your valid integrated services card.', 'لو عندك إعاقة، زوّد بطاقة الخدمات المتكاملة السارية.'],
    ['technical', 'For a technical trade, add the same papers plus your driving licence if you are a driver. A trade that needs a skill-level certificate also needs a valid certificate and a valid practice card.', 'للمهنة الفنية، زوّد نفس المستندات ومعاها رخصة القيادة لو سواق. والمهنة اللي ليها قياس مستوى مهارة محتاجة شهادة قياس سارية وكارنيه مزاولة المهنة.'],
    ['age', 'The working age starts at 15, under ministerial decision 2105 of 2021.', 'سن التشغيل يبدأ من 15 سنة، حسب القرار الوزاري 2105 لسنة 2021.'],
  ]),
  notEstablished: [noFee, L('How long it takes', 'المدة'), L('Where to collect the replacement', 'فين تستلم البدل'), L('Whether foreigners can ask for it', 'لو الأجانب يقدروا يطلبوه')],
});

// ——— Checking that a registration certificate is genuine ———

const verifyPage = page('digital-egypt-registration-verify',
  L('Digital Egypt: check that a registration certificate is genuine', 'مصر الرقمية: التحقق من صحة شهادة قيد'),
  'التحقق-من-صحة-شهادة-قيد',
  L('That a certificate can be checked on the portal with its number, with no conditions listed and no documents. It does not establish a fee or what to do if the number is not found.', 'إن شهادة القيد ممكن يتحقق من صحتها من البوابة برقمها، من غير شروط ولا مستندات مكتوبة. المعلومات دي مش بتحدد رسوم ولا تعمل إيه لو الرقم ما اتلقاش.'));

export const registrationCertificateVerify = procedure({
  id: 'registration-certificate-verify',
  category: 'work',
  title: L('Check that a work registration certificate is genuine', 'اتأكد إن شهادة القيد (كعب العمل) سليمة'),
  keywords: {
    en: ['check work registration certificate', 'verify work registration certificate', 'verify kaab amal', 'is my kaab amal real', 'validate registration certificate', 'tahaqoq shehadet el qaid'],
    ar: ['التحقق من شهادة القيد', 'التحقق من صحة شهادة القيد', 'التأكد من شهادة القيد', 'صحة شهادة القيد', 'التحقق من كعب العمل', 'التأكد من كعب العمل'],
  },
  audiences: ['egyptian'],
  sources: [verifyPage],
  steps: steps(verifyPage, [
    ['number', 'With the number of the certificate, anyone can check on the Digital Egypt portal that it is genuine.', 'برقم شهادة القيد، أي حد يقدر يتأكد من صحتها من بوابة مصر الرقمية.'],
    ['how', 'Accept the terms and sign in, then enter the number. No conditions are listed and no documents are needed.', 'وافق على الشروط وسجّل دخول، وبعدين دخّل الرقم. مفيش شروط مكتوبة ولا مستندات مطلوبة.'],
  ]),
  notEstablished: [noFee, L('What to do if the number is not found', 'تعمل إيه لو الرقم ما اتلقاش')],
});

// ——— Changing the profession on the registration certificate ———

const professionPage = page('digital-egypt-registration-profession',
  L('Digital Egypt: change the profession on the registration certificate', 'مصر الرقمية: تغيير المهنة في شهادة القيد'),
  'تغيير-المهنة-في-شهادة-القيد',
  L('The conditions for asking to change the profession written on the work registration certificate. It does not establish a fee, how long it takes, or which professions can be chosen.', 'شروط طلب تغيير المهنة المكتوبة في شهادة القيد. المعلومات دي مش بتحدد رسوم ولا المدة ولا المهن اللي ينفع تختارها.'));

export const registrationCertificateProfession = procedure({
  id: 'registration-certificate-profession',
  category: 'work',
  title: L('Change the profession on your work registration certificate', 'تغيير المهنة في شهادة القيد (كعب العمل)'),
  keywords: {
    en: ['change profession on registration certificate', 'change profession kaab amal', 'change job title kaab amal', 'change occupation work registration', 'taghyeer el mehna', 'taghyeer el mehna kaab amal'],
    ar: ['تغيير المهنة في شهادة القيد', 'تغيير المهنة في كعب العمل', 'تغيير مهنة شهادة القيد', 'تغيير المهنة في كعب عمل', 'تعديل المهنة في شهادة القيد'],
  },
  audiences: ['egyptian'],
  sources: [professionPage],
  steps: steps(professionPage, [
    ['ask', 'Ask on the Digital Egypt portal: accept the terms and sign in. The request is for Egyptians only, with a valid national ID card, and the registration has to be in person.', 'اطلب من بوابة مصر الرقمية: وافق على الشروط وسجّل دخول. الطلب للمصريين بس، ببطاقة رقم قومي سارية، والتسجيل لازم يكون شخصيًا.'],
    ['upload', 'Upload the original of your qualification if you have one, the original of your military service position, your insurance number, and a valid integrated services card if you have a disability.', 'ارفع أصل مؤهلك لو عندك، وأصل موقفك من التجنيد، والرقم التأميني، وبطاقة الخدمات المتكاملة السارية لو عندك إعاقة.'],
    ['different', 'To work in a trade that differs from what you studied, you also need a skill-level certificate and a practice licence.', 'لو عايز تشتغل في مهنة غير تخصصك الدراسي، محتاج كمان شهادة قياس مستوى مهارة وترخيص مزاولة المهنة.'],
    ['inside', 'The certificate must be for work inside Egypt, not for travelling abroad. A qualification from outside Egypt needs an equivalence from the Supreme Council of Universities, and the qualification must be in Arabic.', 'الشهادة لازم تكون للشغل جوه مصر مش للسفر بره. والمؤهل من بره مصر محتاج معادلة علمية من المجلس الأعلى للجامعات، والمؤهل لازم يكون بالعربي.'],
  ]),
  notEstablished: [noFee, L('How long it takes', 'المدة'), L('Which professions can be chosen', 'المهن اللي ينفع تختارها'), L('Whether foreigners can ask for it', 'لو الأجانب يقدروا يطلبوه')],
});

// ——— Filing a civil lawsuit as a lawyer ———

const lawsuitPage = page('digital-egypt-civil-lawsuit',
  L('Digital Egypt: filing a civil lawsuit', 'مصر الرقمية: إقامة دعوى مدنية'),
  'إقامة-دعوى-مدنية',
  L('That a registered lawyer can file a civil lawsuit for other claimants on the portal, the conditions, and the documents. It does not establish a fee, which courts accept it, or how long a case takes.', 'إن المحامي المسجل يقدر يقيم دعوى مدنية بتوكيل عن مدعين من البوابة، والشروط والمستندات. المعلومات دي مش بتحدد رسوم ولا المحاكم اللي بتقبلها ولا مدة القضية.'));

export const civilLawsuitOnline = procedure({
  id: 'civil-lawsuit-online',
  category: 'legal',
  title: L('File a civil lawsuit online (for lawyers)', 'إقامة دعوى مدنية أونلاين (للمحامين)'),
  keywords: {
    en: ['file a civil lawsuit', 'civil lawsuit online', 'file a lawsuit online', 'file a court case online', 'sue someone online', 'e-filing a civil case', 'e2amet da3wa madaneya', 'a2im da3wa madaneya'],
    ar: ['إقامة دعوى مدنية', 'اقامة دعوى مدنية', 'رفع دعوى مدنية', 'رفع قضية مدنية', 'اقيم دعوى مدنية', 'عايز ارفع دعوى مدنية', 'رفع قضية اونلاين'],
  },
  audiences: ['egyptian'],
  sources: [lawsuitPage],
  steps: steps(lawsuitPage, [
    ['what', 'On the Digital Egypt portal, a lawyer can file a civil lawsuit under a power of attorney from other claimants.', 'من بوابة مصر الرقمية، المحامي يقدر يقيم دعوى مدنية بتوكيل عن مدعين تانيين.'],
    ['registered', 'The lawyer must already be registered and activated with the courts on the portal before filing.', 'لازم المحامي يكون مسجل ومفعّل في المحاكم قبل ما يقيم الدعوى.'],
    ['parties', 'The national ID numbers of all parties must be at hand, and the parties who are people must be alive when the lawsuit is filed.', 'لازم الأرقام القومية لأطراف الدعوى تكون متوفرة، والأطراف الأشخاص الطبيعيين لازم يكونوا على قيد الحياة وقت إقامة الدعوى.'],
    ['papers', 'The documents asked for are the powers of attorney, the basis of the claim, and the national ID details of the parties.', 'المستندات المطلوبة هي التوكيلات، وسند الدعوى، وبيانات الرقم القومي للأطراف.'],
    ['sign', 'Accept the terms and sign in to start.', 'وافق على الشروط وسجّل دخول عشان تبدأ.'],
  ]),
  notEstablished: [noFee, L('Which courts accept it', 'المحاكم اللي بتقبلها'), L('How long a case takes', 'القضية بتاخد وقت قد إيه'), L('How a person who is not a lawyer can file', 'إزاي اللي مش محامي يقدر يرفع دعوى')],
});

export const dailyCoverage20261223: Procedure[] = [registrationCertificateReplacement, registrationCertificateVerify, registrationCertificateProfession, civilLawsuitOnline];
