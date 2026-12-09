import { L, page, procedure, steps } from './ministries';
import type { Procedure } from './types';

/**
 * Pages from five publishers added to the trusted list on 2026-12-03: the conscription department of the
 * Ministry of Defence, Telecom Egypt (a company), the Holding Company for Water and Wastewater, the Supreme
 * Council of Universities, and UNHCR (a United Nations agency). Read in a browser on 2026-12-03. None of the
 * pages shows a publication date. A fee appears only where a page states the amount.
 */
const defence = L('Ministry of Defence, conscription and mobilisation department', 'وزارة الدفاع، إدارة التجنيد والتعبئة');
const telecom = L('Telecom Egypt (WE), a company', 'المصرية للاتصالات (WE)، شركة');
const water = L('Holding Company for Water and Wastewater', 'الشركة القابضة لمياه الشرب والصرف الصحي');
const universities = L('Supreme Council of Universities', 'المجلس الأعلى للجامعات');
const unhcr = L('UNHCR, the United Nations refugee agency', 'المفوضية السامية للأمم المتحدة لشؤون اللاجئين');

// ——— Military service ———

const travelPage = page('tagned-travel-permit', defence,
  L('Conscription department: travel permits', 'إدارة التجنيد: تصاريح وأذونات السفر'),
  'https://tagned.mod.gov.eg/18militaryServiceTravelPermission.aspx',
  L('Who needs a conscription travel permit and who issues it. It does not establish the fee, the documents or the time.', 'مين محتاج إذن سفر من التجنيد ومين بيطلعه. المعلومات دي مش بتحدد الرسوم ولا المستندات ولا المدة.'));

export const militaryTravelPermit = procedure({
  id: 'military-travel-permit',
  category: 'military',
  title: L('Conscription travel permit', 'إذن السفر من التجنيد'),
  keywords: { en: ['military travel permit', 'conscription travel permit'], ar: ['تصريح سفر من التجنيد', 'إذن سفر تجنيد', 'تصريح السفر العسكري'] },
  audiences: ['egyptian'],
  sources: [travelPage],
  steps: steps(travelPage, [
    ['department', 'The conscription department or its regions issue the permit to: people deferred to study abroad; people temporarily excepted or temporarily exempted; people held on call for three years; and people who served and whose reserve period has not ended.', 'إدارة أو مناطق التجنيد بتدي الإذن لـ: المؤجل تجنيدهم للدراسة بالخارج، والمستثنين مؤقتًا، والحاصلين على إعفاء مؤقت، والموضوعين تحت الطلب لمدة 3 سنوات، واللي أدوا الخدمة ولسه مدة الاحتياط ماخلصتش.'],
    ['students', 'Students deferred while studying in Egypt get it there for the mid-year and end-of-year holidays, except final-year students, as instructions allow.', 'الطلبة المؤجلين اللي بيدرسوا جوه مصر بياخدوه في أجازة نص السنة وآخر السنة، ماعدا السنوات النهائية، وطبقًا للتعليمات.'],
    ['authority', 'The Armed Forces Organisation and Administration Authority issues it to students deferred in Egypt who must travel outside the holidays for exceptional reasons, to people called up who have exceptional reasons, and to people who want to emigrate.', 'هيئة التنظيم والإدارة للقوات المسلحة بتديه للطلبة المؤجلين اللي لازم يسافروا في غير الأجازات لظروف استثنائية، وللمطلوبين للتجنيد لظروف استثنائية، وللراغبين في الهجرة.'],
    ['online', 'The department’s website has an electronic service to request a travel permit, and to check, pay for and download it.', 'موقع الإدارة فيه خدمة إلكترونية لاستخراج تصريح السفر والاستعلام والدفع وتحميله.'],
    ['hours', 'The travel permit office at the department and its regions works 24 hours. Voice line: 15499.', 'مكتب تصاريح السفر بالإدارة ومناطق التجنيد شغال 24 ساعة. الخدمة الصوتية: 15499.'],
  ]),
  notEstablished: [L('The fee, the documents and how long it takes', 'الرسوم والمستندات والمدة'), L('Whether the rules changed since the site was built (its footer says 2018)', 'لو القواعد اتغيرت من وقت عمل الموقع (تذييله 2018)')],
});

const deferPage = page('tagned-deferment', defence,
  L('Conscription department: study deferment', 'إدارة التجنيد: حالات التأجيل الدراسي'),
  'https://tagned.mod.gov.eg/17militaryServicePostpone.aspx',
  L('Who may defer military service to study, in peacetime, and the form used. It does not establish the fee amount or the time.', 'مين يجوز تأجيل خدمته للدراسة وقت السلم والنموذج المستخدم. المعلومات دي مش بتحدد قيمة الرسم ولا المدة.'));

