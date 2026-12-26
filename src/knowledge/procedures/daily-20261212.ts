import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Daily coverage, 12 December 2026. Three sections of the Ministry of Interior's passports site (moi.gov.eg, already
 * trusted), read in a browser the same day: the foreign wife of an Egyptian acquiring Egyptian nationality, the
 * children of an Egyptian mother and a foreign father acquiring it, and which passports section in Cairo serves which
 * police district. None of them shows a publication date; their footer is dated 2019. A fee appears only where the
 * text states the amount. The English is a translation of the Arabic.
 *
 * Looked for and not found on a readable site of the trusted list: enrolling a foreign child in a school in Cairo,
 * registering a lease with the police, complaining about a taxi driver, which hospitals accept foreigners, where to
 * change money, and opening an InstaPay account. The passports sections of Giza and the other governorates are not
 * read yet.
 */
const READ = { publishedDate: null, checkedAt: '2026-12-12', reviewBy: '2027-01-11', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, ...READ });

const passports = L('Ministry of Interior, passports, emigration and nationality', 'وزارة الداخلية، الجوازات والهجرة والجنسية');
const since2019 = L('Whether anything changed since 2019', 'لو في حاجة اتغيرت من 2019');

// ——— Nationality for the foreign wife of an Egyptian ———

const wifeNationality = page('moi-nationality-foreign-wife', passports,
  L('Passports administration: a foreign wife of an Egyptian acquiring Egyptian nationality', 'الجوازات: طلب اكتساب الأجنبية زوجة المصري الجنسية المصرية'),
  'https://moi.gov.eg/passports/nationality/index/3',
  L('Who applies, the documents, the two-year wait and the fees for a foreign wife of an Egyptian to acquire Egyptian nationality. The footer is dated 2019, so check at the passports administration. It does not establish where exactly to hand in the form or whether the fees changed since.', 'مين يقدّم، والمستندات، ومدة السنتين، والرسوم عشان الأجنبية المتجوزة مصري تاخد الجنسية المصرية. التذييل مؤرخ 2019، فاتأكد في الجوازات. المعلومات دي مش بتحدد مكان تقديم النموذج بالظبط ولا لو الرسوم اتغيرت من وقتها.'));

export const nationalityForeignWife = procedure({
  id: 'nationality-foreign-wife',
  category: 'papers',
  title: L('Egyptian nationality for the foreign wife of an Egyptian', 'الجنسية المصرية للزوجة الأجنبية المتجوزة مصري'),
  keywords: {
    en: ['egyptian nationality', 'egyptian citizenship', 'citizenship through marriage', 'nationality through marriage', 'foreign wife nationality', 'married to an egyptian', 'naturalisation', 'naturalization', 'gensya masreya', 'el gensya el masreya', 'agnabeya metgawza masry'],
    ar: ['الجنسية المصرية', 'اكتساب الجنسية المصرية', 'جنسية مصرية', 'الجنسية بالزواج', 'متجوزة مصري', 'أجنبية متجوزة مصري', 'تجنيس'],
  },
  audiences: ['expat', 'egyptian'],
  sources: [wifeNationality],
  steps: steps(wifeNationality, [
    ['who', 'The wife applies with her husband present, or their legal agent applies with a special power of attorney for passports and nationality, and signs the form made for it.', 'الزوجة بتقدّم الطلب في حضور جوزها، أو وكيلهم القانوني بتوكيل خاص بالجوازات والجنسية، وبتوقّع على النموذج المعد لكده.'],
    ['marriage', 'Bring the marriage contract issued by the Egyptian authorities.', 'هات عقد الزواج الصادر من السلطات المصرية.'],
    ['husband', 'Bring proof the husband is Egyptian, such as his birth certificate and his father’s. The grandfather’s may be asked for in some cases, depending on the father’s age.', 'هات ما يثبت إن الزوج مصري، زي شهادة ميلاده وشهادة ميلاد والده. وممكن يطلبوا شهادة ميلاد الجد في بعض الحالات حسب سن والد الزوج.'],
    ['photos', 'Bring 4 photos of the wife and a recent photo of the husband.', 'هات 4 صور للزوجة وصورة شخصية حديثة للزوج.'],
    ['passport', 'Bring the wife’s foreign passport with a valid residence in it, and her birth certificate if she was born in Egypt.', 'هات جواز سفر الزوجة الأجنبي وفيه إقامة سارية، وشهادة ميلادها لو مولودة في مصر.'],
    ['declaration', 'The husband declares in person that the marriage continues without separation during the two years.', 'الزوج بيقر بنفسه إن العلاقة الزوجية مستمرة من غير انفصال خلال السنتين.'],
    ['widow', 'If the husband dies within the two years, his widow brings his death certificate, an official inheritance declaration, and an official statement that she has not remarried since.', 'لو الزوج اتوفى خلال السنتين، أرملته بتقدّم شهادة وفاته وإعلام وراثة رسمي وإقرار رسمي إنها ما اتجوزتش بعده.'],
    ['two-years', 'She acquires Egyptian nationality two years after the date she declared she wants it, as long as the marriage did not end before then (except by the husband’s death) and the Minister of Interior did not issue a reasoned decision refusing it.', 'بتاخد الجنسية المصرية بعد سنتين من تاريخ إعلان رغبتها، بشرط إن الجواز مايكونش انتهى قبل السنتين (إلا بوفاة الزوج) ومايكونش وزير الداخلية أصدر قرار مسبب بحرمانها منها.'],
  ]),
  fees: [
    { id: 'development', label: L('Development fee on the application', 'رسم التنمية على الطلب'), amountEgp: 10000.55, sourceId: wifeNationality.id },
    { id: 'certificate', label: L('Nationality certificate', 'رسم شهادة الجنسية'), amountEgp: 6, sourceId: wifeNationality.id },
  ],
  notEstablished: [L('Where exactly to hand in the form', 'مكان تقديم النموذج بالظبط'), L('The stamp duties added to the fees', 'قيمة الدمغات المضافة على الرسوم'), since2019],
});

