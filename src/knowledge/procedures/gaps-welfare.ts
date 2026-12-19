import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Schooling for non-Egyptian children, pensions and treatment at state expense, read on 13 December 2026. All
 * sites were already trusted: UNHCR, the social insurance organisation (nosi.gov.eg), and three news sites where
 * no official text was readable. The English is a translation or summary of what was read.
 *
 * Looked for and not found: the Ministry of Education's current document list and fees for non-Egyptian pupils, the
 * documents and claim form for an old-age pension, and an official text of the current conditions for treatment at
 * state expense. UNHCR and the 2023 report of the ministry's decision name different nationalities for government
 * schools, so the two lists are not merged.
 */
const READ = { checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const source = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const youm7 = L('Youm7, a news site', 'اليوم السابع، موقع إخباري');
const elwatan = L('El Watan, a news site', 'الوطن، موقع إخباري');
const elbalad = L('Sada El Balad, a news site', 'صدى البلد، موقع إخباري');
const nosi = L('National Organization for Social Insurance', 'الهيئة القومية للتأمين الاجتماعي');

// ——— A non-Egyptian child in school ———

const unhcrSchool = source('unhcr-egypt-education', L('UNHCR, the United Nations refugee agency', 'المفوضية السامية للأمم المتحدة لشؤون اللاجئين'),
  L('UNHCR Egypt: education', 'المفوضية في مصر: التعليم'),
  'https://help.unhcr.org/egypt/education_ar/',
  L('How refugee and asylum-seeking children join school in Egypt: who gets government school, where to apply, the documents, what to do without them, and grants. It does not cover other foreigners and shows no date.', 'أولاد اللاجئين وطالبي اللجوء بيلتحقوا بالمدرسة في مصر إزاي: مين له مدرسة حكومي، والتقديم فين، والمستندات، ولو مش معاك، والمنح. مش بيغطي باقي الأجانب ومن غير تاريخ.'), null);

const decree = source('youm7-foreign-pupils', youm7,
  L('The ministry’s rules for non-Egyptian pupils in government and private schools', 'وزارة التعليم تحدد ضوابط التحاق الطلاب الوافدين بالمدارس الحكومية والخاصة'),
  'https://www.youm7.com/story/2023/11/28/%D8%A7%D9%84%D8%AF%D9%88%D9%84%D8%A9-%D8%AA%D8%AF%D8%B9%D9%85-%D8%A7%D9%84%D8%B7%D9%84%D8%A7%D8%A8-%D8%A7%D9%84%D9%84%D8%A7%D8%AC%D8%A6%D9%8A%D9%86-%D9%88%D8%B2%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D9%84%D9%8A%D9%85-%D8%AA%D8%AD%D8%AF%D8%AF-%D8%B6%D9%88%D8%A7%D8%A8%D8%B7-%D8%A7%D9%84%D8%AA%D8%AD%D8%A7%D9%82-%D8%A7%D9%84%D8%B7%D9%84%D8%A7%D8%A8/6390394',
  L('A 2023 report of the ministry’s 2014 decision on which non-Egyptian pupils may join government schools. It may have changed since.', 'خبر من 2023 عن قرار الوزارة سنة 2014 بخصوص مين من الوافدين ينفع يدخل مدارس حكومي. ممكن يكون اتغير من وقتها.'), '2023-11-28');

const admission = source('youm7-first-primary-2027', youm7,
  L('Applications open for first primary, school year 2026/2027', 'وزارة التعليم تفتح باب التقدم لأولى ابتدائي'),
  'https://www.youm7.com/story/2026/5/29/%D9%88%D8%B2%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D9%84%D9%8A%D9%85-%D8%AA%D9%81%D8%AA%D8%AD-%D8%A8%D8%A7%D8%A8-%D8%A7%D9%84%D8%AA%D9%82%D8%AF%D9%85-%D9%84%D8%A3%D9%88%D9%84%D9%89-%D8%A7%D8%A8%D8%AA%D8%AF%D8%A7%D8%A6%D9%89-%D9%84%D8%B9%D8%A7%D9%85-2027-%D8%A3%D9%88%D9%84/7431696',
  L('Where the parent of a non-Egyptian child files the papers for kindergarten and first primary.', 'ولي أمر الطالب الوافد بيقدم ورق رياض الأطفال وأولى ابتدائي فين.'), '2026-05-29');

export const schoolForeignChild = procedure({
  id: 'school-foreign-child',
  category: 'education',
  title: L('Enrol a non-Egyptian child in school', 'التقديم في المدرسة لطفل مش مصري'),
  keywords: {
    en: ['enrol my child in school', 'enrol my kids', 'enroll my child', 'non egyptian child school', 'refugee school', 'public school for refugees', 'wafedeen', 'madrasa'],
    ar: ['طالب وافد', 'الوافدين', 'مدرسة للأجانب', 'أولاد اللاجئين في المدارس', 'مدرسة واحنا أجانب'],
  },
  audiences: ['expat'],
  sources: [unhcrSchool, decree, admission],
  steps: [
    ...steps(admission, [
      ['where-young', 'For kindergarten and first primary, a non-Egyptian child’s parent hands the papers to the educational administration. The administration reviews them and tells schools who is accepted.', 'في رياض الأطفال وأولى ابتدائي، ولي أمر الطالب الوافد بيقدم الورق للإدارة التعليمية. الإدارة بتراجعه وتبلغ المدارس بالمقبولين.'],
    ]),
    ...steps(decree, [
      ['private-first', 'Under the ministry’s 2014 decision, non-Egyptian pupils generally join private schools, on the same age and score conditions as Egyptians.', 'حسب قرار الوزارة سنة 2014، الطالب الوافد بيلتحق في الأصل بالمدارس الخاصة، بنفس شروط السن والمجموع بتاعة المصريين.'],
      ['government-exceptions', 'Government schools are open to some groups as an exception, among them Sudanese, Jordanian, Libyan and Saudi pupils, children of accredited political refugees, and pupils whose administration has no private school.', 'المدارس الحكومية متاحة لبعض الفئات استثناءً، منهم الطلاب السودانيين والأردنيين والليبيين والسعوديين، وأولاد اللاجئين السياسيين المعتمدين، واللي مفيش في إدارتهم التعليمية مدرسة خاصة.'],
    ]),
    ...steps(unhcrSchool, [
      ['refugees', 'Sudanese, South Sudanese, Yemeni and Syrian refugees and asylum seekers can use government schools on the same footing as Egyptians. Other nationalities do not have this yet.', 'اللاجئين وطالبي اللجوء السودانيين وجنوب السودانيين واليمنيين والسوريين ليهم التعليم الحكومي زي المصريين. باقي الجنسيات لسه لأ.'],
      ['office', 'Apply at the student affairs office of the educational administration where you live.', 'قدم في مكتب شؤون الطلاب بالإدارة التعليمية اللي تبع سكنك.'],
      ['documents', 'Bring a valid residence permit and a recognised school certificate from before arriving in Egypt, no older than two years.', 'هات تصريح إقامة ساري وشهادة مدرسية معترف بها من قبل ما توصلوا مصر، مش أقدم من سنتين.'],
      ['placement', 'With no certificate, the child takes the Ministry’s placement test, which is free. A residence permit is still asked for.', 'لو مفيش شهادة، الطفل بيمتحن تحديد مستوى في الوزارة، وهو مجاني. الإقامة لسه مطلوبة.'],
      ['no-residence', 'Registered with UNHCR but with no residence permit: get a stamped letter from the school saying there is a place, have the educational administration stamp it, get a number from Passports and Immigration in Abbasiya showing when residence can be expected, then take it with your UNHCR card and the letter to the ministry to ask for an exception.', 'لو مسجل في المفوضية ومعندكش إقامة: هات خطاب مختوم من المدرسة إن فيه مكان، واختمه من الإدارة التعليمية، وخد من الجوازات في العباسية رقم يبين ميعاد الإقامة المتوقع، وروح بيه وبكارت المفوضية والخطاب للوزارة تطلب استثناء.'],
      ['never-studied', 'A child who never went to school can join first primary up to age nine, depending on nationality. Older children do a literacy course first, then study from home.', 'الطفل اللي ما دخلش مدرسة قبل كده ممكن يدخل أولى ابتدائي لحد سن تسعة حسب جنسيته. الأكبر من كده بياخد محو أمية الأول وبعدين منازل.'],
      ['grants', 'UNHCR gives education grants to registered school-age refugees through Catholic Relief Services, with the conditions announced each June.', 'المفوضية بتقدم منح تعليمية للاجئين المسجلين في سن المدرسة عن طريق هيئة الإغاثة الكاثوليكية، والشروط بتتعلن في يونيو من كل سنة.'],
    ]),
  ],
  notEstablished: [L('The ministry’s current list of documents for non-Egyptian pupils', 'قائمة المستندات الحالية للطلاب الوافدين في الوزارة'), L('The school fees a non-Egyptian pays', 'مصاريف المدرسة للطالب الوافد')],
});

// ——— Survivors’ pension ———

const survivors = source('nosi-survivors-pension', nosi,
  L('Paying the pension of those entitled after a death', 'صرف معاش المستحقين للوفاة'),
  'https://www.nosi.gov.eg/ar/Services/Pages/Info/%D8%B5%D8%B1%D9%81-%D9%85%D8%B9%D8%A7%D8%B4-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D8%AD%D9%82%D9%8A%D9%86-%D9%84%D9%84%D9%88%D9%81%D8%A7%D8%A9.aspx',
  L('Who can draw the pension after an insured person or pensioner dies, the conditions for each, where to claim and the documents.', 'مين يستحق المعاش بعد وفاة المؤمن عليه أو صاحب المعاش، وشروط كل واحد، وتقدم فين، والمستندات.'), null);

const law = source('nosi-law-148-2019', nosi,
  L('Social insurance and pensions law 148 of 2019', 'قانون التأمينات الاجتماعية والمعاشات رقم 148 لسنة 2019'),
  'https://www.nosi.gov.eg/ar/Lists/NOSILibrary/2-12-2019%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D9%82%D8%A7%D9%86%D9%88%D9%86%20%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF.pdf',
  L('The retirement age, the contribution period, the deadline to claim and how long payment takes, as printed in 2019. Later changes were not checked.', 'سن المعاش، ومدة الاشتراك، ومهلة تقديم الطلب، والصرف بياخد قد إيه، حسب النسخة المطبوعة سنة 2019. التعديلات اللي بعدها ما اتراجعتش.'), null);

export const pensionSurvivors = procedure({
  id: 'pension-survivors',
  category: 'benefits',
  title: L('Claim a relative’s pension (survivors’ pension)', 'صرف معاش حد متوفي للورثة المستحقين'),
  keywords: {
    en: ['survivors pension', 'widow pension', 'deceased pension', 'inherit a pension', 'ma3ash el wareth'],
    ar: ['معاش الوفاة', 'معاش المتوفي', 'معاش أرملة', 'معاش الأرملة', 'ابويا اتوفى معاشه', 'نصرف معاشه', 'معاش الأيتام'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [survivors, law],
  steps: [
    ...steps(survivors, [
      ['who', 'Those who can be entitled: the widow or widower, sons, daughters, parents, brothers and sisters, if they meet the conditions on the date of death. It is paid from the first of the month of death.', 'المستحقين: الأرملة أو الزوج، والأبناء والبنات، والوالدين، والإخوة والأخوات، لو الشروط متوفرة يوم الوفاة. بيتصرف من أول شهر الوفاة.'],
      ['spouse', 'A widow’s marriage must be documented, or proven by a final ruling, or by a sharia declaration where such marriages are customarily not documented. A widower must also not be married to someone else on the day she died.', 'الأرملة لازم جوازها يكون موثق أو ثابت بحكم نهائي، أو بإعلام شرعي في الحالات اللي العادة فيها إن الجواز مش بيتوثق. والزوج الأرمل كمان مايكونش متجوز واحدة تانية يوم وفاتها.'],
      ['children', 'A son is entitled under 21; longer if he is a student under 26 who does not work, a graduate who has not started working and is under 26 (under 24 with a lower qualification), or unable to earn. A daughter is entitled if she is not married. Parents are entitled with no conditions.', 'الابن يستحق لو أقل من 21 سنة، وأكتر من كده لو طالب ما بيشتغلش وأقل من 26، أو خريج لسه ما اشتغلش وأقل من 26 (وأقل من 24 لو مؤهله أقل من الليسانس)، أو عاجز عن الكسب. البنت تستحق لو مش متجوزة. الوالدين يستحقوا من غير شروط.'],
      ['apply', 'Go to your social insurance region office and file the claim on form 28.', 'روح منطقة التأمينات وقدم طلب صرف الحقوق التأمينية على نموذج 28.'],
      ['documents', 'Bring: the death certificate; national ID copies of those entitled who have one, and birth certificates for those with no insurance number; a school or university statement or qualification for children over 21; and a statement of any other pension.', 'هات: شهادة الوفاة، وصور بطاقات المستحقين، وشهادات ميلاد اللي ملهمش رقم تأميني، وبيان قيد أو مؤهل للأبناء فوق 21 سنة، وبيان بأي معاش تاني.'],
      ['working', 'If someone entitled was working on the date of death, add their pay statement.', 'لو حد من المستحقين كان شغال يوم الوفاة، ضيف بيان أجره.'],
    ]),
    ...steps(law, [
      ['deadline', 'Claim within five years. A later claim is paid from the month you ask, plus the five years before.', 'قدم خلال خمس سنين. لو بعد كده بيتصرف من شهر الطلب وخمس سنين قبله.'],
      ['time', 'The law gives four weeks to settle and pay once the request is complete with all its documents.', 'القانون بيدي أربع أسابيع للصرف من وقت ما الطلب يكون كامل بكل مستنداته.'],
    ]),
  ],
  notEstablished: [L('Any fee for the claim', 'لو فيه رسوم على الطلب')],
});

// ——— Old-age pension ———

const retiring = source('elwatan-retirement-steps', elwatan,
  L('Steps for private-sector employees to get a pension at retirement age', 'خطوات الحصول على المعاش بعد الوصول للسن القانونية'),
  'https://www.elwatannews.com/news/details/7391863',
  L('What happens at the end of service for a private-sector employee: form 6 and where it goes.', 'اللي بيحصل عند انتهاء الخدمة في القطاع الخاص: استمارة 6 وبتروح فين.'), '2024-06-20');

export const pensionOldAge = procedure({
  id: 'pension-old-age',
  category: 'benefits',
  title: L('Claim your old-age pension', 'صرف معاش الشيخوخة'),
  keywords: {
    en: ['old age pension', 'retirement pension', 'claim my pension', 'when i retire', 'retiring', 'ma3ash'],
    ar: ['معاش الشيخوخة', 'المعاش المبكر', 'سن المعاش', 'طلعت على المعاش', 'اصرف معاشي'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [law, retiring],
  steps: [
    ...steps(law, [
      ['age', 'The law sets the old-age age at 60 for some groups of insured people and 65 for others, rising in steps to 65 for all from July 2040.', 'القانون محدد سن الشيخوخة 60 سنة لبعض فئات المؤمن عليهم و65 لفئات تانية، وبيزيد تدريجيًا لحد 65 للكل من يوليو 2040.'],
      ['contributions', 'You need at least 180 months of actual contributions, which is 15 years.', 'لازم مدة اشتراك فعلية 180 شهر على الأقل، يعني 15 سنة.'],
    ]),
    ...steps(retiring, [
      ['form-6', 'In the private sector, the end of service is recorded on form 6, handed to the social insurance office within a week. Keep your copy.', 'في القطاع الخاص، انتهاء الخدمة بيتسجل على استمارة 6 وبتتسلم لمكتب التأمينات خلال أسبوع. احتفظ بنسختك.'],
    ]),
    ...steps(law, [
      ['deadline', 'Claim within five years. A later claim is paid from the month you ask, plus the five years before.', 'قدم خلال خمس سنين. لو بعد كده بيتصرف من شهر الطلب وخمس سنين قبله.'],
      ['time', 'The law gives four weeks to settle and pay once the request is complete with all its documents.', 'القانون بيدي أربع أسابيع للصرف من وقت ما الطلب يكون كامل بكل مستنداته.'],
    ]).map(step => ({ ...step, id: `claim-${step.id}` })),
  ],
  notEstablished: [L('Which documents and form the old-age claim needs', 'طلب معاش الشيخوخة محتاج مستندات ونموذج إيه'), L('Which retirement age applies to your kind of work', 'سن المعاش اللي بينطبق على نوع شغلك')],
});

// ——— Treatment at state expense ———

const stateQuestions = source('elwatan-state-treatment', elwatan,
  L('Questions and answers on treatment at state expense', 'س و ج: العلاج على نفقة الدولة والمستندات المطلوبة'),
  'https://www.elwatannews.com/news/details/7774976',
  L('Who may get treatment at state expense, where to apply and the papers, as reported from the health ministry.', 'مين يستحق العلاج على نفقة الدولة، وتقدم فين، والورق، نقلًا عن وزارة الصحة.'), '2025-01-08');

const stateNow = source('elbalad-state-treatment', elbalad,
  L('Treatment at state expense in 2026: steps and conditions', 'العلاج على نفقة الدولة 2026: خطوات استخراج القرارات والشروط'),
  'https://elbalad.news/7172160',
  L('The conditions, the usual waiting time and the hotline.', 'الشروط، ومدة الرد المعتادة، والخط الساخن.'), '2026-11-08');

export const stateTreatment = procedure({
  id: 'state-treatment',
  category: 'benefits',
  title: L('Get treatment at state expense', 'العلاج على نفقة الدولة'),
  keywords: {
    en: ['treatment at state expense', 'state funded treatment', 'free treatment government', 'cannot afford treatment', '3elag 3ala nafa2et el dawla'],
    ar: ['نفقة الدولة', 'علاج على نفقة الدولة', 'قرار علاج', 'علاج مجاني'],
  },
  audiences: ['egyptian'],
  sources: [stateQuestions, stateNow],
  steps: [
    ...steps(stateQuestions, [
      ['who', 'It is for Egyptian patients with no health insurance, public or private.', 'للمرضى المصريين اللي معندهمش تأمين صحي، حكومي أو خاص.'],
      ['where', 'Go to the nearest public or university hospital.', 'روح أقرب مستشفى حكومي أو جامعي.'],
      ['documents', 'Bring: a stamped report from a three-doctor committee with the diagnosis and treatment plan, supporting tests no older than three months, and a copy of your national ID and your insurance status.', 'هات: تقرير لجنة ثلاثية مختوم فيه التشخيص وخطة العلاج، والأبحاث الدالة على التشخيص بحيث ما يعديش عليها تلات شهور، وصورة البطاقة والموقف من التأمين الصحي.'],
      ['hand-in', 'Hand the papers to the hospital’s state-expense department, which sends them on. You do not take them to the medical councils, and the councils see the patient only if the letter asks for it.', 'سلم الورق لقسم العلاج على نفقة الدولة في المستشفى وهو بيبعته. متوديش الورق للمجالس الطبية، والمجالس مش بتناظر المريض إلا لو الخطاب طلب كده.'],
    ]),
    ...steps(stateNow, [
      ['reply', 'A reply has been reported to take no more than about a week.', 'الرد اتنشر إنه بياخد مدة ما تزيدش عن أسبوع تقريبًا.'],
      ['hotline', 'The hotline is 105.', 'الخط الساخن 105.'],
    ]),
  ],
  notEstablished: [L('An official text of the current conditions', 'نص رسمي بالشروط الحالية'), L('Anything the patient pays', 'لو المريض بيدفع حاجة')],
});

export const gapsWelfareProcedures: Procedure[] = [schoolForeignChild, pensionSurvivors, pensionOldAge, stateTreatment];