export const militaryStudyDeferment = procedure({
  id: 'military-study-deferment',
  category: 'military',
  title: L('Defer military service to study', 'تأجيل التجنيد للدراسة'),
  keywords: { en: ['military deferment', 'postpone military service', 'study deferment'], ar: ['تأجيل التجنيد', 'تأجيل الخدمة العسكرية'] },
  audiences: ['egyptian'],
  sources: [deferPage],
  steps: steps(deferPage, [
    ['secondary', 'In peacetime, full-time students may defer until they get the qualification: secondary school or equivalent in Egypt up to age 22.', 'وقت السلم يجوز التأجيل للطلبة المتفرغين لحد المؤهل: الثانوية أو ما يعادلها داخل الجمهورية حتى سن 22.'],
    ['higher', 'Institutes giving an above-intermediate qualification: up to 25. Universities and higher institutes in Egypt: up to 28.', 'معاهد المؤهل فوق المتوسط: حتى 25. الجامعات والمعاهد العليا داخل الجمهورية: حتى 28.'],
    ['abroad', 'Students abroad may defer for the same periods as their peers in Egypt, if form 2 conscription is approved by the missions administration and they are under academic supervision.', 'الدارسين بالخارج زي أقرانهم بالداخل، بشرط اعتماد نموذج 2 جند من إدارة البعثات ووضعهم تحت الإشراف العلمي.'],
    ['final-year', 'A final-year student who passes the age limit stays deferred to the end of the academic year, but not past 29 for colleges and higher institutes.', 'لو طالب السنة النهائية تخطى الحد الأقصى يستمر التأجيل لآخر العام الدراسي، بحد أقصى 29 سنة للكليات والمعاهد العليا.'],
    ['form', 'Fill in all the details on form 2 conscription, with its stamp duty, among the admission office papers.', 'استوفي كل بيانات نموذج 2 جند مدموغ ضمن أوراق مكتب التنسيق.'],
    ['help', 'For questions, go to the military liaison office in the university building.', 'للاستفسار راجع مكتب الاتصال العسكري في مبنى الجامعة.'],
  ]),
  notEstablished: [L('The stamp duty amount and how long it takes', 'قيمة رسم الدمغة والمدة'), L('Whether the ages changed since the site was built (its footer says 2018)', 'لو الأعمار اتغيرت من وقت عمل الموقع (تذييله 2018)')],
});

// ——— Phone and water ———

const landlinePage = page('te-landline', telecom,
  L('Telecom Egypt: new landline request', 'المصرية للاتصالات: طلب تليفون أرضي جديد'),
  'https://te.eg/en/personal/home/we-landline/new-landline-rquest',
  L('How to ask for a new home landline, the documents and the contracting fees. It does not cover internet bundles. Prices can change.', 'إزاي تطلب خط أرضي منزلي جديد والمستندات ورسوم التعاقد. مش بيشمل باقات الإنترنت. والأسعار ممكن تتغير.'));
const vat = L('VAT of 14% is listed separately', 'ضريبة القيمة المضافة 14% مكتوبة لوحدها');

export const landlineNew = procedure({
  id: 'landline-new',
  category: 'utilities',
  title: L('Get a new home landline', 'تركيب تليفون أرضي جديد'),
  keywords: { en: ['landline', 'new landline', 'home phone line'], ar: ['تليفون ارضي', 'خط ارضي', 'تركيب تليفون ارضي'] },
  audiences: ['egyptian'],
  sources: [landlinePage],
  steps: steps(landlinePage, [
    ['request', 'Request the line on my.te.eg, in the MyWE app, at a WE store, or by calling 111.', 'اطلب الخط من my.te.eg أو تطبيق MyWE أو فرع WE أو بالاتصال بـ111.'],
    ['documents', 'Have your valid national ID (front and back), and an ownership contract, property contract or utility receipt (electricity, water or gas) showing the installation address.', 'جهّز بطاقة الرقم القومي سارية (وش وضهر)، وعقد ملكية أو إيصال مرافق (كهرباء أو مياه أو غاز) بنفس عنوان التركيب.'],
    ['deadline', 'If the line is technically possible, complete the contract within 14 days of the reservation, or the company may cancel it.', 'لو الخط متاح فنيًا كمّل التعاقد خلال 14 يوم من الحجز، وإلا الشركة ممكن تلغيه.'],
    ['delivery', 'You can contract at a WE store, or at your address with the optional delivery service where it is offered.', 'تتعاقد في فرع WE أو من مكانك بخدمة التوصيل الاختيارية في المناطق المتاحة.'],
  ]),
  fees: [
    { id: 'request', label: L('Request fees', 'رسوم الطلب'), amountEgp: 44, unit: vat, sourceId: landlinePage.id },
    { id: 'installation', label: L('Installation fees', 'رسوم التركيب'), amountEgp: 150, unit: vat, sourceId: landlinePage.id },
    { id: 'stamps', label: L('Stamps', 'الدمغة'), amountEgp: 8, unit: L('plus EGP 2.90 for each paper', 'بالإضافة لـ2.90 جنيه لكل ورقة'), sourceId: landlinePage.id },
    { id: 'delivery', label: L('Optional: contract delivered to you', 'اختياري: التعاقد من مكانك'), amountEgp: 250, unit: L('before tax', 'قبل الضريبة'), sourceId: landlinePage.id },
  ],
  notEstablished: [L('Bundle prices', 'أسعار الباقات'), L('Whether these are the current amounts (other Telecom Egypt documents show different ones)', 'لو دي المبالغ الحالية (في مستندات تانية للشركة بمبالغ مختلفة)')],
});

