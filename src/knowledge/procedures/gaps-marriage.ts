import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Marriage between two Egyptians (at the end), and marriage involving a foreigner, from two notices of required papers posted at the offices that handle it: the
 * foreigners' marriage office, and the real estate registry office at 57 Ramses Street, Cairo (the exception
 * request). The founder photographed them in late November 2026; the copies are in docs/source-photos. Neither
 * notice shows a date. The English is a translation of the Arabic.
 *
 * Not readable or not photographed, so left out: the lines under the glare on the foreigners' office notice (about
 * an embassy certificate that does not state religion) and its back side (a divorced or widowed foreign woman).
 */
const READ = { publishedDate: null, checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const notice = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, ...READ });

const foreignersOffice = notice('notice-foreigners-marriage', L('The office for marriages with foreigners', 'مكتب توثيق زواج الأجانب'),
  L('Papers required for a marriage involving a foreigner', 'الأوراق المطلوبة لزواج الأجانب'),
  'notice:foreigners-marriage-office',
  L('The papers for an Egyptian man marrying a foreign woman, an Egyptian woman marrying a foreign man, and two foreigners. It shows no date and states no fees.', 'ورق زواج المصري من أجنبية، والمصرية من أجنبي، والأجنبية من الأجنبي. من غير تاريخ ومن غير رسوم.'));

const ramsesOffice = notice('notice-ramses-exception', L('Real estate registry office, 57 Ramses Street, Cairo', 'مكتب الشهر العقاري، 57 شارع رمسيس'),
  L('Papers required for an exception to the marriage contract conditions', 'الأوراق المطلوبة لاستثناء عقود الزواج'),
  'notice:ramses-registry-office',
  L('The papers for the exception request, for an Egyptian woman marrying a foreign man. It shows no date and does not say how long the answer takes.', 'ورق طلب الاستثناء لزواج المصرية من أجنبي. من غير تاريخ ومش بيحدد الرد بياخد قد إيه.'));

const youm7 = L('Youm7, a news site', 'اليوم السابع، موقع إخباري');
const officeMoved = { id: 'youm7-foreigners-office-moved-2026-12-13', publisher: youm7, title: L('The office for marriages with foreigners reopens after moving', 'مكتب توثيق زواج الأجانب يستقبل جمهوره بعد نقله'),
  url: 'https://www.youm7.com/story/2025/5/7/%D9%85%D9%83%D8%AA%D8%A8-%D8%AA%D9%88%D8%AB%D9%8A%D9%82-%D8%B2%D9%88%D8%A7%D8%AC-%D8%A7%D9%84%D8%A3%D8%AC%D8%A7%D9%86%D8%A8-%D9%8A%D8%B3%D8%AA%D9%82%D8%A8%D9%84-%D8%AC%D9%85%D9%87%D9%88%D8%B1%D9%87-%D8%A7%D9%84%D8%B3%D8%A8%D8%AA-%D8%A7%D9%84%D9%85%D9%82%D8%A8%D9%84-%D8%A8%D8%B9%D8%AF-%D9%86%D9%82%D9%84%D9%87/6977321',
  scope: L('Where the office has been since 10 May 2025. It does not give the hours.', 'المكتب مكانه فين من 10 مايو 2025. من غير مواعيد.'), ...READ, publishedDate: '2025-05-07' } satisfies Source;
const nationalities = { id: 'youm7-exception-nationalities-2026-12-13', publisher: youm7, title: L('Papers for two foreigners marrying, and who needs an exception', 'الأوراق المطلوبة لزواج الأجنبية من أجنبي، ومين محتاج استثناء'),
  url: 'https://www.youm7.com/story/2025/7/12/%D8%A7%D9%84%D8%A3%D9%88%D8%B1%D8%A7%D9%82-%D8%A7%D9%84%D9%85%D8%B7%D9%84%D9%88%D8%A8%D8%A9-%D9%84%D8%B2%D9%88%D8%A7%D8%AC-%D8%A7%D9%84%D8%A3%D8%AC%D9%86%D8%A8%D9%8A%D8%A9-%D9%85%D9%86-%D8%A3%D8%AC%D9%86%D8%A8%D9%8A-%D8%AF%D8%A7%D8%AE%D9%84-%D9%85%D8%B5%D8%B1-%D8%A8%D8%A7%D9%84%D8%B9%D8%A7%D8%B5%D9%85%D8%A9-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D9%8A%D8%A9/7053317',
  scope: L('Which nationalities go to 57 Ramses Street for an exception, and the extra rule for some divorced foreign women. The list of nationalities is not complete.', 'أنهي جنسيات بتروح 57 شارع رمسيس للاستثناء، والشرط الزيادة لبعض المطلقات الأجنبيات. قائمة الجنسيات مش كاملة.'), ...READ, publishedDate: '2025-07-12' } satisfies Source;