// ——— Nationality for the children of an Egyptian mother ———

const motherNationality = page('moi-nationality-egyptian-mother', passports,
  L('Passports administration: Egyptian nationality for the children of an Egyptian mother and a foreign father', 'الجوازات: منح الجنسية المصرية لأبناء الأم المصرية زوجة غير المصري'),
  'https://moi.gov.eg/passports/nationality/index/7',
  L('Who applies, the documents, the one-year wait and the fees for a child of an Egyptian mother and a foreign father to be granted Egyptian nationality. The footer is dated 2019, so check at the passports administration. It does not establish where exactly to hand in the form or whether the fees changed since.', 'مين يقدّم، والمستندات، ومدة السنة، والرسوم عشان ابن الأم المصرية من أب أجنبي ياخد الجنسية المصرية. التذييل مؤرخ 2019، فاتأكد في الجوازات. المعلومات دي مش بتحدد مكان تقديم النموذج بالظبط ولا لو الرسوم اتغيرت من وقتها.'));

export const nationalityEgyptianMother = procedure({
  id: 'nationality-egyptian-mother',
  category: 'papers',
  title: L('Egyptian nationality for children of an Egyptian mother and a foreign father', 'الجنسية المصرية لأولاد الأم المصرية من أب أجنبي'),
  keywords: {
    en: ['egyptian mother', 'mother is egyptian', 'child of an egyptian mother', 'children of an egyptian mother', 'foreign father', 'nationality for my children', 'citizenship for my children', 'dual nationality', 'omo masreya', 'gensya lel awlad'],
    ar: ['أم مصرية', 'الأم المصرية', 'أمه مصرية', 'أمهم مصرية', 'أولاد المصرية', 'أبناء الأم المصرية', 'أب أجنبي', 'أبوه أجنبي', 'جنسية الأولاد', 'جنسية لأولادي', 'مزدوج الجنسية'],
  },
  audiences: ['expat', 'egyptian'],
  sources: [motherNationality],
  steps: steps(motherNationality, [
    ['who', 'An adult applies for themselves, or through a lawyer with a special power of attorney for nationality. For a minor, the mother or the legal guardian applies, or an agent of either with such a power of attorney. The application is on the form made for it.', 'لو بالغ بيقدّم بنفسه أو بوكيل قانوني بتوكيل خاص بالجنسية. ولو قاصر بتقدّم والدته أو الولي الشرعي أو وكيل أي حد فيهم بتوكيل خاص بالجنسية. الطلب على النموذج المعد لكده.'],
    ['child-papers', 'Bring the child’s birth certificate and foreign passport, with a copy of each, and 4 photos of the child.', 'هات شهادة ميلاد الابن (طالب المنح) وجواز سفره الأجنبي وصورة من كل واحد، و4 صور له.'],
    ['record', 'From age 16, bring a criminal record certificate.', 'لو سنه 16 سنة أو أكتر هات صحيفة الحالة الجنائية.'],
    ['mother', 'Bring the Egyptian mother’s birth certificate and her father’s, with a copy of each. The grandfather’s may be asked for in some cases, depending on the mother’s age.', 'هات شهادة ميلاد الأم المصرية وشهادة ميلاد والدها وصورة من كل واحدة. وممكن يطلبوا شهادة ميلاد الجد في بعض الحالات حسب سن الأم.'],
    ['marriage', 'Bring the official marriage contract of the Egyptian mother and the foreign father.', 'هات عقد الزواج الرسمي للأم المصرية من الأب الأجنبي.'],
    ['one-year', 'The nationality is acquired one year after the date of declaring the wish, unless the Minister of Interior issues a reasoned decision refusing it.', 'الجنسية بتتكسب بعد سنة من تاريخ إعلان الرغبة، إلا لو وزير الداخلية أصدر قرار مسبب بالرفض.'],
    ['after', 'After the year, the applicant gets a notice to the civil status office to issue an Egyptian birth certificate and national ID card, and a notice to the conscription office for exemption from military service, which applies to people with two nationalities. An Egyptian passport can be issued on request.', 'بعد السنة بيتسلم إخطار للأحوال المدنية لاستخراج شهادة ميلاد مصرية وبطاقة رقم قومي، وإخطار للتجنيد للإعفاء من الخدمة العسكرية المقرر لمزدوجي الجنسية. ولو طلب جواز سفر مصري بيتأشر له بكده.'],
    ['keep', 'The child does not have to give up their original nationality.', 'مش شرط الابن يتنازل عن جنسيته الأصلية.'],
  ]),
  fees: [
    { id: 'development', label: L('Development fee on the application', 'رسم التنمية على الطلب'), amountEgp: 10000.55, sourceId: motherNationality.id },
    { id: 'certificate', label: L('Nationality certificate', 'رسم شهادة الجنسية'), amountEgp: 6, sourceId: motherNationality.id },
  ],
  notEstablished: [L('Where exactly to hand in the form', 'مكان تقديم النموذج بالظبط'), L('The stamp duties added to the fees', 'قيمة الدمغات المضافة على الرسوم'), since2019],
});