const waterPage = page('hcww-end-contract', water,
  L('Water holding company: ending a contract', 'القابضة للمياه: إنهاء تعاقد'),
  'https://www.hcww.com.eg/%D8%A7%D9%86%D9%87%D8%A7%D8%A1-%D8%AA%D8%B9%D8%A7%D9%82%D8%AF',
  L('Ending a water contract at the customer’s request: documents, steps and working days. It does not establish the fee amounts.', 'إنهاء تعاقد المياه بناء على رغبة العميل: المستندات والإجراءات وأيام العمل. المعلومات دي مش بتحدد قيمة الرسوم.'));

export const waterContractEnd = procedure({
  id: 'water-contract-end',
  category: 'utilities',
  title: L('End a water contract', 'إنهاء تعاقد المياه'),
  keywords: { en: ['water contract', 'close water account'], ar: ['إنهاء تعاقد المياه', 'رفع عداد المياه', 'إلغاء عداد المياه'] },
  audiences: ['egyptian'],
  sources: [waterPage],
  steps: steps(waterPage, [
    ['documents', 'Have the request from the customer or user, the national ID card, the last bill issued, and the last meter reading at removal.', 'جهّز طلب الخدمة من العميل أو المنتفع، وبطاقة الرقم القومي، وآخر فاتورة، وآخر قراءة للعداد عند الرفع.'],
    ['request', 'Fill in the request to remove the meter at a customer service centre.', 'استوفي طلب رفع العداد في مركز خدمة العملاء.'],
    ['pay', 'Pay the set fee and anything still due on the meter’s account.', 'سدد الرسوم المقررة وكل المستحقات على اشتراك العداد.'],
    ['company', 'The water network removes the meter and stores it, the commercial sector closes the account, and billing stops.', 'شبكة المياه بترفع العداد وتودعه المخازن، والقطاع التجاري بيقفل الاشتراك، والفواتير بتقف.'],
    ['time', 'The stated time is 6 working days in total: 1 for the request, 3 to remove the meter and 2 to close the account.', 'المدة المعلنة 6 أيام عمل إجمالي: يوم للطلب و3 لرفع العداد ويومين لقفل الاشتراك.'],
  ]),
  notEstablished: [L('The fee amounts (they follow the unified commercial rules)', 'قيمة الرسوم (حسب اللائحة التجارية الموحدة)'), L('Whether your local water company differs', 'لو شركة المياه في منطقتك بتختلف')],
});

// ——— Degree equivalence ———

const equivalenceGuide = page('scu-equivalence-guide', universities,
  L('Supreme Council of Universities: equivalence guidance', 'المجلس الأعلى للجامعات: إرشادات المعادلات'),
  'https://equ.scu.eg/GuideLines.aspx',
  L('Certifying documents, fees and general rules for degree equivalence. It does not establish the full list of documents or how long it takes.', 'توثيق المستندات والمقابل المادي والملاحظات العامة للمعادلة. المعلومات دي مش بتحدد قايمة المستندات الكاملة ولا المدة.'));
const equivalenceHome = page('scu-equivalence-home', universities,
  L('Supreme Council of Universities: electronic equivalence system', 'المجلس الأعلى للجامعات: النظام الإلكتروني للمعادلات'),
  'https://equ.scu.eg/',
  L('Who equates degrees and how applications are received.', 'مين بيعادل الدرجات وإزاي الطلبات بتتستلم.'));
const egyptians = L('Egyptian applicants', 'للمصريين');