const officeStep = steps(officeMoved, [
  ['office', 'Since May 2025 the office for marriages with foreigners has been in the New Administrative Capital: second neighbourhood, third residential district.', 'من مايو 2025 مكتب توثيق زواج الأجانب في العاصمة الإدارية الجديدة: المجاورة التانية، الحي السكني التالت.'],
]);
const MARRIAGE_AUDIENCES = ['egyptian', 'expat', 'tourist'] as const;

const medical: [string, string, string] = ['medical', 'Bring two pre-marriage medical check certificates, one for each of you, from a government hospital or health centre. One issued abroad must be legalised by the Egyptian embassy there and then by the Egyptian Ministry of Foreign Affairs.', 'هاتوا شهادتين فحص طبي للمقبلين على الزواج من مستشفى أو مركز صحي حكومي. اللي طالعة من بره مصر لازم تتصدق من السفارة المصرية هناك وبعدين الخارجية المصرية.'];
const witnesses: [string, string, string] = ['witnesses', 'Bring two witnesses and five personal photos of the couple.', 'هاتوا 2 شهود و5 صور شخصية للزوجين.'];
const unknownFees = L('The office’s fees', 'رسوم المكتب');
const officeHours = L('The office’s hours', 'مواعيد المكتب');

export const marriageForeignWife = procedure({
  id: 'marriage-foreign-wife',
  category: 'papers',
  title: L('Marry a foreign woman in Egypt (Egyptian groom)', 'جواز المصري من أجنبية: الورق المطلوب'),
  keywords: {
    en: ['marry a foreigner', 'marry a foreign woman', 'marry a foreign girl', 'foreign bride', 'marriage to a foreigner', 'get married to a foreigner', 'atgawez agnabeya'],
    ar: ['زواج الأجانب', 'اتجوز أجنبية', 'الزواج من أجنبية', 'جواز من أجنبية', 'عروسة أجنبية'],
  },
  audiences: [...MARRIAGE_AUDIENCES],
  sources: [foreignersOffice, officeMoved],
  steps: [...officeStep, ...steps(foreignersOffice, [
    ['embassy', 'She brings a no-objection certificate from her embassy in Egypt, legalised by the Egyptian Ministry of Foreign Affairs, showing her religion and marital status.', 'العروسة تجيب شهادة عدم ممانعة من سفارتها في مصر، مصدقة من الخارجية المصرية، ومبين فيها الديانة والحالة الاجتماعية.'],
    ['passport', 'She brings her passport with a valid residence. Ask the head of the office about the residence.', 'جواز سفر العروسة وفيه إقامة سارية. اسأل رئيس المكتب بخصوص الإقامة.'],
    medical,
    witnesses,
    ['groom', 'He brings his national ID card and birth certificate.', 'العريس يجيب بطاقته وشهادة ميلاده.'],
    ['libya', 'If one of you is Libyan, ask the head of the office first.', 'لو حد من الطرفين ليبي، ارجعوا لرئيس المكتب الأول.'],
  ])],
  notEstablished: [unknownFees, officeHours, L('What a divorced or widowed foreign woman adds', 'الأجنبية المطلقة أو الأرملة بتزود إيه')],
});

