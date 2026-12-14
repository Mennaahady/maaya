import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Charities, read on 14 December 2026. Only institutions the Ministry of Social Solidarity lists under its civil
 * society section (moss.gov.eg, "العمل الأهلي") are considered, and only from their own sites, which the founder
 * approved that day. A charity is listed only where its own site says how a person asks for help. These services
 * are free to read, without Plus. Nothing here is a claim about how good a charity is.
 *
 * Looked for and not found: how to ask for help from Misr El Kheir (mekeg.org shows donation pages only), the
 * Egyptian Red Crescent (egyptianrc.org lists services and offices but no way to apply), Sonaa El Kheir
 * (sona3elkhair.com) and Ghaith (ghaithfoundation.org). Resala's other branch addresses (its branch list does not
 * load), the Egyptian Cure Bank's list of diseases it covers, and whether the Magdi Yacoub Heart Foundation charges
 * anything (only patients' testimonials say it is free).
 */
const READ = { checkedAt: '2026-12-14', reviewBy: '2027-01-13', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const nationality = L('Whether they help people who are not Egyptian', 'بيساعدوا غير المصريين ولا لأ');

// ——— Resala ———

const resalaPublisher = L('Resala Charity Organization (a charity)', 'جمعية رسالة للأعمال الخيرية (جمعية أهلية)');

const resalaFaq = page('resala-faq', resalaPublisher,
  L('Resala: frequent questions', 'رسالة: أسئلة متكررة'),
  'https://resala.org/faq',
  L('How to ask Resala for help with a health case or with debts, the blood emergency line, the conditions for its elderly home, and that it does not help outside Egypt. It does not establish the papers to bring or who qualifies.', 'إزاي تطلب مساعدة من رسالة في حالة صحية أو في الديون، ورقم طوارئ الدم، وشروط دار المسنين، وإنها مش بتساعد بره مصر. المعلومات دي مش بتحدد الورق المطلوب ولا مين يستحق.'));

const resalaMedical = page('resala-medical-services', resalaPublisher,
  L('Resala: medical services', 'رسالة: نشاط الخدمات الطبية'),
  'https://resala.org/medical-services',
  L('What Resala’s medical activity provides to patients who cannot pay. It does not establish who qualifies.', 'نشاط الخدمات الطبية في رسالة بيقدم إيه للمرضى غير القادرين. المعلومات دي مش بتحدد مين يستحق.'));

const resalaContact = page('resala-contact', resalaPublisher,
  L('Resala: contact', 'رسالة: اتصل بنا'),
  'https://resala.org/contact-us',
  L('The hotline, the working hours and the main branch address. It does not establish the other branch addresses.', 'الخط الساخن ومواعيد العمل وعنوان الفرع الرئيسي. المعلومات دي مش بتحدد عناوين باقي الفروع.'));

export const resalaHelp = procedure({
  id: 'charity-resala',
  category: 'help',
  title: L('Ask Resala for help (medicine, operations, poor families)', 'اطلب مساعدة من جمعية رسالة (علاج، عمليات، أسر محتاجة)'),
  keywords: {
    en: ['resala', 'resala charity', 'charity help', 'charity for medicine', 'help paying for an operation', 'wheelchair', 'elderly home', 'blood emergency', 'gam3eyet resala'],
    ar: ['جمعية رسالة', 'جمعيه رساله', 'فرع رسالة', 'جمعية خيرية', 'مساعدة من جمعية', 'جمعية تساعدني', 'كرسي متحرك', 'دار مسنين', 'دار المسنين', 'طوارئ الدم', 'كيس دم'],
  },
  audiences: ['egyptian'],
  sources: [resalaFaq, resalaMedical, resalaContact],
  steps: [
    ...steps(resalaMedical, [
      ['medical', 'Resala’s medical activity helps patients who cannot pay. It gives monthly medicine for some serious illnesses the state does not provide, such as multiple sclerosis, kidney failure, haemophilia and rheumatoid arthritis.', 'نشاط الخدمات الطبية في رسالة بيساعد المرضى غير القادرين. بيوفر علاج شهري لأمراض خطيرة الدولة مش بتوفرها، زي التصلب المتناثر والفشل الكلوي والهيموفيليا والروماتويد.'],
      ['operations', 'It also pays for some operations, such as heart stents and eye operations, provides prosthetics, hearing aids, wheelchairs, walkers and crutches, and covers check-ups, scans and tests for patients who cannot pay.', 'كمان بيعمل عمليات زي دعامات القلب وعمليات العيون، وبيوفر أجهزة تعويضية وسماعات وكراسي متحركة ومشايات وعكاكيز، وبيعمل كشوفات وأشعة وتحاليل للمرضى غير القادرين.'],
    ]),
    ...steps(resalaFaq, [
      ['ask', 'To ask for help, go to the nearest Resala branch or call 19450, then go to the aid department and explain your case, so its research team can look into it.', 'عشان تطلب مساعدة، روح أقرب فرع لرسالة أو كلم 19450، وبعدين روح قسم المساعدات واعرض تفاصيل حالتك عشان فريق البحث يدرسها.'],
      ['debts', 'For help with loans and debts, go to the nearest Resala branch.', 'للمساعدة في سداد القروض والديون، روح أقرب فرع لرسالة.'],
      ['blood', 'For blood bags in an emergency, call Resala’s blood emergency line 01110019450.', 'لو محتاج أكياس دم في حالة طارئة، كلم رقم طوارئ الدم بتاع رسالة 01110019450.'],
      ['elderly', 'Its home for older people is free. It takes a person who cannot manage physically and financially, has no children or is neglected by them, and has no mental illness.', 'دار المسنين بتاعتها مجانية. بتقبل اللي مش قادر صحيًا وماديًا، وملوش أولاد أو أولاده مهملينه، ومش عنده مرض نفسي.'],
      ['abroad', 'Resala does not help people outside Egypt.', 'رسالة مش بتساعد حد بره مصر.'],
    ]),
    ...steps(resalaContact, [
      ['contact', 'Its hotline is 19450. Its working hours are 10 a.m. to 8 p.m., every day of the week. Its main branch is at 5 Mansy Yassin Street, Faisal, opposite B.Tech.', 'الخط الساخن 19450، ومواعيد العمل طول الأسبوع من 10 الصبح لـ 8 بالليل. الفرع الرئيسي في 5 شارع منسي ياسين، فيصل، قدام بي تك.'],
    ]),
  ],
  notEstablished: [L('The papers to bring', 'الورق المطلوب'), L('Who qualifies for help', 'مين يستحق المساعدة'), L('The addresses of the other branches', 'عناوين باقي الفروع'), nationality],
});

// ——— Egyptian Cure Bank ———

const cureBank = L('Egyptian Cure Bank (a charity)', 'بنك الشفاء المصري (مؤسسة أهلية)');

const cureCriteria = page('cure-bank-acceptance', cureBank,
  L('Egyptian Cure Bank: conditions for accepting cases', 'بنك الشفاء المصري: شروط قبول الحالات'),
  'https://www.egyptiancurebank.com/ar/acceptance-criteria',
  L('The papers a patient brings, the condition that the illness is one the bank covers, the hotline and the address. It does not establish the list of illnesses covered.', 'الورق اللي المريض بيجيبه، وشرط إن المرض يكون من الأمراض اللي البنك بيساعد فيها، والخط الساخن والعنوان. المعلومات دي مش بتحدد قايمة الأمراض.'));

const cureFaq = page('cure-bank-faq', cureBank,
  L('Egyptian Cure Bank: frequent questions', 'بنك الشفاء المصري: الأسئلة الشائعة'),
  'https://www.egyptiancurebank.com/ar/faq',
  L('How a case is registered and checked, that it works through partner associations, how prescriptions are collected, what a patient shows at a hospital or pharmacy, and the services it covers. It does not establish how long registration takes.', 'إزاي الحالة بتتسجل وبتتراجع، وإنه بيشتغل من خلال جمعيات مشاركة، وإزاي الروشتة بتتسلم، والمريض بيقدم إيه للمستشفى أو الصيدلية، والخدمات اللي بيغطيها. المعلومات دي مش بتحدد التسجيل بياخد قد إيه.'));

export const cureBankHelp = procedure({
  id: 'charity-cure-bank',
  category: 'help',
  title: L('Get help paying for treatment from the Egyptian Cure Bank', 'مساعدة في تكاليف العلاج من بنك الشفاء المصري'),
  keywords: {
    en: ['egyptian cure bank', 'cure bank', 'bank el shefa', 'help paying for treatment', 'cannot afford treatment', 'cannot afford medicine', 'free medicine', 'charity for treatment'],
    ar: ['بنك الشفاء', 'بنك الشفاء المصري', 'مش قادر على تمن العلاج', 'مش قادر اشتري العلاج', 'مساعدة في العلاج', 'علاج مجاني', 'دوا مجاني', 'تكاليف العلاج'],
  },
  audiences: ['egyptian'],
  sources: [cureCriteria, cureFaq],
  steps: [
    ...steps(cureFaq, [
      ['what', 'The Egyptian Cure Bank helps patients who cannot afford their treatment and have no health insurance. It covers check-ups, tests and scans, operations, prosthetics, and one-off or repeated treatment.', 'بنك الشفاء المصري بيساعد المرضى اللي مش قادرين على تكاليف علاجهم ومالهمش تأمين صحي. بيغطي الكشف والتحاليل والأشعة والعمليات والأجهزة التعويضية، والعلاج المتكرر أو لمرة واحدة.'],
      ['through', 'For now it deals with individuals through partner associations and charities, which study the case first. It does not yet take people directly.', 'حاليًا بيتعامل مع الأفراد من خلال الجمعيات والمؤسسات الأهلية المشاركة، وهي اللي بتدرس الحالة الأول. لسه مش بيتعامل مع الأفراد مباشرة.'],
    ]),
    ...steps(cureCriteria, [
      ['illness', 'Your illness must be one of those the bank covers.', 'لازم يكون مرضك من الأمراض اللي البنك بيساعد فيها.'],
      ['papers', 'Bring your medical reports, a copy of your ID card on both sides (a birth certificate for anyone under 18), a social research report from the social affairs office for your area, a printout from the insurance office, and a mobile number.', 'هات التقارير الطبية بتاعة الحالة، وصورة البطاقة من الوشين (أو شهادة ميلاد للي أقل من 18 سنة)، وبحث اجتماعي من أقرب شؤون اجتماعية لسكنك، وبرينت تأمينات من مكتب التأمينات، ورقم موبايل.'],
    ]),
    ...steps(cureFaq, [
      ['register', 'The medical reports must be recent. After the social research, call 16060 and press 3 to register the case. The bank’s staff then visit to check it.', 'التقارير الطبية لازم تكون حديثة. بعد البحث الاجتماعي، كلم 16060 واضغط 3 عشان تسجل الحالة. وبعدين مختصين من البنك بيراجعوا الحالة ميدانيًا.'],
      ['card', 'At a hospital or pharmacy, show your ID with the bank’s stamped letter.', 'في المستشفى أو الصيدلية، قدّم البطاقة ومعاها خطاب البنك مختوم بختمه.'],
      ['prescription', 'The first prescription is collected from the bank’s headquarters by the patient or a first-degree relative, with their national ID number. Later ones are sent to a pharmacy near you.', 'أول روشتة بتتسلم من مقر البنك، المريض أو قريب من الدرجة الأولى، ومعاه الرقم القومي. وبعد كده الروشتة بتتبعت إلكترونيًا لصيدلية قريبة منك.'],
      ['shortage', 'If a medicine is out of stock, wait and check the pharmacy again after a week, or take the available alternative.', 'لو الدوا مش موجود، استنى وارجع للصيدلية بعد أسبوع، أو خد البديل الموجود.'],
    ]),
    ...steps(cureCriteria, [
      ['contact', 'Its hotline is 16060. Its headquarters is at plot 44, Third Settlement, next to New Cairo Hospital.', 'الخط الساخن 16060، والمقر في قطعة 44 التجمع الثالث، جنب مستشفى القاهرة الجديدة.'],
    ]),
  ],
  notEstablished: [L('Which illnesses are covered', 'الأمراض اللي البنك بيغطيها'), L('How long registration takes', 'التسجيل بياخد قد إيه'), L('Which associations work with it near you', 'الجمعيات المشاركة القريبة منك')],
});

// ——— Magdi Yacoub Heart Foundation ———

const myf = L('Magdi Yacoub Heart Foundation (a charity)', 'مؤسسة مجدي يعقوب للقلب (مؤسسة أهلية)');

const myfAdmission = page('myf-patient-admission', myf,
  L('Magdi Yacoub Heart Foundation: steps to accept patients', 'مؤسسة مجدي يعقوب للقلب: خطوات قبول المرضى'),
  'https://myf-egypt.org/ar/',
  L('The papers a heart patient sends, the two ways to send them, and how long a reply takes. It does not establish who is accepted or whether treatment costs anything.', 'الورق اللي مريض القلب بيبعته، وطريقتين لإرساله، والرد بياخد قد إيه. المعلومات دي مش بتحدد مين بيتقبل ولا العلاج بفلوس ولا لأ.'));

const myfContact = page('myf-contact', myf,
  L('Magdi Yacoub Heart Foundation: contact', 'مؤسسة مجدي يعقوب للقلب: تواصل معنا'),
  'https://myf-egypt.org/contact-us',
  L('The Cairo office address and phone numbers. It does not establish the hours.', 'عنوان مكتب القاهرة وأرقام التليفون. المعلومات دي مش بتحدد المواعيد.'));

export const magdiYacoubHelp = procedure({
  id: 'charity-magdi-yacoub',
  category: 'help',
  title: L('Apply for heart treatment at the Magdi Yacoub Heart Foundation', 'التقديم على علاج القلب في مؤسسة مجدي يعقوب'),
  keywords: {
    en: ['magdi yacoub', 'aswan heart centre', 'aswan heart center', 'heart operation', 'heart surgery', 'child heart', 'congenital heart', 'heart treatment charity', 'mo2asaset magdy ya3coub'],
    ar: ['مجدي يعقوب', 'مجدى يعقوب', 'مؤسسة مجدي يعقوب', 'مركز أسوان للقلب', 'مركز اسوان للقلب', 'عملية قلب', 'عملية في القلب', 'قلب طفل', 'عيب خلقي في القلب', 'ثقب في القلب'],
  },
  audiences: ['egyptian'],
  sources: [myfAdmission, myfContact],
  steps: [
    ...steps(myfAdmission, [
      ['papers', 'Send a copy of the latest heart ultrasound report and the catheterisation report if there is one, a copy of your ID card and the children’s birth certificates, and a mobile number.', 'ابعت صورة من آخر تقرير موجات فوق صوتية على القلب وتقرير القسطرة لو موجود، وصورة البطاقة وشهادات ميلاد الأطفال، ورقم موبايل.'],
      ['post', 'Send them by express mail from the post office to: Aswan Heart Centre, Magdi Yacoub Heart Foundation, Kasr al-Hagar Street, Aswan.', 'ابعتهم بالبريد السريع من مكتب البريد على: مركز أسوان للقلب، مؤسسة مجدي يعقوب للقلب، شارع قصر الحجر، مدينة أسوان.'],
      ['online', 'Or send all the papers online through the foundation’s website.', 'أو ابعت كل الورق أونلاين من خلال موقع المؤسسة.'],
      ['reply', 'Expect a reply within 2 to 3 weeks.', 'استنى الرد خلال 2 لـ 3 أسابيع.'],
    ]),
    ...steps(myfContact, [
      ['contact', 'Its Cairo office is at 7 Aziz Abaza Street, off 26 July Street, Zamalek. Its phone numbers are 02 27365166 and 02 27365168.', 'مكتب القاهرة في 7 شارع عزيز أباظة متفرع من شارع 26 يوليو، الزمالك. التليفونات 02 27365166 و02 27365168.'],
    ]),
  ],
  notEstablished: [L('Who is accepted', 'مين بيتقبل'), L('Whether treatment costs anything', 'العلاج بفلوس ولا لأ'), L('The office hours', 'مواعيد المكتب'), nationality],
});

export const charityProcedures: Procedure[] = [resalaHelp, cureBankHelp, magdiYacoubHelp];