export const degreeEquivalence = procedure({
  id: 'degree-equivalence',
  category: 'education',
  title: L('Get a degree recognised as equivalent', 'معادلة الدرجات العلمية'),
  keywords: { en: ['degree equivalence', 'foreign degree', 'equivalence of a foreign degree'], ar: ['معادلة الشهادة', 'معادلة الدرجات العلمية', 'معادلة شهادة أجنبية'] },
  audiences: ['egyptian', 'expat'],
  sources: [equivalenceHome, equivalenceGuide],
  steps: [
    ...steps(equivalenceHome, [
      ['who', 'The Supreme Council of Universities is the only body in Egypt that equates university degrees and postgraduate diplomas from institutions outside the universities law 49 of 1972.', 'المجلس الأعلى للجامعات هو الجهة الوحيدة اللي بتعادل الدرجات العلمية والدبلومات من مؤسسات غير خاضعة لقانون تنظيم الجامعات 49 لسنة 1972.'],
      ['apply', 'Apply on the electronic system at equ.scu.eg.', 'قدّم على النظام الإلكتروني equ.scu.eg.'],
      ['send', 'Then send by express post the original documents, or certified true copies, with the payment receipt and the application report printed from the system. Since 14 April 2023 foreign degree applications are received this way only.', 'بعدها ابعت بالبريد السريع أصول المستندات أو صور طبق الأصل موثقة، مع إيصال السداد وتقرير الطلب المطبوع. ومن 14/4/2023 طلبات الدرجات الأجنبية بتتستلم بالبريد بس.'],
    ]),
    ...steps(equivalenceGuide, [
      ['certify-abroad', 'A degree from outside Egypt must first be certified by the higher education ministry of the country that issued it.', 'الشهادة من بره مصر لازم أول حاجة تتصدق من وزارة التعليم العالي في الدولة المانحة.'],
      ['certify-route', 'It is then certified in one of two ways: through the Egyptian cultural office in that country, or through that country’s embassy in Cairo and then the Egyptian Ministry of Foreign Affairs, which gives the final stamp.', 'وبعدها تتصدق بإحدى طريقتين: من المكتب الثقافي المصري في الدولة دي، أو من سفارة الدولة بالقاهرة وبعدين تصديق وزارة الخارجية المصرية، وهو الختم الأخير.'],
      ['certify-us-uk', 'For a degree from the United States the office is AMEDEAST, and for one from the United Kingdom it is the British Council in Agouza. In both cases the Egyptian Ministry of Foreign Affairs then certifies it.', 'لو الشهادة من أمريكا يبقى المكتب هو AMEDEAST، ولو من بريطانيا يبقى المجلس الثقافي البريطاني بالعجوزة. وفي الحالتين بعدها تتصدق من وزارة الخارجية المصرية.'],
      ['certify-egypt', 'A degree from a private university or institute in Egypt is certified by the Ministry of Higher Education.', 'شهادات الجامعات والمعاهد الخاصة داخل مصر تتصدق من وزارة التعليم العالي.'],
      ['language', 'Documents must be in Arabic or English, or come with a certified translation. They are not returned.', 'المستندات بالعربي أو الإنجليزي، وغير كده معاها ترجمة معتمدة. ومابترجعش.'],
      ['non-egyptians', 'A non-Egyptian applying in person brings a letter from their embassy in Cairo asking for the equivalence. If someone else applies, the letter names them.', 'غير المصري لو هيقدم بنفسه يجيب خطاب من سفارته بالقاهرة بطلب المعادلة، ولو حد تاني بيقدم لازم الخطاب يذكر اسمه.'],
      ['foreign-fees', 'Fees for non-Egyptians are in dollars: 500 for a doctorate, 400 for a master’s or postgraduate diploma, 300 for a bachelor’s.', 'رسوم غير المصريين بالدولار: 500 للدكتوراه، و400 للماجستير أو دبلوم الدراسات العليا، و300 للبكالوريوس.'],
    ]),
  ],
  fees: [
    { id: 'bachelor', label: L('Bachelor’s or licence', 'بكالوريوس أو ليسانس'), amountEgp: 1500, unit: egyptians, sourceId: equivalenceGuide.id },
    { id: 'masters', label: L('Master’s', 'ماجستير'), amountEgp: 2500, unit: egyptians, sourceId: equivalenceGuide.id },
    { id: 'diploma', label: L('Postgraduate diploma', 'دبلوم دراسات عليا'), amountEgp: 2500, unit: egyptians, sourceId: equivalenceGuide.id },
    { id: 'doctorate', label: L('Doctorate', 'دكتوراه'), amountEgp: 3000, unit: egyptians, sourceId: equivalenceGuide.id },
    { id: 'doctorate-scholarship', label: L('Doctorate, state scholarship holder meeting all conditions', 'دكتوراه لمبعوث مستوفي كل الشروط'), amountEgp: 945, unit: egyptians, sourceId: equivalenceGuide.id },
  ],
  notEstablished: [L('The full list of documents and how long it takes', 'قايمة المستندات الكاملة والمدة'), L('Whether originals can still be handed in at the council (the published guidance differs)', 'لو لسه ينفع تسلم الأصول في المجلس (التعليمات المعلنة مختلفة)')],
});

