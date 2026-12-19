import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Daily coverage, 14 December 2026. Three service sections of the Ministry of Social Solidarity (moss.gov.eg,
 * already trusted) and two consumer protection sections of the Central Bank of Egypt (cbe.org.eg, already trusted),
 * read in a browser the same day. The ministry's sections show no publication date. The Central Bank sections say
 * they were last updated on 23 March 2023. No fee is stated for any of the three services. The English is a
 * translation of the Arabic.
 *
 * Looked for and not found on a readable site of the trusted list: the amounts Takaful and Karama pays each month,
 * the amount of each kind of exceptional aid, how long a Takaful and Karama application takes, the social insurance
 * authority's own page on unemployment benefit (its list of services did not load), the Health Ministry's schedule
 * of child vaccinations, and the steps to have a birth certificate attested or translated at the Health Ministry
 * (that section links only to forms kept on drive.google.com, which is not on the trusted list).
 */
const READ = { checkedAt: '2026-12-14', reviewBy: '2027-01-13', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const moss = L('Ministry of Social Solidarity', 'وزارة التضامن الاجتماعي');
const cbe = L('Central Bank of Egypt, consumer protection', 'البنك المركزي المصري، حماية حقوق العملاء');

// ——— Takaful and Karama cash support ———

const takaful = page('moss-takaful-karama', moss,
  L('Conditional support programme (Takaful and Karama)', 'برنامج الدعم النقدي المشروط (تكافل وكرامة)'),
  'https://www.moss.gov.eg/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%A7%D9%84%D8%AD%D9%85%D8%A7%D9%8A%D8%A9-%D8%A7%D9%84%D8%A7%D8%AC%D8%AA%D9%85%D8%A7%D8%B9%D9%8A%D8%A9/%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D8%AC-%D8%A7%D9%84%D8%AF%D8%B9%D9%85-%D8%A7%D9%84%D9%86%D9%82%D8%AF%D9%8A-%D8%A7%D9%84%D9%85%D8%B4%D8%B1%D9%88%D8%B7-%D8%AA%D9%83%D8%A7%D9%81%D9%84-%D9%88%D9%83%D8%B1%D8%A7%D9%85%D8%A9-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D8%A9-%D9%84%D9%84%D8%AF%D8%B9%D9%85-%D8%A7%D9%84%D9%86%D9%82%D8%AF%D9%8A/',
  L('Who the monthly support is for, the conditions for Takaful and for Karama, where to apply and the documents. It does not establish how much is paid, how long a decision takes, or whether people who are not Egyptian can apply.', 'الدعم النقدي الشهري لمين، وشروط تكافل وشروط كرامة، والتقديم فين، والمستندات. المعلومات دي مش بتحدد المبلغ اللي بيتصرف، ولا القرار بياخد قد إيه، ولا غير المصريين يقدروا يقدموا ولا لأ.'));

const takafulHelp = page('moss-takaful-karama-inquiries', moss,
  L('Inquiries and complaints for Takaful and Karama', 'للإستعلام وتلقى شكاوى برنامج تكافل وكرامة'),
  'https://www.moss.gov.eg/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D9%84%D9%84%D8%A5%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D9%88%D8%AA%D9%84%D9%82%D9%89-%D8%B4%D9%83%D8%A7%D9%88%D9%89-%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D8%AC-%D8%AA%D9%83%D8%A7%D9%81%D9%84-%D9%88%D9%83%D8%B1%D8%A7%D9%85%D8%A9/',
  L('The programme’s hotline and complaints email. It does not establish the hotline’s hours.', 'الخط الساخن للبرنامج وإيميل الشكاوى. المعلومات دي مش بتحدد مواعيد الخط الساخن.'));

export const takafulKarama = procedure({
  id: 'takaful-karama',
  category: 'benefits',
  title: L('Monthly support payments from Takaful and Karama', 'الدعم النقدي الشهري من تكافل وكرامة'),
  keywords: {
    en: ['takaful and karama', 'takaful karama', 'takaful', 'karama card', 'takaful w karama', 'takaful we karama', 'ma3ash takaful', 'kart karama'],
    ar: ['تكافل وكرامة', 'تكافل و كرامة', 'تكافل', 'كارت كرامة', 'معاش تكافل', 'معاش تكافل وكرامة', 'معاش كرامة', 'شروط كرامة', 'شروط تكافل', 'شروط تكافل وكرامة', 'الدعم النقدي', 'دعم نقدي', 'الدعم النقدي المشروط', 'مساعدة شهرية من التضامن'],
  },
  audiences: ['egyptian'],
  sources: [takaful, takafulHelp],
  steps: [
    ...steps(takaful, [
      ['what', 'Takaful and Karama is a monthly support payment from the Ministry of Social Solidarity for families and people in need, decided after a social worker’s field visit and the programme’s eligibility criteria.', 'تكافل وكرامة دعم نقدي شهري من وزارة التضامن للأسر والأفراد الأكثر احتياجًا، وبيتحدد بعد بحث اجتماعي ميداني وحسب معايير الاستحقاق.'],
      ['takaful-who', 'Takaful is for families: a family that depends on others, the family of someone in prison or of a conscript, a family abandoned by its provider, or a poor family of husband, wife and children.', 'تكافل للأسر: الأسرة المعالة، وأسرة النزيل في مراكز الإصلاح أو أسرة المجند، والأسرة اللي عائلها سابها، والأسرة الفقيرة (زوج وزوجة وأولاد).'],
      ['takaful-children', 'A Takaful family needs at least one child under 18. Children over 6 must be at school and attend at least 80% of school days. Those aged 18 to 26 must be in higher or university education and pass each year.', 'أسرة تكافل لازم يكون فيها طفل واحد على الأقل أقل من 18 سنة. الأطفال فوق 6 سنين لازم يكونوا في المدرسة ويحضروا 80% على الأقل من أيام الدراسة، ومن 18 لـ 26 سنة يكونوا في تعليم فوق المتوسط أو جامعي وينجحوا كل سنة.'],
      ['karama-who', 'Karama is for individuals: a person with a disability or a chronic illness that stops them working, an older person, an orphan, an unmarried woman, and some veteran artists and athletes.', 'كرامة للأفراد: الشخص ذو الإعاقة أو المريض بمرض مزمن يمنعه من الشغل، والمسن، واليتيم، والأنثى غير المتزوجة، وقدامى الفنانين والرياضيين اللي تنطبق عليهم الشروط.'],
      ['karama-medical', 'For Karama, a disability must be 50% or more and keep you from regular work, and a chronic illness must stop you working, each proven by the computerised medical commission.', 'في كرامة، الإعاقة لازم تكون 50% أو أكتر وتمنعك من الشغل المنتظم، والمرض المزمن لازم يمنعك من الشغل، والاتنين بيتثبتوا بشهادة من القومسيون الطبي المميكن.'],
      ['not-eligible', 'The family must be below the poverty line. You do not qualify if the head of the family or the wife gets a pension, has regular work, or runs a business, with an estimated family income of EGP 1,800 a month or more.', 'الأسرة لازم تكون تحت خط الفقر. مش هتستحق لو رب الأسرة أو الزوجة بياخد معاش أو شغال شغل منتظم أو صاحب مشروع أو مهنة حرة، والدخل التقديري للأسرة 1800 جنيه في الشهر أو أكتر.'],
      ['property', 'Owning land or property other than your home, a tuk-tuk, a tractor, some cars, or livestock above set limits also rules you out.', 'كمان امتلاك أرض أو عقار غير السكن، أو توكتوك أو جرار أو عربيات معينة، أو مواشي فوق حدود معينة بيمنع الاستحقاق.'],
      ['private-school', 'For Takaful, so does a child in private education with yearly fees over EGP 5,000 for primary or preparatory, or over EGP 8,000 for secondary or university.', 'وفي تكافل، كمان لو فيه ابن في تعليم خاص بمصاريف سنوية أكتر من 5 آلاف جنيه للابتدائي أو الإعدادي، أو أكتر من 8 آلاف جنيه للثانوي أو الجامعي.'],
      ['where', 'Apply at the social unit for the area where you live.', 'قدّم في الوحدة الاجتماعية التابعة لمحل سكنك.'],
      ['papers', 'Bring copies of valid ID cards at your current address for everyone 18 or over, the marriage or divorce certificate, computerised birth certificates for those under 18, school enrolment for every child aged 6 to 18, university enrolment for students, and a computerised family record.', 'هات صور بطاقات الرقم القومي سارية وعلى العنوان الحالي لكل اللي سنهم 18 أو أكتر، وصورة قسيمة الجواز أو الطلاق، وشهادات ميلاد مميكنة للي أقل من 18، وقيد مدرسي لكل الأطفال من 6 لـ 18 سنة، وقيد جامعي للطلبة، وقيد عائلي مميكن.'],
      ['ration-card', 'Add a copy of your computerised ration card only if you have one. The other papers above are all required.', 'ضيف صورة بطاقة التموين المميكنة بس لو عندك واحدة. باقي الورق اللي فوق كله مطلوب.'],
      ['papers-cases', 'Depending on your case, add the disability code from the medical committees, the spouse’s death certificate for a widow or widower, proof of separation, a guardianship declaration for orphans, or a prison certificate.', 'وحسب حالتك ضيف كود كشف الإعاقة من اللجان الطبية، أو شهادة وفاة الزوج أو الزوجة للأرامل، أو ما يثبت الهجر أو الانفصال، أو إقرار الوصاية للأيتام، أو شهادة السجن.'],
    ]),
    ...steps(takafulHelp, [
      ['hotline', 'For questions or complaints about the programme, call its hotline 19680 or email tk.grievance@moss.gov.eg.', 'للاستفسار أو الشكوى عن البرنامج كلم الخط الساخن 19680 أو ابعت على الإيميل tk.grievance@moss.gov.eg.'],
    ]),
  ],
  notEstablished: [L('How much is paid each month', 'المبلغ اللي بيتصرف كل شهر'), L('How long it takes to get a decision', 'القرار بياخد قد إيه'), L('Whether people who are not Egyptian can apply', 'غير المصريين يقدروا يقدموا ولا لأ')],
});

// ——— Exceptional aid for Takaful and Karama families ———

const exceptional = page('moss-exceptional-aid', moss,
  L('Exceptional aid (support payments administration)', 'المساعدات الاستثنائية (الإدارة العامة للدعم النقدي)'),
  'https://www.moss.gov.eg/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%A7%D9%84%D8%AD%D9%85%D8%A7%D9%8A%D8%A9-%D8%A7%D9%84%D8%A7%D8%AC%D8%AA%D9%85%D8%A7%D8%B9%D9%8A%D8%A9/%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%B9%D8%AF%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%AB%D9%86%D8%A7%D8%A6%D9%8A%D8%A9-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D8%A9-%D9%84%D9%84%D8%AF%D8%B9%D9%85-%D8%A7%D9%84%D9%86%D9%82%D8%AF%D9%8A/',
  L('The one-off aid a Takaful and Karama family can ask for, the deadlines, where to apply and the documents. It does not establish the amount of any aid.', 'المساعدات اللي بتتصرف مرة واحدة لأسر تكافل وكرامة، والمواعيد، والتقديم فين، والمستندات. المعلومات دي مش بتحدد مبلغ أي مساعدة.'));

export const takafulExceptionalAid = procedure({
  id: 'takaful-exceptional-aid',
  category: 'benefits',
  title: L('One-off aid for Takaful and Karama families (funeral, wedding, first birth, school)', 'المساعدات الاستثنائية لأسر تكافل وكرامة (جنازة، جواز، أول ولادة، مدارس)'),
  keywords: {
    en: ['exceptional aid', 'one-off aid', 'one off aid', 'funeral expenses aid', 'funeral aid', 'childbirth aid', 'wedding aid takaful', 'school fees aid', 'mosa3da estesnaeya', 'mosa3dat estesnaeya'],
    ar: ['مساعدة استثنائية', 'مساعدات استثنائية', 'المساعدات الاستثنائية', 'مصاريف الجنازة من التضامن', 'مساعدة جنازة', 'مساعدة الزواج من التضامن', 'مساعدة الولادة', 'مساعدة مصاريف الدراسة', 'مساعدة طارئة من التضامن'],
  },
  audiences: ['egyptian'],
  sources: [exceptional],
  steps: steps(exceptional, [
    ['who', 'Exceptional aid is a one-off payment within a financial year, only for people and families whose Takaful or Karama support is running.', 'المساعدة الاستثنائية دعم نقدي لمرة واحدة في السنة المالية، وبس للأفراد والأسر اللي دعم تكافل أو كرامة بتاعهم ساري.'],
    ['kinds', 'It can cover funeral costs, a wedding (once only), a first birth (once only), urgent treatment for someone without health insurance, a pressing emergency, school costs, or aids and devices for a person with a disability.', 'بتغطي مصاريف الجنازة، أو الجواز (مرة واحدة بس)، أو الولادة لأول مرة بس، أو علاج حالة مرض طارئة لحد مش عليه تأمين صحي، أو حالة طارئة ملحة، أو مصاريف الدراسة، أو أجهزة تعويضية أو أدوات مساعدة لذوي الإعاقة.'],
    ['deadlines', 'For a funeral, a birth or a wedding, apply within two weeks of the death, the birth or the marriage contract.', 'للجنازة أو الولادة أو الجواز، قدّم خلال أسبوعين من الوفاة أو الولادة أو عقد القران.'],
    ['paid-to', 'Funeral aid goes to the remaining family or whoever arranged the burial. Birth aid goes to the mother. Wedding aid goes to the head of the family.', 'مساعدة الجنازة بتتصرف لباقي الأسرة أو اللي عمل إجراءات الدفن، ومساعدة الولادة للأم، ومساعدة الجواز لرب أو ربة الأسرة.'],
    ['emergency', 'A pressing emergency is one the social worker records during a visit, such as getting identity papers for a family member who was never registered.', 'الحالة الطارئة الملحة هي اللي الباحث الاجتماعي بيثبتها في الملف أثناء الزيارة، زي استخراج أوراق ثبوتية لحد من الأسرة ساقط قيد.'],
    ['where', 'Apply at the social unit for the area where you live, with papers that show the need.', 'قدّم الطلب في الوحدة الاجتماعية اللي ساكن في دايرتها، ومعاه الأوراق اللي بتثبت الحاجة للمساعدة.'],
    ['papers', 'Bring a copy of your valid ID at your current address and your ration card if you have one. Add the marriage certificate for a wedding, the child’s birth certificate for a birth, the death certificate for a funeral, school or university enrolment for school costs, or the medical committee’s disability report for illness.', 'هات صورة البطاقة سارية وعلى العنوان الحالي، وصورة بطاقة التموين لو موجودة. وضيف قسيمة الجواز للجواز، أو شهادة ميلاد الطفل للولادة، أو شهادة الوفاة للجنازة، أو القيد المدرسي أو الجامعي لمصاريف الدراسة، أو كشف الإعاقة من اللجان الطبية للمرض.'],
  ]),
  notEstablished: [L('How much each kind of aid pays', 'كل نوع مساعدة بيصرف كام'), L('How long it takes to be paid', 'الصرف بياخد قد إيه')],
});

// ——— Complaining about a bank ———

const complaint = page('cbe-submit-complaint', cbe,
  L('Submitting a complaint', 'تقديم شكوى'),
  'https://www.cbe.org.eg/ar/consumer-protection/submit-a-complaint',
  L('Complaining to your bank first, the time limits for its answer and your objection, and when you can take the complaint to the Central Bank. Last updated 23 March 2023. It does not establish how long the Central Bank takes to answer.', 'الشكوى للبنك الأول، والمدد اللي البنك لازم يرد فيها وتعترض فيها، وإمتى تصعّد الشكوى للبنك المركزي. آخر تحديث 23 مارس 2023. المعلومات دي مش بتحدد البنك المركزي بيرد في قد إيه.'), '2023-03-23');

const rights = page('cbe-know-your-rights', cbe,
  L('Know your rights', 'اعرف حقوقك'),
  'https://www.cbe.org.eg/ar/consumer-protection/know-your-rights',
  L('The customer protection unit in each bank, how to follow a complaint, what to do about fraud or a lost card, and your right to know fees and to copies of what you sign. Last updated 23 March 2023.', 'وحدة حماية حقوق العملاء في كل بنك، وإزاي تتابع الشكوى، وتعمل إيه لو حصل احتيال أو ضاع الكارت، وحقك تعرف المصاريف وتاخد نسخة من اللي بتمضي عليه. آخر تحديث 23 مارس 2023.'), '2023-03-23');

export const bankComplaint = procedure({
  id: 'bank-complaint',
  category: 'help',
  title: L('Complain about a bank, and take it to the Central Bank', 'شكوى ضد بنك، وتصعيدها للبنك المركزي'),
  keywords: {
    en: ['complain about a bank', 'complain about my bank', 'complaint against a bank', 'complaint against my bank', 'bank complaint', 'central bank complaint', 'complain to the central bank', 'bank charged me', 'bank took money', 'took money from my account', 'money taken from my account', 'money missing from my account', 'shakwa bank', 'shakwa lel bank el markazy'],
    ar: ['شكوى ضد البنك', 'شكوى ضد بنك', 'شكوى في البنك', 'شكوى بنك', 'اشتكي البنك', 'اشتكي من البنك', 'شكوى للبنك المركزي', 'شكوى في البنك المركزي', 'حماية حقوق العملاء', 'البنك خصم مني', 'كارت البنك ضاع', 'كارت الفيزا ضاع', 'كارت الفيزا اتسرق'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [complaint, rights],
  steps: [
    ...steps(complaint, [
      ['bank-first', 'Complain to your bank first. You can only take it to the Central Bank after that.', 'اشتكي للبنك بتاعك الأول، وبعد كده بس تقدر تصعّد للبنك المركزي.'],
      ['channels', 'Complain through any of the bank’s channels: its website, a branch, its social media, its call centre, fax or email, or its customer protection unit.', 'قدّم الشكوى من أي قناة من قنوات البنك: موقعه، أو فرع، أو حساباته على السوشيال ميديا، أو خدمة العملاء، أو الفاكس أو الإيميل، أو وحدة حماية حقوق العملاء في البنك.'],
      ['reference', 'The bank must give you a reference number for the complaint within two working days at most. Use it to follow the complaint through any of the bank’s channels.', 'البنك لازم يديك رقم مرجعي للشكوى خلال يومين شغل بالكتير، وتتابع بيه الشكوى من أي قناة من قنوات البنك.'],
      ['answer', 'The bank must answer in writing or electronically within 15 working days, except for complaints about dealings with outside parties, where it must tell you how long it needs.', 'البنك لازم يرد كتابة أو إلكترونيًا خلال 15 يوم شغل، إلا الشكاوى الخاصة بمعاملات مع جهات خارجية، وساعتها لازم يقولك المدة اللي محتاجها.'],
      ['object', 'If you do not accept the answer, tell the bank in writing within 15 working days, with your reasons. If you do not object in that time, you are taken to have accepted it.', 'لو مش موافق على الرد، بلّغ البنك كتابة خلال 15 يوم شغل بالكتير ووضّح الأسباب. لو ما اعترضتش في المدة دي، بيتعتبر إنك قبلت الرد.'],
      ['escalate', 'You can take the complaint to the Central Bank if the bank does not answer within 15 working days, does not answer your objection, or if you do not accept its second answer.', 'تقدر تصعّد الشكوى للبنك المركزي لو البنك ما ردش خلال 15 يوم شغل، أو ما ردش على اعتراضك، أو لو مش موافق على رده التاني.'],
    ]),
    ...steps(rights, [
      ['cbe-where', 'Take it to the Central Bank on its website or at its headquarters.', 'قدّم الشكوى للبنك المركزي على موقعه الإلكتروني أو في المقر الرئيسي.'],
    ]),
    ...steps(complaint, [
      ['cbe-form', 'On the Central Bank’s complaint form you give the date of the complaint to the bank and its reference number. A complaint with a wrong reference number is not accepted. Do not write your card number in the complaint.', 'في نموذج الشكوى بتاع البنك المركزي بتكتب تاريخ الشكوى في البنك ورقمها المرجعي، والشكوى برقم مرجعي غلط مش بتتقبل. ما تكتبش رقم الكارت بتاعك في الشكوى.'],
    ]),
    ...steps(rights, [
      ['fraud', 'If there is fraud or theft on your account, or you lose any bank card, go to the nearest branch of your bank at once or call its call centre, so it can act.', 'لو حصل احتيال أو سرقة لحسابك، أو ضاع منك أي كارت بنكي، روح فورًا لأقرب فرع للبنك أو كلم خدمة العملاء بتاعته عشان ياخد الإجراءات.'],
      ['rights', 'You have the right to know the interest rates and every fee before you take a product, to a copy of anything you sign, and to get back documents from an application that was refused.', 'من حقك تعرف أسعار الفايدة وكل المصاريف والعمولات قبل ما تاخد أي منتج، وتاخد نسخة من أي مستند مضيت عليه، وترجّع أي مستند قدمته واترفض.'],
    ]),
  ],
  notEstablished: [L('How long the Central Bank takes to answer', 'البنك المركزي بيرد في قد إيه'), L('The Central Bank’s phone number for complaints', 'رقم تليفون البنك المركزي للشكاوى')],
});

export const dailyCoverage20261214: Procedure[] = [takafulKarama, takafulExceptionalAid, bankComplaint];