export const marriageForeignHusband = procedure({
  id: 'marriage-foreign-husband',
  category: 'papers',
  title: L('Marry a foreign man in Egypt (Egyptian bride)', 'جواز المصرية من أجنبي: الورق المطلوب'),
  keywords: {
    en: ['marry a foreign man', 'marry an american', 'foreign groom', 'egyptian woman marry foreigner', 'atgawez agnaby'],
    ar: ['اتجوز أجنبي', 'أتجوز أمريكاني', 'الزواج من أجنبي', 'جواز من أجنبي', 'عريس أجنبي'],
  },
  audiences: [...MARRIAGE_AUDIENCES],
  sources: [foreignersOffice, officeMoved, nationalities],
  steps: [...officeStep, ...steps(foreignersOffice, [
    ['embassy', 'He brings a no-objection certificate from his embassy in Egypt, legalised by the Egyptian Ministry of Foreign Affairs. It must show his religion, job, income, address, marital status, number of children (or that he has none), and date and place of birth.', 'العريس يجيب شهادة عدم ممانعة من سفارته في مصر، مصدقة من الخارجية المصرية، ومبين فيها الديانة والمهنة والدخل ومحل الإقامة والحالة الاجتماعية وعدد الأبناء (ولو مفيش يتكتب) وتاريخ ومحل الميلاد.'],
    ['passport', 'He brings his passport with a valid residence.', 'جواز سفر العريس وفيه إقامة سارية.'],
    medical,
    witnesses,
    ['bride', 'She brings her national ID card and computerised birth certificate, plus the divorce record if divorced, or the former husband’s death record if widowed.', 'العروسة تجيب بطاقتها وشهادة ميلاد مميكنة، وقيد الطلاق لو مطلقة، أو قيد وفاة الزوج السابق لو أرملة.'],
    ['christian', 'A Christian Egyptian brings a certificate of no impediment to marriage from the Cathedral, then legalised by the security directorate.', 'المصري المسيحي يقدم شهادة خلو موانع من الكاتدرائية، وبعدين تتصدق من مديرية الأمن.'],
    ['libya-jordan', 'If one of you is Libyan, or the groom is Jordanian, ask the head of the office first.', 'لو حد من الطرفين ليبي، أو العريس أردني، ارجعوا لرئيس المكتب الأول.'],
    ['exception', 'An exception request is needed instead if he cannot attend, there is an age difference, or his embassy certificate is missing one of the items above.', 'بيلزم طلب استثناء لو العريس مش هيحضر، أو فيه فارق سن، أو شهادة سفارته ناقصها أي بند من اللي فوق.'],
  ]), ...steps(nationalities, [
    ['nationalities', 'Some embassies, among them the American, British, Canadian, Austrian and Tunisian, give only a sworn statement and not an approval, so the bride first goes to 57 Ramses Street for an exception.', 'بعض السفارات، منها الأمريكية والبريطانية والكندية والنمساوية والتونسية، بتدي إقرار مش موافقة، فالعروسة بتروح الأول 57 شارع رمسيس تعمل استثناء.'],
  ])],
  notEstablished: [unknownFees, officeHours],
});

export const marriageTwoForeigners = procedure({
  id: 'marriage-two-foreigners',
  category: 'papers',
  title: L('Two foreigners marrying in Egypt', 'جواز أجنبي من أجنبية في مصر'),
  keywords: {
    en: ['two foreigners marry', 'foreigners getting married in egypt', 'we are both foreigners marriage', 'destination marriage'],
    ar: ['أجنبي من أجنبية', 'جواز اتنين أجانب', 'أجانب يتجوزوا في مصر'],
  },
  audiences: ['expat', 'tourist'],
  sources: [foreignersOffice, officeMoved],
  steps: [...officeStep, ...steps(foreignersOffice, [
    ['embassy', 'Each of you brings a no-objection certificate from your embassy in Egypt, legalised by the Egyptian Ministry of Foreign Affairs, showing marital status.', 'كل واحد فيكم يجيب شهادة عدم ممانعة من سفارته في مصر، مصدقة من الخارجية المصرية، ومبين فيها الحالة الاجتماعية.'],
    ['passport', 'Each brings a passport with a valid tourist residence, or showing arrival.', 'جواز سفر لكل واحد وفيه إقامة سياحية سارية أو ما يأكد الوصول.'],
    medical,
    witnesses,
  ])],
  notEstablished: [unknownFees, officeHours, L('What a divorced or widowed foreign woman adds', 'الأجنبية المطلقة أو الأرملة بتزود إيه')],
});