// ——— Refugees ———

const registrationPage = page('unhcr-registration', unhcr,
  L('UNHCR Egypt: registration', 'مفوضية اللاجئين في مصر: التسجيل'),
  'https://help.unhcr.org/egypt/en/registration/',
  L('Appointments for registration and card renewal with UNHCR in Egypt. It does not establish the residence permit steps with the Egyptian authorities.', 'مواعيد التسجيل وتجديد الكارت مع المفوضية في مصر. مش بتحدد خطوات الإقامة عند السلطات المصرية.'));

export const refugeeRegistration = procedure({
  id: 'refugee-registration',
  category: 'visiting',
  title: L('Register with UNHCR as an asylum seeker or refugee', 'التسجيل في مفوضية اللاجئين'),
  keywords: { en: ['refugee', 'asylum', 'unhcr', 'refugee registration'], ar: ['لاجئ', 'لجوء', 'مفوضية اللاجئين', 'تسجيل لاجئين'] },
  audiences: ['expat'],
  sources: [registrationPage],
  steps: steps(registrationPage, [
    ['free', 'All services of UNHCR and its partners are free of charge.', 'كل خدمات المفوضية وشركائها مجانية.'],
    ['only', 'UNHCR is the only agency that registers and documents asylum seekers and refugees in Egypt, and does not delegate this to anyone else. After it, people can approach the Egyptian authorities for a residence permit.', 'المفوضية هي الجهة الوحيدة اللي بتسجل وتوثق طالبي اللجوء واللاجئين في مصر ومابتفوضش حد. وبعدها تقدر تتوجه للسلطات المصرية للإقامة.'],
    ['appointment', 'Registration is at the 6th of October and Alexandria offices, and only people with an appointment are let in.', 'التسجيل في مكتبي 6 أكتوبر والإسكندرية، والدخول بميعاد بس.'],
    ['infoline', 'Get an appointment through the Infoline, 0231330000, Sunday to Wednesday 8:15 to 15:00 and Thursday 8:15 to 12:00. This covers new registration, renewal, adding a family member, registering a child under 2, lost or damaged documents and closure.', 'احجز من خط المعلومات 0231330000، الأحد للأربعاء من 8:15 لـ3، والخميس من 8:15 لـ12. للتسجيل الجديد والتجديد وإضافة فرد وتسجيل مولود أقل من سنتين وبدل الفاقد والتالف وإغلاق الملف.'],
    ['office', 'You can also go to 17 Mecca El-Mokarama, 7th District, 6th of October City, 8:00 to 14:00. New registration appointments are given daily; renewals on Monday and Wednesday; file closures on Sunday, Tuesday and Thursday.', 'وممكن تروح 17 مكة المكرمة، الحي السابع، 6 أكتوبر من 8 لـ2. مواعيد التسجيل الجديد يوميًا، والتجديد الاثنين والأربعاء، وإغلاق الملفات الأحد والثلاثاء والخميس.'],
    ['online', 'Sudanese nationals can ask for an appointment with UNHCR’s online tool. Registered refugees and asylum seekers can renew their card on the MyUNHCR portal.', 'السودانيين يقدروا يطلبوا ميعاد من أداة الحجز أونلاين. والمسجلين يقدروا يجددوا الكارت من بوابة MyUNHCR.'],
    ['arrive', 'Scheduled applicants are told the details by phone or text. Arrive only 15 minutes before the appointment.', 'صاحب الميعاد بيتبلغ بالتليفون أو برسالة. روح قبل الميعاد بربع ساعة بس.'],
  ]),
  notEstablished: [L('How long registration takes', 'مدة التسجيل'), L('How early a renewal can be booked (UNHCR gives both within 3 months of expiry and up to 6 months ahead)', 'التجديد يتحجز قبلها بقد إيه (المفوضية بتقول 3 شهور و6 شهور)')],
});

export const otherSiteProcedures: Procedure[] = [
  militaryTravelPermit, militaryStudyDeferment, landlineNew, waterContractEnd, degreeEquivalence, refugeeRegistration,
];
