import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Daily coverage, 16 December 2026. Four service pages of the Digital Egypt portal (digital.gov.eg, already trusted),
 * read in a browser the same day as a visitor who is not signed in: asking for your own credit report, drafting a
 * comprehensive power of attorney for banks and general dealings, and looking up your social insurance periods and
 * wages and your last insured period. None shows a publication date or a fee. The English is a translation of the
 * Arabic.
 *
 * Looked for and not found on a readable site of the trusted list: the social insurance authority's list of services
 * (nosi.gov.eg keeps loading and never shows it, as on 14 December), the price of a credit report, how long a power
 * of attorney stays valid and how to cancel one, and how to correct a wrong insured period. Return visas and
 * five-year residence on the passports site are already covered. Registering a lease with the police, complaining
 * about a taxi driver, which hospitals accept foreigners, where to change money and giving blood were not looked for
 * again today.
 */
const READ = { checkedAt: '2026-12-16', reviewBy: '2027-01-15', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, title: Localized, slug: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher: portal, url: `https://digital.gov.eg/categories/terms/${encodeURIComponent(slug)}`, scope, publishedDate: null, ...READ });

const portal = L('Digital Egypt portal', 'بوابة مصر الرقمية');
const noFee = L('Whether there is a fee, and how much', 'لو في رسوم وقيمتها كام');

// ——— Your own credit report (I-Score) ———

const creditReportPage = page('digital-egypt-credit-report',
  L('Digital Egypt: credit report inquiry (I-Score)', 'مصر الرقمية: الاستعلام عن التقرير الائتماني (آي سكور)'),
  'الاستعلام-عن-التقرير-الائتماني',
  L('What a personal credit report holds, who may use it, how long it stays valid, how to object to wrong data and how long a reply takes, the phone number of the Egyptian Credit Bureau, and the one input needed. It does not establish whether there is a fee or where in Cairo the bureau’s office is.', 'التقرير الائتماني فيه إيه، ومين يستخدمه، وصالح قد إيه، وإزاي تعترض على بيانات غلط والرد بياخد قد إيه، ورقم تليفون الشركة المصرية للاستعلام الائتماني، والبيان الوحيد المطلوب. المعلومات دي مش بتحدد لو في رسوم ولا عنوان مقر الشركة في القاهرة.'));

export const creditReport = procedure({
  id: 'credit-report',
  category: 'papers',
  title: L('Get your own credit report (I-Score)', 'استعلم عن تقريرك الائتماني (آي سكور)'),
  keywords: {
    en: ['credit report', 'credit score', 'iscore', 'i-score', 'i score', 'credit history', 'credit bureau', 'el iscore', 'ta2reer e2temany', 'el ta2reer el e2temany'],
    ar: ['التقرير الائتماني', 'تقرير ائتماني', 'الاستعلام الائتماني', 'استعلام ائتماني', 'آي سكور', 'اي سكور', 'ايسكور', 'الأي سكور', 'الايسكور'],
  },
  audiences: ['egyptian'],
  sources: [creditReportPage],
  steps: steps(creditReportPage, [
    ['what', 'A credit report shows your loans and other credit: how many and of what kind, whether you paid each instalment on time, the balance on each, days late and amounts overdue, as reported by the banks and lenders that take part in the Egyptian Credit Bureau (I-Score).', 'التقرير الائتماني بيوضح القروض والتسهيلات اللي عليك: عددها ونوعها، وكنت بتدفع الأقساط في مواعيدها ولا لأ، والرصيد على كل واحدة، وأيام التأخير والمبالغ المتأخرة، حسب اللي البنوك والشركات المشتركة في الشركة المصرية للاستعلام الائتماني (آي سكور) بتبلغ بيه.'],
    ['ask', 'Ask for it on the Digital Egypt portal: accept the terms, sign in, and give your national ID number. No other document is asked for.', 'اطلبه من بوابة مصر الرقمية: وافق على الشروط، وسجّل دخول، ودخّل رقمك القومي. مفيش مستندات تانية مطلوبة.'],
    ['personal', 'The report is for your own use only. You may not hand it to a lender or anyone else, or share or republish what it says.', 'التقرير لاستخدامك الشخصي بس. مينفعش تقدمه لجهة بتدي قروض أو لأي جهة تانية، ولا تشارك أو تنشر اللي فيه.'],
    ['valid', 'It stays valid for 15 days from the day you ask for it. In that time you can print it and look at it again as often as you like.', 'التقرير صالح 15 يوم من يوم ما تطلبه، وفي المدة دي تقدر تطبعه وتستعلم تاني أكتر من مرة.'],
    ['object', 'If something in it is wrong, complain through the bank or company you deal with, using their complaint form and papers that prove your point, while your report is still valid. Or go to an I-Score office in Cairo or Alexandria.', 'لو في بيان غلط، قدّم شكوى من خلال البنك أو الشركة اللي بتتعامل معاها، على نموذج الشكاوى بتاعهم ومعاه المستندات اللي تثبت كلامك، والتقرير لسه صالح. أو روح لأحد مقرات آي سكور في القاهرة أو إسكندرية.'],
    ['reply', 'The bank or company that reported the data checks the complaint and replies within 15 working days.', 'الجهة اللي بلّغت بالبيانات بتفحص الشكوى وبترد خلال 15 يوم عمل.'],
    ['contact', 'For questions, call I-Score on 16262 or write to Contact-us@iscore.com.eg.', 'للاستفسار كلّم آي سكور على 16262 أو ابعت على Contact-us@iscore.com.eg.'],
  ]),
  notEstablished: [noFee, L('The addresses of the I-Score offices in Cairo and Alexandria', 'عناوين مقرات آي سكور في القاهرة وإسكندرية'), L('Whether someone without a national ID can ask for one', 'لو اللي معهوش رقم قومي يقدر يطلبه')],
});