export const marriageException = procedure({
  id: 'marriage-exception',
  category: 'papers',
  title: L('Marriage exception request (istithna) to marry a foreign man', 'طلب استثناء عقد الزواج من أجنبي'),
  keywords: {
    en: ['marriage exception', 'istithna', 'istisna', 'estesna', 'age difference marriage foreigner', '25 years age difference'],
    ar: ['استثناء الزواج', 'طلب استثناء', 'استثناء عقود الزواج', 'فرق السن في جواز الأجنبي'],
  },
  audiences: [...MARRIAGE_AUDIENCES],
  sources: [ramsesOffice, foreignersOffice, nationalities],
  steps: [
    ...steps(foreignersOffice, [
      ['when', 'It is needed for an Egyptian woman marrying a foreign man when he cannot attend, there is an age difference, or his embassy certificate is missing a required item.', 'بيلزم للمصرية اللي هتتجوز أجنبي لو هو مش هيحضر، أو فيه فارق سن، أو شهادة سفارته ناقصها بند مطلوب.'],
    ]),
    ...steps(nationalities, [
      ['who-nationalities', 'It is asked of grooms from countries whose embassy gives only a sworn statement, among them the United States, Britain, Canada, Austria and Tunisia. It is made at 57 Ramses Street.', 'بيتطلب لو العريس من بلد سفارتها بتدي إقرار بس، منها أمريكا وبريطانيا وكندا والنمسا وتونس. وبيتعمل في 57 شارع رمسيس.'],
    ]),
    ...steps(ramsesOffice, [
      ['request', 'Either of you, or your agent, files the request on the office’s form. If he files it, she gives a notarised statement that she agrees to marry him. A foreigner who does not speak Arabic well brings a translator.', 'أي حد فيكم أو وكيله يقدم الطلب على نموذج المكتب. لو العريس هو اللي بيقدم، العروسة تقدم إقرار موثق بموافقتها. والأجنبي اللي مش بيجيد العربي ييجي معاه مترجم.'],
      ['embassy', 'His embassy’s approval certificate, legalised by the Egyptian Ministry of Foreign Affairs, showing his financial and social status, place of birth, address, name, nationality and religion. Original and copy.', 'شهادة موافقة سفارته مصدقة من الخارجية المصرية، وفيها الحالة المالية والاجتماعية ومحل الميلاد والعنوان والاسم والجنسية والديانة. أصل وصورة.'],
      ['passport', 'Two copies of his passport, with a certified translation bearing the eagle stamp.', 'صورتين من جواز سفره، ومعاه ترجمة معتمدة بختم النسر.'],
      ['bride', 'Her birth certificate (original and copy), two copies of her national ID, and two copies of her father’s ID. If her father has died, his death certificate (original and copy).', 'شهادة ميلاد العروسة (أصل وصورة)، وصورتين من بطاقتها، وصورتين من بطاقة والدها. ولو والدها متوفي، أصل شهادة وفاته وصورة.'],
      ['earlier', 'If she was married before: the original divorce certificate, or for a widow the former husband’s death certificate and the marriage certificate, with copies.', 'لو اتجوزت قبل كده: أصل شهادة الطلاق، أو للأرملة شهادة وفاة الزوج السابق وشهادة الجواز، مع صور.'],
      ['urfi', 'If you have an unregistered (urfi) marriage contract, bring the original and a copy. The name must match the passport, and it shows the advance and deferred dowry.', 'لو بينكم عقد عرفي، هاتوا الأصل وصورة، والاسم مطابق لجواز السفر، وفيه المقدم والمؤخر.'],
      ['age', 'If the age difference is more than 25 years: National Bank of Egypt group B investment certificates for 50,000 pounds in her name (original and copy), with the bank’s original receipt showing he deposited the money.', 'لو فرق السن أكتر من 25 سنة: شهادات استثمار البنك الأهلي المصري المجموعة (ب) باسم العروسة بمبلغ 50 ألف جنيه (أصل وصورة)، ومعاها أصل إيصال إيداع باسم العريس من البنك.'],
      ['absent', 'If he will not attend the notarisation: the original power of attorney and a copy, legalised by the Egyptian consulate where it was made and by the Egyptian Ministry of Foreign Affairs.', 'لو العريس مش هيحضر التوثيق: أصل التوكيل وصورة، مصدق من القنصلية المصرية في بلد التوكيل ومن الخارجية المصرية.'],
      ['attend', 'She and her father attend to state their consent. If either cannot, bring a notarised statement of their consent and that they know his financial and social status.', 'العروسة ووالدها لازم يحضروا عشان يقروا بالموافقة. ولو حد فيهم مش هيحضر، إقرار موثق بموافقتهم وعلمهم بالحالة المالية والاجتماعية للعريس.'],
      ['islam', 'He brings a certificate from Al-Azhar confirming he is Muslim, or a declaration of conversion to Islam.', 'العريس يقدم شهادة تأكيد إسلام من الأزهر أو إشهار إسلام.'],
      ['free', 'The exception procedure has no fees.', 'إجراءات الاستثناء من غير رسوم.'],
    ]),
  ],
  notEstablished: [L('How long the answer takes', 'الرد بياخد قد إيه'), L('Whether the 50,000 pound amount has changed', 'لو مبلغ الـ50 ألف اتغير'), L('What applies when the Egyptian bride is not Muslim', 'إيه اللي بينطبق لو العروسة مش مسلمة')],
});

