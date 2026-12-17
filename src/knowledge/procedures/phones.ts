import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Registering a mobile phone brought from abroad and paying its taxes and fees. Asked about by people living in
 * Egypt whose phone stopped working on an Egyptian SIM. Two sources, both read on 11 December 2026:
 * - the joint notice of the Customs Authority and the telecom regulator of 20 January 2026 (customs.gov.eg, already
 *   trusted), which ended the one-phone exemption for passengers from noon on 21 January 2026;
 * - the questions on the regulator's Telephony app site (telephony.gov.eg), which the founder added to the trusted
 *   list on 11 December 2026. It shows no date.
 * The English is a translation of the Arabic. Neither source states the fee: the app shows it for each phone.
 */
const READ = { checkedAt: '2026-12-11', reviewBy: '2027-01-10', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const source = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const customs = L('Egyptian Customs Authority and the National Telecom Regulatory Authority', 'مصلحة الجمارك المصرية والجهاز القومي لتنظيم الاتصالات');
const regulator = L('National Telecom Regulatory Authority, Telephony app', 'الجهاز القومي لتنظيم الاتصالات، تطبيق تليفوني');

const notice = source('customs-phone-exemption-end', customs,
  L('End of the exemption for mobile phones brought by passengers', 'انتهاء فترة الإعفاء الاستثنائي لأجهزة الهاتف المحمول الواردة بصحبة راكب'),
  'https://customs.gov.eg/Home/NewsDetail/161',
  L('The end of the one-phone exemption on 21 January 2026, who stays exempt, the 90 days to pay, and the ways to pay. It does not give the fee.', 'انتهاء إعفاء الموبايل الواحد يوم 21 يناير 2026، ومين لسه معفي، ومهلة الـ90 يوم، وطرق الدفع. مش بيحدد قيمة الرسوم.'),
  '2026-01-20');

const telephony = source('telephony-questions', regulator,
  L('Telephony app: common questions', 'تطبيق تليفوني: الأسئلة الشائعة'),
  'https://www.telephony.gov.eg/',
  L('How to register a phone and pay its fees in the Telephony app or in cash, the exemptions for Egyptians abroad and tourists, and how to get help. It does not give the fee.', 'إزاي تسجل الموبايل وتدفع رسومه من تطبيق تليفوني أو كاش، وإعفاءات المصريين في الخارج والسياح، وإزاي تتواصل معاهم. مش بيحدد قيمة الرسوم.'),
  null);

export const phoneRegistration = procedure({
  id: 'phone-registration',
  category: 'customs',
  title: L('Register a phone from abroad and pay its fees', 'تسجيل موبايل جاي من بره ودفع رسومه'),
  keywords: {
    en: ['phone registration', 'register phone', 'register my phone', 'imported phone', 'phone from abroad', 'phone blocked', 'phone stopped working', 'imei', 'telephony app', 'phone customs', 'phone fees'],
    ar: ['تسجيل الموبايل', 'تسجيل التليفون', 'رسوم الموبايل', 'جمارك الموبايل', 'موبايل من بره', 'تليفوني', 'الموبايل اتقفل', 'الموبايل وقف', 'ايمي'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [notice, telephony],
  steps: [
    ...steps(notice, [
      ['exemption-ended', 'Since noon on 21 January 2026, a mobile phone brought from abroad by a passenger is no longer exempt: its taxes and fees are due once it works on an Egyptian SIM. Phones exempted before that day are not charged.', 'من الساعة 12 الضهر يوم 21 يناير 2026 الموبايل اللي جاي من بره مع راكب مبقاش معفي: ضرايبه ورسومه بتتدفع لما يشتغل بشريحة مصرية. الأجهزة اللي اتعفت قبل اليوم ده مش هتدفع حاجة.'],
      ['ninety-days', 'You have up to 90 days from the day the phone is first used on an Egyptian SIM to register it and pay, before the regulator takes any action on it.', 'قدامك لحد 90 يوم من أول يوم الموبايل اشتغل فيه بشريحة مصرية تسجله وتدفع، قبل ما يتاخد أي إجراء عليه.'],
    ]),
    ...steps(telephony, [
      ['no-customs', 'You do not register or pay at customs: you can leave the airport with a phone for personal use and register and pay later, within the 90 days.', 'التسجيل والدفع مش في الجمارك: تقدر تخرج من المطار بموبايل للاستعمال الشخصي وتسجله وتدفع بعدين خلال الـ90 يوم.'],
      ['app', 'Download the Telephony app (تليفوني) from Google Play or the App Store and enter the phone’s identity numbers (IMEI). The app shows the fee due, if any.', 'نزّل تطبيق تليفوني من Google Play أو App Store ودخّل الأرقام التعريفية للموبايل (IMEI). التطبيق بيظهرلك الرسوم المستحقة لو فيه.'],
      ['pay-online', 'Pay in the app with a credit, debit or Meeza card, or a bank or mobile operator e-wallet.', 'ادفع من التطبيق بكارت ائتمان أو خصم مباشر أو كارت ميزة، أو محفظة إلكترونية من بنك أو شركة اتصالات.'],
      ['pay-cash', 'Or pay in cash: get a payment code from the app and pay it at an approved collection company, such as Khadamaty, Aman, Bee, e-Masary or Damen, and keep the receipt.', 'أو ادفع كاش: طلّع كود السداد من التطبيق وادفعه في شركة تحصيل معتمدة زي خدماتي أو أمان أو بي أو إي مساري أو ضامن، وخد إيصال.'],
      ['reactivated', 'A phone that was stopped works again straight away once the payment goes through.', 'الموبايل اللي اتوقف بيرجع يشتغل على طول أول ما الدفع يتم.'],
      ['tourists', 'A foreign tourist using a foreign SIM pays nothing. A tourist using an Egyptian tourist SIM gets 90 days without fees on each visit.', 'السائح الأجنبي اللي بيستخدم شريحة أجنبية مش بيدفع حاجة. ولو استخدم شريحة مصرية مخصصة للسياح بياخد 90 يوم من غير رسوم في كل زيارة.'],
      ['egyptians-abroad', 'Egyptians living abroad get up to 90 days for their personal phones on each visit, more than once a year, by contacting the Telephony customer service.', 'المصريين المقيمين بره بياخدوا إعفاء لموبايلاتهم الشخصية لحد 90 يوم في كل زيارة، أكتر من مرة في السنة، عن طريق التواصل مع خدمة عملاء تليفوني.'],
      ['local', 'Phones made in Egypt pay no customs fees.', 'الموبايلات المصنوعة في مصر مفيش عليها رسوم جمركية.'],
      ['help', 'For help: hotline 15380, WhatsApp on 01033151553, 01152118155, 01200038580 or 01501592166, or contactus@telephony.gov.eg.', 'للمساعدة: الخط الساخن 15380، أو واتساب على 01033151553 أو 01152118155 أو 01200038580 أو 01501592166، أو contactus@telephony.gov.eg.'],
    ]),
  ],
  notEstablished: [
    L('How much the fee is: the app shows it for each phone', 'قيمة الرسوم: التطبيق بيظهرها لكل موبايل'),
    L('Whether you can pay in instalments yet', 'لو التقسيط متاح دلوقتي ولا لأ'),
  ],
});

export const phoneProcedures: Procedure[] = [phoneRegistration];