// ——— Which passports section in Cairo ———

const cairoSections = page('moi-passports-cairo-sections', passports,
  L('Passports administration: the passports sections of Cairo governorate', 'الجوازات: أقسام محافظة القاهرة'),
  'https://moi.gov.eg/Passports/Home/CairoGovernmentDepartments',
  L('Which passports section in Cairo issues passports for which police districts, and the two that also handle residence for foreigners. The footer is dated 2019, so check before you go. It does not establish the hours of each section or the sections of Giza and other governorates.', 'أنهي قسم جوازات في القاهرة بيطلع الباسبور لأنهي أقسام شرطة، والقسمين اللي بيعملوا كمان إقامة الأجانب. التذييل مؤرخ 2019، فاتأكد قبل ما تروح. المعلومات دي مش بتحدد مواعيد كل قسم ولا أقسام الجيزة وباقي المحافظات.'));

export const passportOfficesCairo = procedure({
  id: 'passport-offices-cairo',
  category: 'travel',
  title: L('Which passports office in Cairo serves your area', 'أنهي قسم جوازات في القاهرة تابع لمنطقتك'),
  keywords: {
    en: ['passport office', 'passports office', 'nearest passport office', 'which passport office', 'passport office in cairo', 'passport office near me', 'city stars passport', 'madinaty passport office', 'new cairo passport office', 'qesm gawazat', 'maktab el gawazat'],
    ar: ['قسم جوازات', 'قسم الجوازات', 'مكتب الجوازات', 'أقرب جوازات', 'جوازات منطقتي', 'جوازات مدينتي', 'جوازات سيتي ستارز', 'جوازات مكسيم', 'جوازات القاهرة الجديدة', 'جوازات مصر الجديدة', 'جوازات روض الفرج', 'جوازات حدائق القبة', 'جوازات دار السلام', 'جوازات 15 مايو', 'جوازات الأميرية', 'جوازات البعوث'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [cairoSections],
  steps: steps(cairoSections, [
    ['rule', 'Inside Egypt, apply for a passport at the passports administration or the branch for the address on your national ID card, or for the area of your government job. Abroad, apply at the Egyptian consulate.', 'جوه مصر قدّم على الباسبور في الإدارة العامة للجوازات أو الفرع التابع للعنوان اللي في بطاقة الرقم القومي، أو لمكان شغلك الحكومي. وبره مصر في القنصلية المصرية.'],
    ['abbasiya', 'Abbasiya (headquarters, at the Police Academy building): residents of El Waili district, people with two nationalities, and emigrants.', 'العباسية (ديوان الإدارة في مبنى أكاديمية الشرطة): سكان قسم الوايلي، ومزدوجي الجنسية، والمهاجرين.'],
    ['heliopolis', 'Heliopolis (in El Nozha police station): Nozha, Heliopolis, Obour, Badr, Ain Shams and Salam City.', 'مصر الجديدة (في مبنى قسم شرطة النزهة): النزهة، مصر الجديدة، العبور، بدر، عين شمس، مدينة السلام.'],
    ['bouth', 'El Bouth El Islamiya (in the Bouth city building, El Darrasa): Zaher, Gamaleya, Khalifa, Bab El Shaareya, Darb El Ahmar, Mousky, Manshiyet Nasser and Mokattam.', 'البعوث الإسلامية (مبنى مدينة البعوث بالدراسة): الظاهر، الجمالية، الخليفة، باب الشعرية، الدرب الأحمر، الموسكي، منشأة ناصر، المقطم.'],
    ['qubba', 'Hadayek El Qubba (in its police station): Hadayek El Qubba, Sharabeya, Zawya El Hamra and Marg.', 'حدائق القبة (في مبنى قسم الشرطة): حدائق القبة، الشرابية، الزاوية الحمرا، المرج.'],
    ['rod-el-farag', 'Rod El Farag (in its police station): Rod El Farag, Shubra, Sahel, Boulaq, Azbakeya, Abdeen and Sayeda Zeinab.', 'روض الفرج (في قسم الشرطة): روض الفرج، شبرا، الساحل، بولاق، الأزبكية، عابدين، السيدة زينب.'],
    ['may-15', '15 May (in the city authority building): Helwan, Tebbin, 15 May and Maasara.', '15 مايو (في جهاز المدينة): حلوان، التبين، 15 مايو، المعصرة.'],
    ['amireya', 'Amireya (in the Amireya police complex): Amireya, Zeitoun and Matareya.', 'الأميرية (مجمع شرطة الأميرية بالسواح): الأميرية، الزيتون، المطرية.'],
    ['dar-el-salam', 'Dar El Salam: Dar El Salam, Old Cairo, Maadi and Basateen.', 'دار السلام: دار السلام، مصر القديمة، المعادي، البساتين.'],
    ['madinaty', 'Madinaty (in the police complex in Madinaty, New Cairo): passports for citizens and residence for foreigners living in Fifth Settlement, First Settlement, Katameya and Shorouk.', 'مدينتي (المجمع الشرطي بمدينتي بالقاهرة الجديدة): جوازات السفر للمواطنين والإقامة للأجانب المقيمين في التجمع الخامس والتجمع الأول والقطامية والشروق.'],
    ['new-cairo', 'New Cairo (Third Settlement, next to New Nozha traffic): passports for citizens and residence for foreigners in First Settlement (except Rehab and Madinaty), Fifth Settlement and Katameya.', 'القاهرة الجديدة (التجمع التالت جنب مرور النزهة الجديدة): استخراج وتجديد جوازات السفر للمواطنين والإقامة للأجانب في التجمع الأول (ما عدا الرحاب ومدينتي) والتجمع الخامس والقطامية.'],
    ['malls', 'There are also passports desks at City Stars mall in Nasr City and Maxim mall in New Cairo, and a mobile unit that visits main squares and sports clubs in Cairo.', 'وفي كمان مندوبية جوازات في سيتي ستارز بمدينة نصر ومندوبية في مكسيم مول بالقاهرة الجديدة، ووحدة سيارات متنقلة بتلف على الميادين الرئيسية والنوادي في القاهرة.'],
    ['special', 'Investors and their families go to the section at the investment authority building on Salah Salem street. Armed forces officers and police officers and their families have their own sections.', 'المستثمرين وأسرهم ليهم قسم في مبنى هيئة الاستثمار بشارع صلاح سالم. وضباط القوات المسلحة والشرطة وأسرهم ليهم أقسام خاصة بيهم.'],
  ]),
  notEstablished: [L('The hours of each section', 'مواعيد كل قسم'), L('The passports sections of Giza and the other governorates', 'أقسام جوازات الجيزة وباقي المحافظات'), since2019],
});

export const dailyCoverage20261212: Procedure[] = [nationalityForeignWife, nationalityEgyptianMother, passportOfficesCairo];