// ——— Two Egyptians ———
// Read on 13 December 2026 from news pages; no official page listing these papers was found. The witnesses and the
// guardian come from a religious ruling, not from a statute, and the step says whose ruling it is.

const elbalad = L('Sada El-Balad, a news site', 'صدى البلد، موقع إخباري');
const ageAndPapers = { id: 'youm7-marriage-papers-2026-12-13', publisher: youm7, title: L('The papers a couple brings to marry', 'أوراق مطلوبة من العروسين لإتمام الزواج'),
  url: 'https://www.youm7.com/story/2023/4/17/%D9%84%D9%85%D8%AD%D8%A9-%D9%82%D8%A7%D9%86%D9%88%D9%86%D9%8A%D8%A9-%D8%A3%D9%88%D8%B1%D8%A7%D9%82-%D9%85%D8%B7%D9%84%D9%88%D8%A8%D8%A9-%D9%85%D9%86-%D8%A7%D9%84%D8%B9%D8%B1%D9%88%D8%B3%D9%8A%D9%86-%D9%84%D8%A5%D8%AA%D9%85%D8%A7%D9%85-%D8%A7%D9%84%D8%B2%D9%88%D8%A7%D8%AC-%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%8A%D9%87%D8%A7/6153087',
  scope: L('The minimum age, the photos, the ID cards and the health certificates.', 'أقل سن، والصور، والبطايق، والشهادات الصحية.'), ...READ, publishedDate: '2023-04-17' } satisfies Source;
const medicalCheck = { id: 'youm7-marriage-medical-check-2026-12-13', publisher: youm7, title: L('The pre-marriage medical check initiative', 'مبادرة فحص المقبلين على الزواج'),
  url: 'https://www.youm7.com/story/2026/7/21/%D9%83%D9%84-%D9%85%D8%A7-%D8%AA%D8%B1%D9%8A%D8%AF-%D9%85%D8%B9%D8%B1%D9%81%D8%AA%D9%87-%D8%B9%D9%86-%D9%85%D8%A8%D8%A7%D8%AF%D8%B1%D8%A9-%D9%81%D8%AD%D8%B5-%D8%A7%D9%84%D9%85%D9%82%D8%A8%D9%84%D9%8A%D9%86-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%B2%D9%88%D8%A7%D8%AC/7488343',
  scope: L('Where the check is done, what to bring, when to do it and how long the certificate lasts. It states no fee.', 'الفحص بيتعمل فين، وتاخد إيه معاك، وتعمله إمتى، والشهادة سارية قد إيه. من غير رسوم.'), ...READ, publishedDate: '2026-07-21' } satisfies Source;
const documentList = { id: 'elbalad-marriage-document-2026-12-13', publisher: elbalad, title: L('Conditions and papers for a marriage document', 'شروط وأوراق وثيقة الزواج'),
  url: 'https://www.elbalad.news/5863879',
  scope: L('Copies of the IDs, the bride’s agent, and the papers for a divorced or widowed bride.', 'صور البطايق، ووكيل الزوجة، وورق المطلقة أو الأرملة.'), ...READ, publishedDate: '2023-07-30' } satisfies Source;
const fatwa = { id: 'elbalad-marriage-conditions-fatwa-2026-12-13', publisher: elbalad, title: L('What a valid marriage needs, from Dar al-Ifta and Al-Azhar scholars', 'شروط النكاح الصحيح من دار الإفتاء وعلماء الأزهر'),
  url: 'https://www.elbalad.news/4071971',
  scope: L('The religious conditions of a guardian and two witnesses. It is not the text of a law.', 'شرط الولي والشاهدين شرعاً. مش نص قانون.'), ...READ, publishedDate: '2019-11-26' } satisfies Source;