// ——— Comprehensive power of attorney for banks and general dealings ———

const generalPoaPage = page('digital-egypt-general-poa-banks',
  L('Digital Egypt: comprehensive power of attorney (banks and general), for yourself', 'مصر الرقمية: تحرير توكيل رسمي شامل (بنوك-عام) (عن نفسه)'),
  'تحرير-توكيل-رسمي-شامل-بنوك-عام-عن-نفسه',
  L('What a comprehensive power of attorney for banks and general dealings lets the agent do, the conditions for drafting it on the portal, and the national ID details needed. It does not establish the fee, how long it stays valid, or how to cancel it.', 'التوكيل الرسمي الشامل (بنوك-عام) بيخلي الوكيل يعمل إيه، وشروط تحريره من البوابة، وبيانات الرقم القومي المطلوبة. المعلومات دي مش بتحدد الرسوم، ولا التوكيل صالح قد إيه، ولا إزاي يتلغي.'));

export const generalPoaBanks = procedure({
  id: 'general-poa-banks',
  category: 'legal',
  title: L('Comprehensive power of attorney for banks and general dealings', 'توكيل رسمي شامل للبنوك والتعاملات العامة'),
  keywords: {
    en: ['comprehensive power of attorney', 'general power of attorney', 'power of attorney for banks', 'bank power of attorney', 'poa for the bank', 'tawkeel shamel', 'tawkil shamel', 'tawkeel bonok'],
    ar: ['توكيل شامل', 'توكيل رسمي شامل', 'توكيل عام شامل', 'توكيل بنوك', 'توكيل للبنك', 'توكيل للبنوك', 'توكيل بنوك عام', 'توكيل عام رسمي شامل'],
  },
  audiences: ['egyptian'],
  sources: [generalPoaPage],
  steps: steps(generalPoaPage, [
    ['what', 'Made this way, your agent is a lawyer: the power of attorney lets that lawyer carry out legal acts for you and deal for you with banks, to withdraw and deposit, and with all government bodies.', 'بالطريقة دي الوكيل بيكون محامي: التوكيل بيخلي المحامي ده يعمل التصرفات القانونية بالنيابة عنك، ويتعامل مع البنوك في السحب والإيداع، ومع كل الجهات الحكومية.'],
    ['ids', 'The national ID cards of both sides must be valid, and you enter the second side’s national ID number.', 'لازم بطاقة الرقم القومي للطرفين تكون سارية، وبتدخّل الرقم القومي للطرف التاني.'],
    ['who', 'You must be one of the first parties to the document. If you make it out to one or more lawyers, choose only from the options offered.', 'لازم تكون أحد الأطراف الأولى للمحرر. ولو هتعمله لمحامي أو أكتر، التزم بالاختيارات المتاحة.'],
    ['draft', 'Draft it on the Digital Egypt portal: accept the terms and sign in.', 'حرّره من بوابة مصر الرقمية: وافق على الشروط وسجّل دخول.'],
    ['bring', 'You need your own national ID card and the national ID numbers of everyone named in it.', 'محتاج بطاقة الرقم القومي بتاعتك، والأرقام القومية لكل أطراف التوكيل.'],
    ['visit', 'Keep the request number you get, and go to the notary office or branch on the day and time you chose.', 'احتفظ برقم الطلب اللي بتاخده، وروح مكتب أو فرع التوثيق في اليوم والميعاد اللي اخترته.'],
  ]),
  notEstablished: [noFee, L('How long the power of attorney stays valid', 'التوكيل بيفضل ساري قد إيه'), L('How to cancel it', 'إزاي يتلغي'), L('Whether it can be done from outside Egypt', 'لو ينفع يتعمل من بره مصر')],
});

