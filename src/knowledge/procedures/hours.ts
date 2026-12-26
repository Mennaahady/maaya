import { L, steps } from './ministries';
import type { Procedure, Source, Step } from './types';

/**
 * Opening hours, by place. Each place lists the services that send people there; its steps are added at the end of
 * each of those services. Official pages rarely give hours, so the founder chose (11 December 2026): an official page
 * where there is one, otherwise what most news reports agree on, credited to a trusted news site. The reports read for
 * each place are listed in docs/SOURCE_READING.md.
 */
type Place = {
  sources: Source[];
  steps: Step[];
  procedureIds: string[];
  /** Words for asking about the place's hours, each set given to one service only so that searches do not tie. */
  hoursWords: { procedureId: string; en: string[]; ar: string[] }[];
};

const READ_HOURS = { checkedAt: '2026-12-11', reviewBy: '2027-01-10', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

// ——— Traffic units ———
// Five reports disagree on the times (8–4, 8–3 with an evening shift 4–8, 9–5). All agree units close on Friday.

const elwatanTrafficHours: Source = {
  id: 'elwatan-traffic-unit-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('Working hours of traffic units in all governorates: morning and evening', 'مواعيد عمل فروع المرور في جميع المحافظات.. «صباحية ومسائية»'),
  url: 'https://www.elwatannews.com/news/details/6362536',
  scope: L('That traffic units work morning and evening shifts and close on Friday and public holidays, citing a Ministry of Interior statement. It does not establish one set of times for every unit.', 'إن وحدات المرور بتشتغل فترة صباحية ومسائية وبتقفل الجمعة والإجازات الرسمية، نقلًا عن بيان لوزارة الداخلية. المعلومات دي مش بتحدد مواعيد واحدة لكل الوحدات.'),
  publishedDate: '2022-11-28',
  ...READ_HOURS,
};

const elbaladTrafficRamadan: Source = {
  id: 'elbalad-traffic-unit-ramadan-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('Traffic unit hours in Ramadan 2025', 'مواعيد عمل وحدات المرور خلال شهر رمضان 2025'),
  url: 'https://www.elbalad.news/6490461',
  scope: L('Traffic unit hours in Ramadan 2025. It does not establish the hours in another Ramadan.', 'مواعيد وحدات المرور في رمضان 2025. المعلومات دي مش بتحدد المواعيد في رمضان تاني.'),
  publishedDate: '2025-02-21',
  ...READ_HOURS,
};

const trafficUnits: Place = {
  sources: [elwatanTrafficHours, elbaladTrafficRamadan],
  steps: [
    ...steps(elwatanTrafficHours, [
      ['hours-traffic', 'Opening hours: traffic units are closed on Friday and on public holidays. A 2023 news report gave 8 a.m. to 3 p.m., Saturday to Thursday, and an evening shift from 4 to 8 p.m.; check with your unit before you go.', 'المواعيد: وحدات المرور بتقفل يوم الجمعة والإجازات الرسمية. خبر من 2023 ذكر إن المواعيد من 8 الصبح لـ 3 العصر من السبت للخميس، وفيه فترة مسائية من 4 لـ 8؛ اتأكد من وحدتك قبل ما تروح.'],
    ]),
    ...steps(elbaladTrafficRamadan, [
      ['hours-traffic-ramadan', 'In Ramadan 2025, units were reported open from 9 a.m. to 2 p.m., Saturday to Thursday.', 'في رمضان 2025 اتنشر إن الوحدات كانت فاتحة من 9 الصبح لـ 2 الضهر، من السبت للخميس.'],
    ]),
  ],
  hoursWords: [{
    procedureId: 'driving-licence-renew',
    en: ['traffic unit hours', 'traffic unit opening hours', 'traffic department hours'],
    ar: ['مواعيد المرور', 'مواعيد وحدات المرور', 'مواعيد وحده المرور', 'مواعيد عمل المرور'],
  }],
  procedureIds: ['driving-licence-new', 'driving-licence-renew', 'vehicle-first-licence', 'vehicle-licence-lost', 'vehicle-licence-renew', 'vehicle-ownership-transfer'],
};

// ——— Passports, emigration and nationality (passports and residence for foreigners) ———
// The administration's own page gives the hours of its headquarters in Abbasiya. It does not give the branches' hours.

const moiPassportsHours: Source = {
  id: 'moi-passports-hours-2026-12-11',
  publisher: L('Ministry of Interior, passports, emigration and nationality', 'وزارة الداخلية، الجوازات والهجرة والجنسية'),
  title: L('Branches of the administration: official working hours', 'فروع الإدارة: ساعات العمل الرسمية'),
  url: 'https://enationality.moi.gov.eg/home/branches',
  scope: L('The official working hours of the passports, emigration and nationality administration in Abbasiya, which serves citizens and foreigners. It does not establish the hours of each branch.', 'ساعات العمل الرسمية للإدارة العامة للجوازات والهجرة والجنسية في العباسية، اللي بتخدم المواطنين والأجانب. المعلومات دي مش بتحدد مواعيد كل فرع.'),
  publishedDate: null,
  ...READ_HOURS,
};

const passportsAdministration: Place = {
  sources: [moiPassportsHours],
  steps: steps(moiPassportsHours, [
    ['hours-passports', 'Opening hours: the passports, emigration and nationality administration in Abbasiya works Saturday to Thursday, 8 a.m. to 2:30 p.m., and is closed on Friday and public holidays. A branch may keep other hours.', 'المواعيد: الإدارة العامة للجوازات والهجرة والجنسية في العباسية بتشتغل من السبت للخميس، من 8 الصبح لـ 2:30 الضهر، وبتقفل يوم الجمعة والإجازات الرسمية. الفروع ممكن يكون ليها مواعيد تانية.'],
  ]),
  hoursWords: [
    {
      procedureId: 'passport-new',
      en: ['passport office hours', 'passports office hours', 'passports administration hours'],
      ar: ['مواعيد الجوازات', 'مواعيد عمل الجوازات', 'مواعيد مصلحه الجوازات'],
    },
    {
      procedureId: 'residence-apply',
      en: ['residence office hours', 'immigration office hours', 'abbasiya office hours'],
      ar: ['مواعيد الاقامه', 'مواعيد مكتب الاقامه', 'مواعيد جوازات العباسيه'],
    },
  ],
  procedureIds: ['passport-new', 'passport-replacement', 'residence-apply', 'residence-permit-appointment', 'residence-types', 'tourist-stay-extension', 'asylum-residence-permit'],
};

// ——— Notary offices ———
// Reports agree on Saturday to Thursday from 9 a.m., and an evening shift at some offices. Other reports give other
// closing times; the step states only what the page cited says, with its year.

const elwatanNotaryHours: Source = {
  id: 'elwatan-notary-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('What are the notary offices’ evening hours? They start at 5 p.m.', 'ما هي مواعيد عمل الشهر العقاري المسائية؟.. تبدأ من 5 مساء'),
  url: 'https://www.elwatannews.com/news/details/7155019',
  scope: L('That notary offices work Saturday to Thursday from 9 a.m., and that some also work an evening shift from 5 to 9 p.m. It does not establish which offices open in the evening.', 'إن مكاتب الشهر العقاري بتشتغل من السبت للخميس من 9 الصبح، وإن بعضها بيشتغل فترة مسائية من 5 لـ 9 بالليل. المعلومات دي مش بتحدد أنهي مكاتب بتفتح بالليل.'),
  publishedDate: '2024-02-18',
  ...READ_HOURS,
};

const notaryOffices: Place = {
  sources: [elwatanNotaryHours],
  steps: steps(elwatanNotaryHours, [
    ['hours-notary', 'Opening hours: notary offices work Saturday to Thursday. A 2024 news report gives the morning shift as 9 a.m. to 2 p.m., and says some offices also open from 5 to 9 p.m. They are closed on Friday.', 'المواعيد: مكاتب الشهر العقاري والتوثيق بتشتغل من السبت للخميس. خبر من 2024 بيقول إن الفترة الصباحية من 9 الصبح لـ 2 الضهر، وفي مكاتب بتفتح كمان من 5 لـ 9. وبتقفل يوم الجمعة.'],
  ]),
  hoursWords: [{
    procedureId: 'notary-appointment',
    en: ['notary office hours', 'notary hours', 'real estate registry hours'],
    ar: ['مواعيد الشهر العقاري', 'مواعيد عمل الشهر العقاري', 'مواعيد التوثيق'],
  }],
  procedureIds: ['notary-appointment', 'pension-poa', 'travel-declaration-son', 'travel-declaration-wife', 'vehicle-sale-contract', 'vehicle-sale-poa'],
};

// ——— Social insurance offices ———
// Reports agree on Sunday to Thursday from 8 a.m., closed Friday and Saturday; most say until 3 p.m.

const elwatanInsuranceHours: Source = {
  id: 'elwatan-insurance-office-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('Does the social insurance authority work on Saturday?', 'هل تعمل هيئة التأمينات الاجتماعية يوم السبت؟'),
  url: 'https://www.elwatannews.com/news/details/7138198',
  scope: L('The working days and hours of social insurance offices. It does not establish each office’s hours.', 'أيام ومواعيد عمل مكاتب التأمينات الاجتماعية. المعلومات دي مش بتحدد مواعيد كل مكتب.'),
  publishedDate: '2024-02-10',
  ...READ_HOURS,
};

const insuranceOffices: Place = {
  sources: [elwatanInsuranceHours],
  steps: steps(elwatanInsuranceHours, [
    ['hours-insurance', 'Opening hours: social insurance offices work Sunday to Thursday, 8 a.m. to 3 p.m., and are closed on Friday, Saturday and public holidays.', 'المواعيد: مكاتب التأمينات الاجتماعية بتشتغل من الأحد للخميس، من 8 الصبح لـ 3 العصر، وبتقفل الجمعة والسبت والإجازات الرسمية.'],
  ]),
  hoursWords: [{
    procedureId: 'new-job-insurance',
    en: ['insurance office hours', 'social insurance office hours', 'social insurance hours'],
    ar: ['مواعيد التامينات', 'مواعيد عمل التامينات'],
  }],
  procedureIds: ['new-job-insurance', 'social-insurance-end-notice'],
};

// ——— Labour offices ———

const elbaladLabourHours: Source = {
  id: 'elbalad-labour-office-hours-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('Getting a work registration certificate in 2025', 'استخراج كعب عمل 2025 مستعجل من البيت'),
  url: 'https://www.elbalad.news/6698379',
  scope: L('The working days and hours of labour offices. It does not establish each office’s hours.', 'أيام ومواعيد عمل مكاتب القوى العاملة. المعلومات دي مش بتحدد مواعيد كل مكتب.'),
  publishedDate: '2025-09-15',
  ...READ_HOURS,
};

const labourOffices: Place = {
  sources: [elbaladLabourHours],
  steps: steps(elbaladLabourHours, [
    ['hours-labour', 'Opening hours: a September 2025 news report gave labour offices as working Sunday to Thursday, 9 a.m. to 2 p.m., and closed on Friday and Saturday. An office may keep other hours.', 'المواعيد: تقرير صحفي من سبتمبر 2025 ذكر إن مكاتب العمل بتشتغل من الأحد للخميس، من 9 الصبح لـ 2 الضهر، وبتقفل الجمعة والسبت. وممكن مكتب يكون له مواعيد تانية.'],
  ]),
  hoursWords: [{
    procedureId: 'employment-registration',
    en: ['labour office hours', 'labor office hours', 'manpower office hours'],
    ar: ['مواعيد مكتب العمل', 'مواعيد القوى العامله', 'مواعيد مكاتب العمل'],
  }],
  procedureIds: ['employment-registration', 'foreigner-work-permit'],
};

// ——— Phone and internet shops ———
// The telecom regulator sets the shops' hours for each season; these are the winter hours from 29 October 2026.

const elwatanTelecomHours: Source = {
  id: 'elwatan-telecom-shop-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('The telecom regulator announces the shops’ winter hours', '«القومي لتنظيم الاتصالات» يعلن مواعيد عمل منافذ الشركات حسب التوقيت الشتوي'),
  url: 'https://www.elwatannews.com/news/details/8386387',
  scope: L('The winter opening hours the telecom regulator set for the shops of phone and internet companies, from 29 October 2026. It does not establish the summer hours.', 'مواعيد الشتا اللي حددها جهاز تنظيم الاتصالات لمنافذ شركات المحمول والإنترنت، من 29 أكتوبر 2026. المعلومات دي مش بتحدد مواعيد الصيف.'),
  publishedDate: '2026-10-29',
  ...READ_HOURS,
};

const telecomShops: Place = {
  sources: [elwatanTelecomHours],
  steps: steps(elwatanTelecomHours, [
    ['hours-telecom', 'Opening hours (winter, from 29 October 2026): phone company shops open Saturday to Wednesday 9 a.m. to 10 p.m., Thursday 9 a.m. to 11 p.m., and Friday 2 to 11 p.m. Shops inside malls, clubs and universities keep those places’ hours.', 'المواعيد (الشتوية، من 29 أكتوبر 2026): منافذ شركات الاتصالات بتفتح من السبت للأربع من 9 الصبح لـ 10 بالليل، والخميس من 9 الصبح لـ 11 بالليل، والجمعة من 2 الضهر لـ 11 بالليل. المنافذ اللي جوه المولات والنوادي والجامعات بتمشي على مواعيد المكان.'],
  ]),
  hoursWords: [{
    procedureId: 'mobile-line-new',
    en: ['phone shop hours', 'telecom shop hours', 'we branch hours'],
    ar: ['مواعيد منافذ الاتصالات', 'مواعيد فروع الاتصالات', 'مواعيد فرع وي'],
  }],
  procedureIds: ['mobile-line-new', 'home-internet-new'],
};

// ——— Bank branches ———

const elwatanBankHours: Source = {
  id: 'elwatan-bank-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('Bank hours after Ramadan and the Eid holiday', 'مواعيد عمل البنوك بعد انتهاء شهر رمضان وإجازة العيد'),
  url: 'https://www.elwatannews.com/news/details/8251574',
  scope: L('The hours at which bank branches receive customers, as the Central Bank of Egypt announced them. It does not establish each bank’s hours.', 'المواعيد اللي فروع البنوك بتستقبل فيها العملاء، زي ما أعلنها البنك المركزي المصري. المعلومات دي مش بتحدد مواعيد كل بنك.'),
  publishedDate: '2026-03-24',
  ...READ_HOURS,
};

const elwatanBankDays: Source = {
  id: 'elwatan-bank-days-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('Do banks work on Sunday after remote work started?', 'هل تعمل البنوك يوم الأحد بعد تفعيل العمل عن بعد؟ البنك المركزي يوضح'),
  url: 'https://www.elwatannews.com/news/details/8255506',
  scope: L('That National Bank of Egypt and Banque Misr branches receive customers Sunday to Thursday. It does not establish other banks’ days.', 'إن فروع البنك الأهلي وبنك مصر بتستقبل العملاء من الأحد للخميس. المعلومات دي مش بتحدد أيام البنوك التانية.'),
  publishedDate: '2026-03-30',
  ...READ_HOURS,
};

const bankBranches: Place = {
  sources: [elwatanBankHours, elwatanBankDays],
  steps: [
    ...steps(elwatanBankHours, [
      ['hours-bank', 'Opening hours: bank branches receive customers from 8:30 a.m. to 3 p.m.', 'المواعيد: فروع البنوك بتستقبل العملاء من 8:30 الصبح لـ 3 العصر.'],
    ]),
    ...steps(elwatanBankDays, [
      ['hours-bank-days', 'National Bank of Egypt and Banque Misr branches open Sunday to Thursday. Other banks may keep other days.', 'فروع البنك الأهلي وبنك مصر بتفتح من الأحد للخميس. البنوك التانية ممكن يكون ليها أيام تانية.'],
    ]),
  ],
  hoursWords: [{
    procedureId: 'bank-account-open',
    en: ['bank hours', 'bank opening hours', 'bank branch hours'],
    ar: ['مواعيد البنوك', 'مواعيد البنك', 'مواعيد عمل البنوك'],
  }],
  procedureIds: ['bank-account-open'],
};

// ——— Universal health insurance offices ———
// The authority's own announcement (uhia.gov.eg, not on the allowlist) gives the same line as El Watan.

const elwatanUniversalHealthHours: Source = {
  id: 'elwatan-universal-health-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('Universal health insurance offices’ hours during the Eid al-Fitr holiday 2026', 'مواعيد عمل منافذ التأمين الصحي الشامل خلال إجازة عيد الفطر المبارك 2026'),
  url: 'https://www.elwatannews.com/news/details/8249320',
  scope: L('That after the holiday the universal health insurance authority’s offices went back to a morning and an evening shift, from 8 a.m. to 8 p.m. It does not establish the working days, or each office’s hours.', 'إن منافذ هيئة التأمين الصحي الشامل رجعت بعد الإجازة تشتغل فترة صباحية ومسائية، من 8 الصبح لـ 8 بالليل. المعلومات دي مش بتحدد أيام الشغل ولا مواعيد كل منفذ.'),
  publishedDate: '2026-03-19',
  ...READ_HOURS,
};

const universalHealthOffices: Place = {
  sources: [elwatanUniversalHealthHours],
  steps: steps(elwatanUniversalHealthHours, [
    ['hours-universal-health', 'Opening hours: the universal health insurance offices work a morning and an evening shift, from 8 a.m. to 8 p.m. Some units close earlier.', 'المواعيد: منافذ التأمين الصحي الشامل بتشتغل فترة صباحية ومسائية، من 8 الصبح لـ 8 بالليل. بعض الوحدات بتقفل بدري عن كده.'],
  ]),
  hoursWords: [{
    procedureId: 'health-insurance-family',
    en: ['health insurance office hours', 'universal health insurance hours', 'health insurance hours'],
    ar: ['مواعيد التامين الصحي', 'مواعيد التامين الصحي الشامل', 'مواعيد منافذ التامين الصحي'],
  }],
  procedureIds: ['health-insurance-family'],
};

export const places: Place[] = [trafficUnits, passportsAdministration, notaryOffices, insuranceOffices, labourOffices, telecomShops, bankBranches, universalHealthOffices];

/** Adds each place's hours to the services that send people there. */
export const withHours = (procedures: Procedure[]): Procedure[] =>
  procedures.map(procedure => {
    const here = places.filter(place => place.procedureIds.includes(procedure.id));
    if (here.length === 0) return procedure;
    const words = here.flatMap(place => place.hoursWords).filter(word => word.procedureId === procedure.id);
    return {
      ...procedure,
      keywords: {
        en: [...procedure.keywords.en, ...words.flatMap(word => word.en)],
        ar: [...procedure.keywords.ar, ...words.flatMap(word => word.ar)],
      },
      sources: [...procedure.sources, ...here.flatMap(place => place.sources)],
      steps: [...procedure.steps, ...here.flatMap(place => place.steps)],
    };
  });