export const marriageEgyptians = procedure({
  id: 'marriage-egyptians',
  category: 'papers',
  title: L('Two Egyptians marrying: the papers for the maazoun', 'كتب الكتاب بين مصريين: الورق المطلوب للمأذون'),
  keywords: {
    en: ['atgawez', 'netgawez', '3ayez atgawez', 'marriage papers', 'two egyptians marry', 'get married in egypt', 'maazoun', 'katb el ketab', 'wedding papers', 'netgawez', 'nktb el ketab'],
    ar: ['كتب الكتاب', 'ورق المأذون', 'المأذون', 'عقد القران', 'ورق الجواز', 'نتجوز', 'عايزة اتجوز', 'اتجوز'],
  },
  audiences: ['egyptian'],
  sources: [ageAndPapers, medicalCheck, documentList, fatwa],
  steps: [
    ...steps(ageAndPapers, [
      ['age', 'Both of you must be at least 18. A marriage under that age cannot be documented.', 'لازم انتو الاتنين تكونوا 18 سنة على الأقل. الجواز قبل السن ده مينفعش يتوثق.'],
    ]),
    ...steps(medicalCheck, [
      ['medical', 'Each of you does the pre-marriage medical check at a Ministry of Health primary care unit or centre, at least 14 days before the wedding. Certificates from hospitals or private labs are not accepted.', 'كل واحد فيكم يعمل الفحص الطبي للمقبلين على الزواج في وحدة أو مركز رعاية أولية تابع لوزارة الصحة، قبل الفرح بـ14 يوم على الأقل. شهادات المستشفيات والمعامل الخاصة مش مقبولة.'],
      ['medical-bring', 'Take your national ID and a recent photo to the check. The certificate lasts 6 months and goes to the maazoun. Call 105 or 15335 to find a unit.', 'خد معاك البطاقة وصورة شخصية حديثة. الشهادة سارية 6 شهور وبتتقدم للمأذون. اتصل بـ105 أو 15335 عشان تعرف أقرب وحدة.'],
    ]),
    ...steps(documentList, [
      ['ids', 'Bring both national ID cards, with three copies of each.', 'هاتوا البطاقتين، ومعاهم 3 صور من كل بطاقة.'],
      ['photos', 'Bring six personal photos of each of you.', 'هاتوا 6 صور شخصية لكل واحد.'],
      ['wakil', 'Bring the ID card of the bride’s agent (wakil), and a copy.', 'هاتوا بطاقة وكيل العروسة وصورة منها.'],
    ]),
    ...steps(fatwa, [
      ['witnesses', 'Have two witnesses there. Al-Azhar’s fatwa committee holds that a marriage with no guardian and no witnesses is void, while Egyptian law lets an adult woman marry herself.', 'لازم يحضر شاهدين. لجنة الفتوى بالأزهر بتقول إن الجواز من غير ولي وشهود باطل، لكن القانون المصري بيدي للست البالغة حق إنها تجوّز نفسها.'],
    ]),
    ...steps(documentList, [
      ['divorced', 'If the bride is divorced, bring the official divorce certificate.', 'لو العروسة مطلقة، هاتوا شهادة الطلاق الرسمية.'],
      ['widow', 'If she is widowed, bring the earlier marriage document and the death certificate of her late husband.', 'لو أرملة، هاتوا وثيقة الجواز السابقة وشهادة وفاة الزوج.'],
    ]),
  ],
  notEstablished: [
    L('The maazoun’s fee', 'رسوم المأذون'),
    L('The fee for the medical check', 'رسوم الفحص الطبي'),
    L('Whether the groom needs his military status paper', 'لو العريس محتاج ورقة الموقف من التجنيد'),
    L('What the two witnesses bring', 'الشاهدين بيجيبوا إيه'),
    L('The papers when both of you are Christian', 'الورق لو انتو الاتنين مسيحيين'),
  ],
});

export const gapsMarriageProcedures: Procedure[] = [marriageEgyptians, marriageForeignWife, marriageForeignHusband, marriageTwoForeigners, marriageException];