// ——— Your social insurance record ———

const periodsPage = page('digital-egypt-insurance-periods-wages',
  L('Digital Egypt: your social insurance periods and the wage for each', 'مصر الرقمية: الاستعلام عن مدد الاشتراك والأجور الخاصة بكل مدة في التأمين الاجتماعي'),
  'الاستعلام-عن-مدد-الاشتراك-و-الاجور-الخاصة',
  L('That you can look up your social insurance periods and the wage recorded for each, after signing in, with no documents. It does not establish a fee or how to correct a wrong period.', 'إنك تقدر تستعلم عن مدد اشتراكك في التأمين الاجتماعي والأجر المسجل لكل مدة، بعد تسجيل الدخول، ومن غير مستندات. المعلومات دي مش بتحدد رسوم ولا إزاي تصحح مدة غلط.'));

const lastPeriodPage = page('digital-egypt-insurance-last-period',
  L('Digital Egypt: your last insured period', 'مصر الرقمية: الاستعلام عن آخر مدة تأمينية'),
  'الاستعلام-عن-أخر-مدة-تأمينية',
  L('That you can see your last insured period, after signing in, with no documents. It does not establish a fee or what to do if your employer did not insure you.', 'إنك تقدر تشوف آخر مدة تأمينية ليك، بعد تسجيل الدخول، ومن غير مستندات. المعلومات دي مش بتحدد رسوم ولا تعمل إيه لو صاحب الشغل ما أمّنش عليك.'));

export const socialInsuranceRecord = procedure({
  id: 'social-insurance-record',
  category: 'benefits',
  title: L('Check your social insurance periods and wages', 'استعلم عن مدد اشتراكك وأجورك في التأمينات'),
  keywords: {
    en: ['insurance periods', 'insured periods', 'insurance record', 'social insurance record', 'insurance history', 'am i insured', 'insured wage', 'last insurance period', 'modad el eshterak', 'modad eshterak'],
    ar: ['مدد الاشتراك', 'مدد التأمين', 'مدة التأمين', 'آخر مدة تأمينية', 'اخر مدة تأمينية', 'برنت التأمينات', 'برينت التأمينات', 'برنت تأمينات', 'الأجر التأميني', 'أجر الاشتراك', 'متأمن عليا'],
  },
  audiences: ['egyptian'],
  sources: [periodsPage, lastPeriodPage],
  steps: [
    ...steps(periodsPage, [
      ['periods', 'On the Digital Egypt portal you can look up every period you were insured for and the wage recorded for each one. Sign in first. No documents are needed.', 'من بوابة مصر الرقمية تقدر تستعلم عن كل مدد اشتراكك في التأمين الاجتماعي والأجر المسجل لكل مدة. سجّل دخول الأول، ومفيش مستندات مطلوبة.'],
    ]),
    ...steps(lastPeriodPage, [
      ['last', 'You can also see just your last insured period there. Sign in first. No documents are needed.', 'وتقدر كمان تشوف آخر مدة تأمينية ليك بس. سجّل دخول الأول، ومفيش مستندات مطلوبة.'],
    ]),
  ],
  notEstablished: [noFee, L('How to correct a wrong period or wage', 'إزاي تصحح مدة أو أجر غلط'), L('Whether foreign workers can use it', 'لو العمال الأجانب يقدروا يستخدموها')],
});

export const dailyCoverage20261216: Procedure[] = [creditReport, generalPoaBanks, socialInsuranceRecord];
