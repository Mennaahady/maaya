import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Daily coverage, 15 December 2026. Three service sections of the National Organization for Social Insurance
 * (nosi.gov.eg, already trusted), read in a browser the same day: unemployment compensation, pay during maternity
 * leave for a private sector worker, and reporting a work injury. None shows a publication date or a fee. The English
 * is a translation of the Arabic.
 *
 * Looked for and not found on a readable site of the trusted list: the conditions for giving blood and the address
 * and hours of a blood transfusion centre (the Health Ministry's section on national blood transfusion services
 * describes the network but gives neither, and the State Information Service news story on the 2025 blood donation
 * campaign now answers with "page not found"), the reasons in articles 90 to 92 of the social insurance law that
 * lower, cancel or stop unemployment compensation, how long maternity leave lasts, and how much is paid during a
 * work injury. Registering a lease with the police, complaining about a taxi driver, which hospitals accept
 * foreigners and where to change money were not looked for again today.
 */
const READ = { checkedAt: '2026-12-15', reviewBy: '2027-01-14', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const nosi = L('National Organization for Social Insurance', 'الهيئة القومية للتأمين الاجتماعي');
const nosiInfo = 'https://www.nosi.gov.eg/ar/Services/Pages/Info/';

// ——— Unemployment compensation ———

const unemployment = page('nosi-unemployment-compensation', nosi,
  L('Claiming unemployment compensation', 'طلب صرف تعويض البطالة'),
  `${nosiInfo}UnEmplomentCompensation.aspx`,
  L('Who gets unemployment compensation, for how long, what share of the last insured wage, the conditions, and the forms and deadlines to claim it. It does not establish which reasons for losing a job lower the rate to 40% or stop the payments, or where to collect them.', 'مين يستحق تعويض البطالة، ولمدة قد إيه، ونسبته من أجر الاشتراك الأخير، والشروط، والنماذج والمواعيد عشان تطلبه. المعلومات دي مش بتحدد أسباب انتهاء الخدمة اللي بتخلي النسبة 40% أو بتوقف الصرف، ولا بتصرف منين.'));

export const unemploymentBenefit = procedure({
  id: 'unemployment-benefit',
  category: 'benefits',
  title: L('Unemployment compensation from social insurance after losing your job', 'تعويض البطالة من التأمينات بعد ما شغلك يخلص'),
  keywords: {
    en: ['unemployment', 'unemployment benefit', 'unemployment compensation', 'unemployment pay', 'jobless pay', 'laid off', 'fired from my job', 'ta3wid bata2a', 'ta3weed el bata2a', 'et-rafadt'],
    ar: ['تعويض البطالة', 'تعويض بطالة', 'البطالة', 'بطالة', 'اترفدت', 'رفدوني', 'اتفصلت من الشغل', 'استغنوا عني', 'سجل المتعطلين', 'متعطل عن العمل', 'نموذج 29 تأمينات'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [unemployment],
  steps: steps(unemployment, [
    ['what', 'Insured workers in the public and private sectors get unemployment compensation from the eighth day after their job or contract ends.', 'المؤمن عليهم في القطاع العام والقطاع الخاص بيستحقوا تعويض بطالة من اليوم التامن بعد انتهاء الخدمة أو عقد العمل.'],
    ['how-long', 'It is paid until the day before you start work again, for at most 12 weeks, or up to 28 weeks the first time you are out of work if you have been insured for more than 36 months.', 'بيتصرف لحد اليوم اللي قبل ما ترجع تشتغل، وأقصى مدة 12 أسبوع، أو 28 أسبوع لو دي أول مرة تتعطل ومدة اشتراكك في التأمين أكتر من 36 شهر.'],
    ['how-much', 'You get a share of your last insured wage: 75% for the first four weeks, 65% for the next four, 55% for the four after that, and 45% for the rest.', 'بتاخد نسبة من أجر الاشتراك الأخير: 75% أول 4 أسابيع، و65% التانية، و55% التالتة، و45% لباقي الأسابيع.'],
    ['training', 'It is also paid during vocational training that the labour office decides on.', 'وبيتصرف كمان أثناء التدريب المهني اللي القوى العاملة بتقرره.'],
    ['conditions', 'You must not have resigned, and leaving work without notice counts as resigning. You must have been insured for at least a year, with the last six months before losing the job unbroken.', 'لازم ما تكونش استقلت، والانقطاع عن الشغل بيتحسب زي الاستقالة. ولازم تكون مشترك في التأمين سنة على الأقل، منها آخر 6 شهور قبل التعطل متصلة.'],
    ['excluded', 'You do not get it if your job ended because of a final conviction for a crime against honour, trust or public morals, or for using a false identity or forged papers.', 'مش هتستحقه لو خدمتك انتهت بسبب حكم نهائي في جناية أو جنحة مخلة بالشرف أو الأمانة أو الآداب العامة، أو بسبب انتحال شخصية أو تقديم شهادات أو ورق مزور.'],
    ['lower-rate', 'For some reasons of ending a job set out in the social insurance law, the compensation is 40% of the last insured wage.', 'في أسباب معينة لانتهاء الخدمة محددة في قانون التأمينات، التعويض بيكون 40% من أجر الاشتراك الأخير.'],
    ['register', 'In your first week out of work, take a copy of form 6 to the labour office to register as unemployed and get a registration certificate. Keep going to that office on the dates it sets.', 'في أول أسبوع من تعطلك، روح بصورة استمارة 6 للقوى العاملة عشان تتقيد في سجل المتعطلين وتاخد شهادة قيد. وفضل تروح هناك في المواعيد اللي بيحددوها.'],
    ['claim', 'By the end of your second week out of work, hand the social insurance organisation a claim on form 29, with the copy of form 6 and the registration certificate.', 'قبل آخر الأسبوع التاني من تعطلك، قدّم للتأمينات طلب على نموذج 29، ومعاه صورة استمارة 6 وشهادة القيد.'],
    ['card', 'If you qualify, the organisation gives you a payment card on form 30 before the first payment is due.', 'لو مستحق، التأمينات بتديك بطاقة صرف التعويض على نموذج 30 قبل ميعاد صرف أول دفعة.'],
    ['dispute', 'If form 6 shows you refused to sign it or disputed why your job ended, the organisation sends the dispute to the labour office and tells you by registered letter. The payment follows the labour office’s view.', 'لو استمارة 6 بتقول إنك رفضت توقّع عليها أو اعترضت على سبب انتهاء الخدمة، التأمينات بتحوّل الخلاف للقوى العاملة وبتبلغك بجواب مسجل بعلم الوصول، والتعويض بيتصرف حسب رأي القوى العاملة.'],
    ['tell', 'If you start any work, trade or business, or become entitled to a pension, tell the organisation and the labour office.', 'لو اشتغلت أي شغل أو مهنة أو حرفة أو نشاط، أو بقيت تستحق معاش، بلّغ التأمينات والقوى العاملة.'],
  ]),
  notEstablished: [L('Which reasons for losing a job lower the rate to 40%', 'أسباب انتهاء الخدمة اللي بتخلي النسبة 40%'), L('What stops or cancels the payments', 'إيه اللي بيوقف أو بيسقط الصرف'), L('Where to collect the payments', 'الصرف بيبقى منين')],
});

// ——— Pay during maternity leave ———

const maternity = page('nosi-maternity-pay', nosi,
  L('Wage compensation for a private sector worker on maternity leave', 'تعويض الأجر المستحق للمؤمن عليه بالقطاع الخاص عن إجازة الوضع'),
  `${nosiInfo}CompPayInsPriSecMaternity.aspx`,
  L('How much social insurance pays an insured private sector worker during pregnancy and maternity leave, the condition, how many times, and how to claim it. It does not establish how long the leave lasts or how long payment takes.', 'التأمينات بتدفع قد إيه للمؤمن عليها في القطاع الخاص أثناء إجازة الحمل والوضع، والشرط، وكام مرة، وإزاي تطلبه. المعلومات دي مش بتحدد مدة الإجازة، ولا الصرف بياخد قد إيه.'));

export const maternityLeavePay = procedure({
  id: 'maternity-leave-pay',
  category: 'benefits',
  title: L('Pay from social insurance during maternity leave (private sector)', 'تعويض الأجر من التأمينات عن إجازة الوضع (القطاع الخاص)'),
  keywords: {
    en: ['maternity leave', 'maternity pay', 'maternity leave pay', 'maternity benefit', 'pregnant', 'pregnancy leave', 'agazet el wad3', 'ta3wid agazet wad3'],
    ar: ['اجازة الوضع', 'إجازة الوضع', 'اجازة وضع', 'تعويض اجازة الوضع', 'تعويض الأجر عن اجازة الوضع', 'اجر اجازة الوضع', 'اجازة الولادة', 'إجازة الولادة', 'اجازة الحمل', 'حامل'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [maternity],
  steps: steps(maternity, [
    ['what', 'An insured woman gets compensation equal to 75% of her insured wage for the pregnancy and maternity leave set by the child law or the labour law.', 'المؤمن عليها بتاخد تعويض عن الأجر قيمته 75% من أجر الاشتراك عن مدة إجازة الحمل والوضع اللي في قانون الطفل أو قانون العمل.'],
    ['condition', 'She must have been insured for at least 10 months. It is paid three times at most over her whole insured working life.', 'لازم مدة اشتراكها في التأمين ما تقلش عن 10 شهور، وبيتصرف 3 مرات بس طول مدة التأمين عليها.'],
    ['claim', 'Fill in the claim for wage compensation during maternity leave, have your employer approve it, and make an original and two copies.', 'اكتبي طلب صرف تعويض الأجر عن إجازة الوضع، وخلّي صاحب الشغل يعتمده، واعملي منه أصل وصورتين.'],
    ['papers', 'Attach the child’s birth document and the leave decision approved by your employer. You do not need to go to the medical committees.', 'ضيفي مستند ميلاد الطفل وقرار الإجازة معتمد من جهة الشغل، ومن غير ما تروحي اللجان الطبية.'],
    ['where', 'Hand the claim and its papers to the social insurance office that covers your work. The office pays the 75%.', 'سلّمي الطلب ومرفقاته لفرع التأمينات المختص، وهو اللي بيصرف الـ 75%.'],
  ]),
  notEstablished: [L('How long maternity leave lasts', 'مدة إجازة الوضع'), L('How long payment takes', 'الصرف بياخد قد إيه'), L('The rules for workers in government jobs', 'القواعد للي شغالين في الحكومة')],
});

// ——— Reporting a work injury ———

const injury = page('nosi-work-injury', nosi,
  L('Notifying the fund of a work injury and sending the papers', 'إخطار الصندوق بإصابة العمل وموافاته بالمستندات اللازمة'),
  `${nosiInfo}%D8%A5%D8%AE%D8%B7%D8%A7%D8%B1-%D8%A7%D9%84%D8%B5%D9%86%D8%AF%D9%88%D9%82-%D8%A8%D8%A5%D8%B5%D8%A7%D8%A8%D8%A9-%D8%A7%D9%84%D8%B9%D9%85%D9%84-%D9%88%D9%85%D9%88%D8%A7%D9%81%D8%A7%D8%AA%D9%87-%D8%A8%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA-%D8%A7%D9%84%D9%84%D8%A7%D8%B2%D9%85%D8%A9.aspx`,
  L('Who reports a work injury to social insurance, what counts as one, and the papers for an accident at work, on the road, abroad, or from overwork. It does not establish how much is paid during the injury, where it is treated, or any deadline other than reporting at once.', 'مين بيبلغ التأمينات بإصابة العمل، وإيه اللي بيتحسب إصابة عمل، والورق المطلوب لحادثة في الشغل أو في الطريق أو برة مصر أو من الإجهاد. المعلومات دي مش بتحدد التعويض أثناء الإصابة، ولا العلاج بيبقى فين، ولا أي ميعاد غير إن الإبلاغ يبقى فورًا.'));

export const workInjuryReport = procedure({
  id: 'work-injury-report',
  category: 'benefits',
  title: L('Report a work injury to social insurance', 'إبلاغ التأمينات بإصابة العمل'),
  keywords: {
    en: ['work injury', 'injured at work', 'injury at work', 'hurt at work', 'occupational disease', 'esabet 3amal', 'et3awart fel shoghl'],
    ar: ['اصابة عمل', 'إصابة عمل', 'اصابة العمل', 'إصابة العمل', 'اتصبت في الشغل', 'اتعورت في الشغل', 'مرض مهني', 'امراض مهنية', 'اخطار اصابة عمل'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [injury],
  steps: steps(injury, [
    ['who', 'Your employer must report every injury among its workers to social insurance as soon as it happens. If it does not, you, someone you appoint, or those entitled after you may report it.', 'صاحب الشغل لازم يبلغ التأمينات بأي إصابة تحصل لعماله أول ما تحصل. لو ما بلّغش، تقدر تبلغ إنت أو اللي توكله أو المستحقين عنك.'],
    ['kinds', 'A work injury is an occupational disease on the law’s list, an accident during or because of work, an injury from strain or overwork, or an accident on your way to or from work.', 'إصابة العمل هي مرض مهني من الجدول اللي في القانون، أو حادثة أثناء الشغل أو بسببه، أو إصابة من الإجهاد أو الإرهاق في الشغل، أو حادثة وإنت رايح الشغل أو راجع منه.'],
    ['where', 'The employer completes the injury papers and hands them to the social insurance office that holds your file.', 'جهة الشغل بتكمّل ورق الإصابة وتسلّمه لمنطقة التأمينات اللي ملفك تابع لها.'],
    ['at-work', 'For an accident at work: the injury notice on the official form, stamped. A police report if it happened outside the workplace, or the employer’s own inquiry if it happened inside, with the date and time, your statement if you can give one, and any witnesses.', 'لحادثة في الشغل: إخطار وقوع الإصابة على النموذج الرسمي معتمد ومختوم. ومحضر شرطة لو الإصابة حصلت برة مكان الشغل، أو محضر تحقيق إداري من جهة الشغل لو حصلت جواه، وفيه التاريخ والساعة وأقوالك لو حالتك تسمح وأقوال الشهود لو فيه.'],
    ['medical', 'Add the first medical report from the Health Insurance Organisation showing the date and time of your first hospital visit, and any medical report written right after the injury.', 'وضيف التقرير الطبي الأولي من الهيئة العامة للتأمين الصحي وفيه ساعة وتاريخ أول زيارة للمستشفى، وأي تقرير طبي اتكتب بعد الإصابة على طول لو موجود.'],
    ['road', 'For an accident on the road: the same papers, an approved statement of your usual route to and from work, and the assignment order if you were on a work errand.', 'لحادثة طريق: نفس الورق، ومعاه تقرير إداري معتمد بالطريق الطبيعي بتاعك من وإلى الشغل، وقرار التكليف لو كنت رايح مأمورية شغل.'],
    ['abroad', 'For an injury abroad: the injury notice, and an inquiry report by an official body in Arabic or officially translated, attested by the Egyptian embassy or consulate and the Ministry of Foreign Affairs.', 'لإصابة برة مصر: إخطار وقوع الإصابة، ومحضر تحقيق من جهة رسمية بالعربي أو مترجم ترجمة رسمية، ومصدّق من السفارة أو القنصلية المصرية ومعتمد من وزارة الخارجية.'],
    ['overwork', 'For an injury from overwork: the injury notice, a description of your job and when you started, a statement of any extra work you were given and when, and your medical file and sick leave.', 'لإصابة من الإجهاد أو الإرهاق: إخطار وقوع الإصابة، وبيان بطبيعة شغلك وتاريخ بدايته، وبيان بأي شغل إضافي اتكلفت بيه وإمتى، وملفك الطبي وإجازاتك المرضية.'],
  ]),
  notEstablished: [L('How much is paid while you are injured', 'التعويض أثناء الإصابة كام'), L('Where a work injury is treated', 'إصابة العمل بتتعالج فين'), L('Whether every worker is covered', 'كل العمال متغطيين ولا لأ')],
});

export const dailyCoverage20261215: Procedure[] = [unemploymentBenefit, maternityLeavePay, workInjuryReport];
