import { L, procedure, steps } from './ministries';
import type { Localized, Procedure, Source } from './types';

/**
 * Topics from the 10 December 2026 question test whose only readable official source was on a site that was not yet
 * on the trusted list. The founder added these five sites on 10 December 2026, and each source was read the same
 * day: the real estate registry's registration form (read in a browser, the text is drawn by script), the Tax
 * Authority's services guide (a PDF, second edition, August 2025), the Central Bank's copy of the executive
 * regulations of the anti-money-laundering law (a PDF, last amended in 2023), the Electricity Holding Company's list
 * of documents for a new connection, and the Automobile and Touring Club's page on the international driving
 * permit. The English is a translation of the Arabic.
 *
 * National ID renewal comes from the civil status sector's questions page (moi.gov.eg, already trusted), whose
 * front pages opened without sign-in on 10 December 2026.
 *
 * Still not covered: driving in Egypt on a foreign or international licence, paying the electricity bill (only a payment window, no
 * written steps), recharging a prepaid meter card (the steps are only in a picture that names a company's app),
 * and the account types and fees of each bank. Opening a bank account comes from the Central Bank's copy of the
 * anti-money-laundering unit's due diligence rules for banks (September 2026); its site refuses automated downloads,
 * so the founder downloaded the PDF in a browser.
 */
const READ = { publishedDate: null, checkedAt: '2026-12-10', reviewBy: '2027-01-09', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, ...READ });

// ——— Final registration of property ———

const registry = L('Ministry of Justice, real estate publicity and notarisation sector', 'وزارة العدل، قطاع الشهر العقاري والتوثيق');

const registryForm2 = page('rern-form-2', registry,
  L('Real estate registry: form 2, registering a deal based on an already registered title', 'الشهر العقاري: نموذج رقم 2 تصرف من محرر مشهر'),
  'https://rern.gov.eg/service-details/9524df8e-1fd8-4e3a-97dd-4ad5d0fe9168',
  L('How to register the sale of a property whose title is already registered: the steps at the registry office, the documents and the fees paid up front. It does not establish how long the whole process takes or the final fee after settlement.', 'إزاي تسجّل بيع عقار سند ملكيته مشهر قبل كده: الخطوات في المأمورية والمستندات والرسوم اللي بتتدفع تحت التسوية. المعلومات دي مش بتحدد الإجراءات كلها بتاخد قد إيه ولا الرسوم النهائية بعد التسوية.'));

const registryForm1 = page('rern-form-1', registry,
  L('Real estate registry: form 1, proving ownership by possession', 'الشهر العقاري: نموذج رقم 1 تحقيق واقعة مادية'),
  'https://rern.gov.eg/service-details/6928576c-8a67-4037-b4ad-e5abfb5eeecc',
  L('The form for registering ownership gained by holding a property for the period the law sets, when there is no registered title, and the documents that prove the possession.', 'النموذج اللي بيتسجّل بيه التملك بالحيازة للمدة اللي القانون بيحددها لما مايكونش في سند ملكية مشهر، والمستندات اللي بتثبت الحيازة.'));

export const propertyRegistration = procedure({
  id: 'property-registration',
  category: 'property',
  title: L('Register a property you bought (final registration)', 'تسجيل الشقة أو الأرض تسجيل نهائي'),
  keywords: {
    en: ['register my apartment', 'register my flat', 'register property', 'property registration', 'final registration', 'real estate registry', 'title deed', 'land registry'],
    ar: ['تسجيل نهائي', 'تسجيل الشقة', 'تسجيل الشقه', 'تسجيل عقار', 'تسجيل أرض', 'عقد مسجل'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [registryForm2, registryForm1],
  steps: [
    ...steps(registryForm2, [
      ['buy-form', 'Go to the registry office for the area where the property or land is and buy the application form.', 'روح المأمورية المختصة اللي العقار أو الأرض في دايرتها واشتري نموذج الطلب.'],
      ['documents-id', 'Have ready: a copy of the national ID of the person the property is registered to (and of whoever acts for them, with proof of that, if an agent applies), the owner’s phone number, and the electricity meter number if there is one.', 'جهّز: صورة بطاقة الرقم القومي للي هيتشهر لصالحه، وصورة بطاقة اللي بيقوم مقامه وسند الصفة لو مقدم الطلب وكيل، ورقم تليفون صاحب الشأن، ورقم عداد الكهربا لو موجود.'],
      ['documents-deed', 'Have ready: the draft deed to be registered, written on the secured paper made for deeds to be registered.', 'جهّز: مشروع المحرر المراد شهره مكتوب على الورق المؤمن المخصص للمحررات المعدة للشهر.'],
      ['documents-survey', 'Have ready: a digital survey statement in WGS 84 coordinates, matched on paper to a map at a scale of at most 1:2500, with the property shaded and its details.', 'جهّز: بيان رفع مساحي رقمي بإحداثيات النظام العالمي WGS 84، مقابل ورقيًا لخريطة بمقياس رسم أقصاه 1:2500، والعقار متظلل عليها وبياناته.'],
      ['documents-permit', 'Have ready: the building permit if the building went up on or after 2 June 1992, or form 8 or 10 accepting the settlement of building violations, or for older buildings any paper showing it existed before then, such as a property tax statement or proof it uses public utilities.', 'جهّز: رخصة المباني لو العقار متبني من 2/6/1992 أو بعده، أو نموذج 8 أو 10 بتاع قبول التصالح على المخالفات، أو لو قبل التاريخ ده أي مستند يثبت كده زي كشف العوايد أو ما يفيد انتفاعه بالمرافق.'],
      ['documents-title', 'Have ready: the registered title deed and a property certificate covering the time from that deed to the day you apply.', 'جهّز: سند الملكية المشهر وشهادة عقارية من تاريخ سند الملكية لحد تاريخ تقديم الطلب.'],
      ['apply-pay', 'Hand in the completed form and documents at the same office. If they are complete you are sent to pay the fees, by electronic payment. The application is not recorded without all the documents.', 'قدّم النموذج مستوفي والمستندات في نفس المأمورية. لو كاملة هيوجهوك تدفع الرسوم، والدفع بوسائل الدفع الإلكتروني. الطلب مش بيتقيد من غير كل المستندات.'],
      ['receipt', 'After paying you get a receipt, an approved list of the documents you handed in, and the application number and date.', 'بعد الدفع بتاخد إيصال سداد وبيان معتمد بالمستندات اللي قدمتها ورقم قيد الطلب وتاريخه.'],
      ['first-check', 'The office checks the application’s form within 24 hours and tells you by text message whether it was accepted or refused for missing or wrong documents. If refused, you can get the fees back.', 'المأمورية بتراجع الطلب شكليًا خلال 24 ساعة وبتبلغك برسالة نصية بالقبول أو الرفض لنقص المستندات أو عدم مطابقتها. لو اترفض تقدر تسترد الرسوم.'],
      ['survey-legal', 'Once accepted, the office researches the property’s history with the civil survey and other bodies, then a legal review follows. Anything missing is sent to you by text message.', 'بعد القبول المأمورية بتعمل بحث هندسي لتاريخ العقار مع المساحة والجهات التانية، وبعدين مراجعة قانونية. أي نقص بيتبعتلك برسالة نصية.'],
      ['notarise', 'When it is ready, a text message gives you the date to come to the office to notarise the deed or certify the signatures.', 'لما الطلب يجهز بتوصلك رسالة نصية بميعاد الحضور للمأمورية لتوثيق المحرر أو التصديق على التوقيعات.'],
      ['collect', 'The main office then reviews it technically and financially and registers it. You collect the registered deed from the main office.', 'بعدين المكتب الرئيسي بيراجعه فنيًا وماليًا ويشهره، وبتستلم المشهر من المكتب الرئيسي.'],
    ]),
    ...steps(registryForm1, [
      ['no-registered-title', 'If there is no registered title and ownership comes from holding the property for the period the law sets, the form is number 1 instead. In place of the registered title it takes papers proving the possession, such as an informal contract, a court ruling confirming the sale, a property tax statement or a utility receipt.', 'لو مفيش سند ملكية مشهر والملكية جاية من الحيازة للمدة اللي القانون بيحددها، النموذج بيبقى رقم 1. وبدل سند الملكية المشهر بيطلب مستندات تثبت الحيازة، زي عقد عرفي أو حكم صحة ونفاذ أو كشف عوايد أو إيصال مرافق.'],
    ]),
  ],
  fees: [{ id: 'upfront', label: L('Fees and admin costs paid up front, settled later', 'الرسوم والمصروفات الإدارية تحت التسوية'), amountEgp: 3900, sourceId: registryForm2.id }],
  notEstablished: [L('How long the whole registration takes', 'التسجيل كله بياخد قد إيه'), L('The final fee after settlement (it depends on the governorate, the kind of property and its area)', 'الرسوم النهائية بعد التسوية (بتختلف حسب المحافظة ونوع العقار ومساحته)')],
});

// ——— Tax card ———

const taxGuide = page('eta-services-guide', L('Egyptian Tax Authority', 'مصلحة الضرائب المصرية'),
  L('Tax Authority services guide, second edition: issuing a tax card or registration certificate', 'دليل خدمات مصلحة الضرائب، الإصدار الثاني: إصدار بطاقة ضريبية / شهادة تسجيل'),
  'https://portal.eta.gov.eg/sites/default/files/2025-08/guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf',
  L('Who needs a tax card, the documents, where to apply, the steps, the fee and the time, and the simpler registration for people who only need a tax number. It does not establish what happens at the site visit.', 'مين محتاج بطاقة ضريبية، والمستندات، وتقدّم فين، والخطوات، والرسوم، والمدة، والتسجيل المبسط للي محتاج رقم ضريبي بس. المعلومات دي مش بتحدد إيه اللي بيحصل في الزيارة الميدانية.'));

export const taxCard = procedure({
  id: 'tax-card',
  category: 'work',
  title: L('Get a tax card (tax registration)', 'استخراج بطاقة ضريبية (التسجيل في الضرائب)'),
  keywords: {
    en: ['tax card', 'tax registration', 'register for tax', 'tax number', 'tax file', 'tax id'],
    ar: ['بطاقة ضريبية', 'بطاقه ضريبيه', 'البطاقة الضريبية', 'تسجيل ضريبي', 'ملف ضريبي', 'رقم ضريبي', 'رقم التسجيل الضريبي'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [taxGuide],
  steps: steps(taxGuide, [
    ['who', 'A tax card is for anyone who runs a commercial, industrial, craft, professional or other non-commercial activity. Anyone subject to VAT also gets a registration certificate.', 'البطاقة الضريبية لكل ممول بيزاول نشاط تجاري أو صناعي أو حرفي أو مهني أو غير تجاري. واللي خاضع لضريبة القيمة المضافة بياخد كمان شهادة تسجيل.'],
    ['when', 'Apply within 30 days of starting the activity (or of becoming subject to VAT), on form 1 for a person or form 2 for a company.', 'قدّم خلال 30 يوم من بداية النشاط (أو من الخضوع لضريبة القيمة المضافة)، على نموذج 1 تسجيل للشخص الطبيعي أو نموذج 2 للشخص الاعتباري.'],
    ['where', 'Apply on the Tax Authority’s online system, at its front offices, or at your tax office if it has not been merged.', 'قدّم على المنظومة الضريبية الإلكترونية، أو في المكاتب الأمامية، أو في المأمورية الضريبية المختصة لو مش مدمجة.'],
    ['documents', 'Have ready: national ID or passport; the commercial register if there is one; the rental or ownership contract; the import or export card if there is one; a power of attorney or authorisation with the signature certified by your bank, if someone applies for you; proof of membership of your syndicate where the activity needs it. A company adds its partnership contract or founding decision.', 'جهّز: بطاقة الرقم القومي أو جواز السفر، والسجل التجاري لو موجود، وعقد الإيجار أو التمليك، والبطاقة الاستيرادية أو التصديرية لو موجودة، وتوكيل أو تفويض مصدّق على التوقيع من البنك لو حد بيقدّم عنك، وإثبات القيد في النقابة في الأنشطة اللي محتاجة كده. والشركة بتضيف عقد الشركة أو قرار التأسيس.'],
    ['small-business', 'If your yearly turnover is up to 20 million pounds and you want to be taxed under Law 6 of 2025 for small businesses, also fill in form 10/1.', 'لو حجم أعمالك السنوي لحد 20 مليون جنيه وعايز تتحاسب بالقانون 6 لسنة 2025 للمشروعات الصغيرة، املأ كمان نموذج 10/1 طلبات.'],
    ['review', 'The authority reviews the application. If something is missing you are told on your page in the system. If it is refused, you can resubmit once; after that you start a new application.', 'المصلحة بتراجع الطلب، ولو ناقص حاجة بيوصلك إخطار على صفحتك في المنظومة. لو اترفض ليك محاولة واحدة تانية بس، وبعدها تقدّم طلب جديد.'],
    ['time', 'A complete application gets its tax registration number (the tax card) within five working days. A new registration also needs a site visit to the business premises.', 'الطلب المستوفي بياخد رقم التسجيل (البطاقة الضريبية) خلال خمس أيام عمل. والتسجيل الجديد بيستدعي زيارة ميدانية لمقر المنشأة.'],
    ['fee', 'There is no fee for the tax card.', 'مفيش رسوم على البطاقة الضريبية.'],
    ['simple', 'If you are not running a business and only need a tax number (for example for salary tax, online selling, a property sale or a tax refund), there is a simpler registration, online only and free, with a copy of your ID card or passport.', 'لو مش بتزاول نشاط ومحتاج رقم ضريبي بس (زي ضريبة المرتبات أو التجارة الإلكترونية أو التصرفات العقارية أو رد ضريبة)، في تسجيل مبسط أونلاين بس ومجاني بصورة البطاقة أو جواز السفر.'],
  ]),
  notEstablished: [L('What happens at the site visit', 'إيه اللي بيحصل في الزيارة الميدانية'), L('Other taxes, such as property tax or filing a return', 'الضرايب التانية، زي الضريبة العقارية أو تقديم الإقرار')],
});

// ——— Cash a traveller may carry ———

const amlRegulations = page('cbe-aml-regulations', L('Central Bank of Egypt (copy of the regulations)', 'البنك المركزي المصري (نسخة من اللائحة)'),
  L('Executive regulations of the anti-money-laundering law, article 14: carrying cash in and out of Egypt', 'اللائحة التنفيذية لقانون مكافحة غسل الأموال، مادة 14: إدخال وإخراج النقد'),
  'https://www.cbe.org.eg/-/media/project/cbe/page-content/rich-text/aml-and-cft/laws/%D8%A7%D9%84%D9%84%D8%A7%D9%8A%D9%94%D8%AD%D8%A9-%D8%A7%D9%84%D8%AA%D9%86%D9%81%D9%8A%D8%B0%D9%8A%D8%A9-%D8%A7%D9%84%D9%85%D8%B9%D8%AF%D9%84%D8%A9-2023.pdf',
  L('The limits on foreign currency and Egyptian pounds that travellers may take in or out, and when to declare them to customs, as the regulations stood after their 2023 amendment. It does not establish whether the Central Bank has changed a limit since, or the penalties.', 'حدود العملة الأجنبية والجنيه المصري اللي المسافر يقدر يدخل أو يخرج بيها، وإمتى يفصح عنها للجمارك، زي ما اللائحة كانت بعد تعديل 2023. المعلومات دي مش بتحدد لو البنك المركزي غيّر حد من بعدها، ولا العقوبات.'));

export const travelCashLimits = procedure({
  id: 'travel-cash-limits',
  category: 'customs',
  title: L('Cash limits for travellers entering or leaving Egypt', 'الكاش المسموح للمسافر يدخل بيه مصر أو يخرج بيه'),
  keywords: {
    en: ['cash limit', 'carry cash', 'currency declaration', 'declare cash', 'declare money', 'foreign currency'],
    ar: ['كام دولار', 'الكاش المسموح', 'فلوس كاش', 'الإفصاح عن النقد', 'عملة أجنبية'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [amlRegulations],
  steps: steps(amlRegulations, [
    ['foreign-in', 'Every traveller may take foreign currency into Egypt. If it, together with bearer instruments such as cheques, is worth more than 10,000 US dollars, declare it to customs on arrival.', 'أي مسافر يقدر يدخل مصر بعملة أجنبية. ولو قيمتها هي والأدوات القابلة للتداول لحاملها (زي الشيكات) أكتر من 10,000 دولار أمريكي، افصح عنها للجمارك عند الوصول.'],
    ['foreign-out', 'Every traveller may take up to 10,000 US dollars, or the same in other currencies, out of Egypt. A non-Egyptian may also take out what is left of an amount over that which they declared on arrival.', 'أي مسافر يقدر يخرج من مصر بعملة أجنبية لحد 10,000 دولار أمريكي أو ما يعادلها. وغير المصري يقدر كمان يخرج بالباقي من مبلغ أكبر من كده كان أفصح عنه عند الوصول.'],
    ['declare-out', 'On leaving, declare to customs any foreign currency and bearer instruments worth more than 5,000 US dollars.', 'عند المغادرة افصح للجمارك عن أي عملة أجنبية وأدوات قابلة للتداول لحاملها قيمتها أكتر من 5,000 دولار أمريكي.'],
    ['pounds', 'Travellers arriving or leaving may have up to 5,000 Egyptian pounds in notes.', 'القادمين والمغادرين يقدروا يكون معاهم لحد 5,000 جنيه مصري ورق نقدي.'],
    ['post', 'Sending Egyptian or foreign cash in or out by post or parcel is not allowed.', 'ممنوع إدخال أو إخراج فلوس مصرية أو أجنبية في الرسائل والطرود البريدية.'],
    ['form', 'The declaration is made on a form that customs keeps in the arrival and departure halls, and customs receives it at the border.', 'الإفصاح بيكون على نموذج الجمارك بتوفره في صالات السفر والوصول، والجمارك هي اللي بتستلمه في المنفذ.'],
  ]),
  notEstablished: [L('Whether the Central Bank has changed a limit since the 2023 amendment', 'لو البنك المركزي غيّر أي حد بعد تعديل 2023'), L('The penalty for not declaring', 'عقوبة عدم الإفصاح'), L('Where to exchange money', 'تغيّر الفلوس فين')],
});

// ——— New electricity connection ———

const eehcDocuments = page('eehc-documents', L('Egyptian Electricity Holding Company', 'الشركة القابضة لكهرباء مصر'),
  L('Electricity Holding Company: documents needed for a new connection', 'الشركة القابضة لكهرباء مصر: المستندات المطلوبة لتوصيل التيار'),
  'https://eehc.gov.eg/CMSEehc/%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%87%D9%84%D9%83%D9%8A%D9%86/%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B7%D9%84%D9%88%D8%A8%D8%A9/',
  L('The documents a distribution company asks for to connect electricity to a home, a shop or workshop, farm or factory. It does not establish the cost, how long it takes, or how to pay the bill.', 'المستندات اللي شركة التوزيع بتطلبها عشان توصّل الكهربا لبيت أو محل أو ورشة أو أرض زراعية أو مصنع. المعلومات دي مش بتحدد التكلفة ولا المدة ولا إزاي تدفع الفاتورة.'));

export const electricityNewConnection = procedure({
  id: 'electricity-new-connection',
  category: 'utilities',
  title: L('New electricity connection for a home', 'توصيل الكهربا لشقة جديدة'),
  keywords: {
    en: ['electricity meter', 'electricity connection', 'connect electricity', 'power connection', 'kahraba'],
    ar: ['عداد كهرباء', 'عداد كهربا', 'عداد جديد', 'توصيل الكهرباء', 'توصيل الكهربا', 'توصيل التيار'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [eehcDocuments],
  steps: steps(eehcDocuments, [
    ['company', 'Apply at the electricity distribution company for your area. Its connection request form is free.', 'قدّم في شركة توزيع الكهربا اللي تبع منطقتك. نموذج طلب توصيل التغذية الكهربية موجود في الشركة ببلاش.'],
    ['id', 'Have ready: a copy of your national ID card, shown with the original.', 'جهّز: صورة بطاقة الرقم القومي، مع الاطلاع على الأصل.'],
    ['approval', 'Have ready: the original approval to connect electricity from the district (in a city) or the local council (in a village), or from the city authority in new cities.', 'جهّز: أصل موافقة الحي (في المدن) أو المجلس المحلي (في القرى) على توصيل الكهربا، أو موافقة جهاز المدينة في المدن الجديدة.'],
    ['title', 'Have ready: a copy of the notarised ownership or possession deed, shown with the original. If it is not notarised, you sign a statement that its contents are true.', 'جهّز: صورة سند الملكية أو الحيازة موثّق، مع الاطلاع على الأصل. ولو مش موثّق بتمضي إقرار كتابي بصحة اللي فيه.'],
    ['permit', 'Have ready: a copy of the building permit and its drawing, for a building that was built with a permit.', 'جهّز: صورة ترخيص المبنى والرسم الهندسي بتاعه، للمباني اللي اتبنت بترخيص.'],
    ['pay-sign', 'Pay the cost estimate for the connection and keep the receipt, then sign the standard supply contract and take your copy.', 'ادفع قيمة المقايسة المقررة للتوصيل وخد الإيصال، وبعدين امضي العقد النمطي لتوريد الكهربا وخد نسختك.'],
    ['extra', 'Some connections also need permits to dig the street for cables, or approval from the railway or irrigation authorities when lines cross them.', 'بعض التوصيلات بتحتاج كمان تصاريح حفر الشوارع لمد الكابلات، أو موافقة السكة الحديد أو الري لو الخطوط هتعدي عليهم.'],
  ]),
  notEstablished: [L('The cost of the connection', 'تكلفة التوصيل'), L('How long it takes', 'بياخد قد إيه'), L('Paying the bill or recharging a prepaid card', 'دفع الفاتورة أو شحن الكارت')],
});

// ——— International driving permit ———

const atce = page('atce-international-permit', L('Automobile and Touring Club of Egypt, a club', 'نادي السيارات والرحلات المصري، نادي'),
  L('Automobile and Touring Club: the international driving permit', 'نادي السيارات والرحلات: رخصة القيادة الدولية'),
  'https://atceegypt.com/%d8%b1%d8%ae%d8%b5%d8%a9-%d8%a7%d9%84%d9%82%d9%8a%d8%a7%d8%af%d8%a9-%d8%a7%d9%84%d8%af%d9%88%d9%84%d9%8a%d8%a9/',
  L('Who can get an international driving permit in Egypt, the documents, the fee, how long it lasts and when you get it. It does not establish the rules for driving in Egypt on a foreign or international licence.', 'مين يقدر يطلع رخصة قيادة دولية في مصر، والمستندات، والرسوم، ومدتها، وبتستلمها إمتى. المعلومات دي مش بتحدد قواعد السواقة في مصر برخصة أجنبية أو دولية.'));

export const internationalDrivingPermit = procedure({
  id: 'international-driving-permit',
  category: 'driving',
  title: L('Get an international driving permit to drive abroad', 'استخراج رخصة قيادة دولية للسواقة بره مصر'),
  keywords: {
    en: ['international driving permit', 'international driving licence', 'international driving license', 'international licence', 'idp', 'drive abroad'],
    ar: ['رخصة دولية', 'رخصة قيادة دولية', 'الرخصة الدولية', 'رخصة القيادة الدولية', 'اسوق بره'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [atce],
  steps: steps(atce, [
    ['what', 'The international permit goes with your Egyptian driving licence and lets you drive in more than 150 countries. The Automobile and Touring Club of Egypt is the only body in Egypt allowed to issue it.', 'الرخصة الدولية بتكون مرافقة لرخصة القيادة المصرية، وبتسمحلك تسوق في أكتر من 150 دولة. ونادي السيارات والرحلات المصري هو الجهة الوحيدة المخولة بإصدارها في مصر.'],
    ['conditions', 'You need a valid Egyptian driving licence (the club says for a period of at least a year), you must apply in person (no power of attorney), and you must be in Egypt when you apply.', 'لازم يكون معاك رخصة قيادة مصرية سارية (النادي بيقول لمدة ماتقلش عن سنة)، وتقدّم بنفسك (مفيش توكيلات)، وتكون جوه مصر وقت التقديم.'],
    ['documents', 'Have ready: the original and a copy of your valid Egyptian driving licence, a copy of a valid passport, two recent 4×6 cm photos, and the national ID card for Egyptians.', 'جهّز: أصل وصورة رخصة القيادة المصرية السارية، وصورة جواز سفر ساري، وصورتين شخصيتين حديثتين 4×6، وبطاقة الرقم القومي للمصريين.'],
    ['where', 'Apply at one of the club’s branches. You get the permit the same day, once the details and documents are checked.', 'قدّم في أي فرع من فروع النادي. بتستلم الرخصة في نفس يوم التقديم بعد مراجعة البيانات والمستندات.'],
    ['validity', 'It is valid for one year from issue. It is not renewed: you get a new one each year.', 'صالحة سنة واحدة بس من تاريخ الإصدار، ومابتتجددش: بتطلع واحدة جديدة كل سنة.'],
    ['fake', 'The club warns that a permit from anyone else is counterfeit and not recognised abroad.', 'النادي بيحذر إن أي رخصة دولية من جهة تانية مزورة ومش معترف بيها بره.'],
  ]),
  fees: [{ id: 'fee', label: L('International driving permit', 'رخصة القيادة الدولية'), amountEgp: 800, sourceId: atce.id }],
  notEstablished: [L('Driving in Egypt on a foreign or international licence', 'السواقة في مصر برخصة أجنبية أو دولية'), L('Changing a foreign licence for an Egyptian one', 'تحويل رخصة أجنبية لرخصة مصرية')],
});

// ——— National ID renewal and changes (Ministry of Interior, civil status; read 10 December 2026) ———

const civilStatus = L('Ministry of Interior, civil status sector', 'وزارة الداخلية، قطاع الأحوال المدنية');

const csoQuestions = page('cso-questions', civilStatus,
  L('Civil status sector: frequently asked questions', 'قطاع الأحوال المدنية: الأسئلة الشائعة'),
  'https://cso.moi.gov.eg/questions',
  L('How long a national ID card is valid and when to renew it, changing a detail on it, when a new photo is needed, and how online orders are paid and delivered. The text is drawn by script. It does not establish the documents for renewal or the fees.', 'البطاقة سارية قد إيه وتتجدد إمتى، وتغيير بيان فيها، وإمتى محتاج تتصور تاني، والطلبات الأونلاين بتتدفع وتتسلم إزاي. المعلومات دي مش بتحدد مستندات التجديد ولا الرسوم.'));

const csoHome = page('cso-home', civilStatus,
  L('Civil status sector: home page', 'قطاع الأحوال المدنية: الصفحة الرئيسية'),
  'https://cso.moi.gov.eg/',
  L('The call centre numbers of the civil status sector.', 'أرقام مركز الاتصال بقطاع الأحوال المدنية.'));

export const nationalIdRenew = procedure({
  id: 'national-id-renew',
  category: 'papers',
  title: L('Renew your national ID card or change its details', 'تجديد بطاقة الرقم القومي أو تغيير بياناتها'),
  keywords: {
    en: ['renew national id', 'national id renewal', 'id card renewal', 'id expired', 'change address on id', 'update id details'],
    ar: ['تجديد البطاقة', 'تجديد بطاقة الرقم القومي', 'البطاقة منتهية', 'تغيير العنوان في البطاقة', 'تغيير بيانات البطاقة'],
  },
  audiences: ['egyptian'],
  sources: [csoQuestions, csoHome],
  steps: [
    ...steps(csoQuestions, [
      ['validity', 'A national ID card is valid for seven years from the day it was issued. Renew it within three months of the end of those seven years.', 'بطاقة الرقم القومي سارية سبع سنين من تاريخ استخراجها، وبتتجدد خلال تلات شهور من انتهاء المدة دي.'],
      ['photo', 'Once seven years have passed since the card was issued, it cannot be replaced online if you are under 60: go to the civil registry for where you live to be photographed. If you are 60 or over, you can apply online without a new photo, before three months have passed since it expired.', 'بعد سبع سنين من استخراج البطاقة مينفعش تطلع بدل فاقد أو تالف أونلاين لو سنك أقل من 60: لازم تروح السجل المدني التابع لمحل سكنك تتصور. ولو سنك 60 أو أكتر تقدر تقدم أونلاين من غير تصوير، قبل ما يعدي تلات شهور على الانتهاء.'],
      ['change', 'Changing a detail on your card or birth certificate, such as the address, cannot be done online because it needs documents. Go to the civil status administration or the nearest civil registry for where you live, with the documents that show the change.', 'تغيير بيان في البطاقة أو شهادة الميلاد، زي العنوان، مينفعش أونلاين لأنه محتاج مستندات. روح الإدارة أو أقرب سجل مدني تابع لمحل سكنك، ومعاك المستندات اللي بتثبت التغيير.'],
      ['online-pay', 'Online orders can be paid with a Visa or MasterCard card from any bank, or through Fawry.', 'الطلبات الأونلاين بتتدفع بأي بطاقة فيزا أو ماستركارد من أي بنك، أو من خلال فوري.'],
      ['delivery', 'Online orders are delivered within 48 hours in Greater Cairo and 72 hours in other governorates. If you are not there, they call three times to set another time; if they cannot reach you, collect it from the civil status sector in Abbasiya.', 'الطلبات الأونلاين بتتسلم خلال 48 ساعة في القاهرة الكبرى و72 ساعة في المحافظات. ولو مش موجود بيتصلوا بيك تلات مرات يحددوا ميعاد تاني، ولو مردتش تستلم من قطاع الأحوال المدنية بالعباسية.'],
      ['abroad', 'A national ID card cannot be issued through the online service for someone living outside Egypt.', 'مينفعش تطلع بطاقة رقم قومي من خلال خدمة الإنترنت لحد مقيم بره مصر.'],
    ]),
    ...steps(csoHome, [
      ['call', 'For questions, the civil status call centre is on 15340, 15341 or 16582.', 'للاستفسار: مركز اتصال الأحوال المدنية على 15340 أو 15341 أو 16582.'],
    ]),
  ],
  notEstablished: [L('Which documents renewal needs', 'التجديد محتاج مستندات إيه'), L('The fees', 'الرسوم'), L('How long it takes at the civil registry', 'بياخد قد إيه في السجل المدني')],
});

// ——— Opening a bank account (Central Bank of Egypt; read 10 December 2026 from a copy the founder downloaded) ———

const cddRules = page('cbe-cdd-procedures', L('Central Bank of Egypt (rules of the anti-money-laundering unit)', 'البنك المركزي المصري (إجراءات وحدة مكافحة غسل الأموال)'),
  L('Customer due diligence procedures for banks, September 2026 edition', 'إجراءات العناية الواجبة بعملاء البنوك، إصدار سبتمبر 2026'),
  'https://www.cbe.org.eg/-/media/project/cbe/page-content/rich-text/aml-and-cft/regulations/update-2026/cdd-procedures-for-banks--ar.pdf',
  L('What every bank in Egypt must ask a person for before opening an account: the details it records, the ID documents for Egyptians and for foreigners, and when it asks for proof of address or work. It does not establish account types, fees or a minimum balance, or anything a particular bank adds.', 'البنوك في مصر لازم تطلب إيه من الشخص قبل ما تفتح له حساب: البيانات اللي بتسجلها، ومستندات الهوية للمصريين وللأجانب، وإمتى بتطلب إثبات السكن أو الشغل. المعلومات دي مش بتحدد أنواع الحسابات ولا الرسوم ولا الحد الأدنى للرصيد، ولا أي حاجة بنك معين بيزودها.'));

export const bankAccountOpen = procedure({
  id: 'bank-account-open',
  category: 'papers',
  title: L('What a bank asks for to open an account', 'البنك بيطلب إيه عشان تفتح حساب'),
  keywords: {
    en: ['open a bank account', 'bank account', 'open an account'],
    ar: ['حساب بنكي', 'حساب في البنك', 'فتح حساب', 'افتح حساب'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [cddRules],
  steps: steps(cddRules, [
    ['id-egyptians', 'Egyptians show one of: the national ID card, a passport, or the Egyptian armed forces military card.', 'المصريين: بطاقة الرقم القومي أو جواز السفر أو البطاقة العسكرية للقوات المسلحة.'],
    ['id-foreigners', 'Foreigners, including refugees, show one of: a passport, a foreign residence card issued in Egypt, or a refugee travel document.', 'الأجانب (ومنهم اللاجئين): جواز السفر أو بطاقة إقامة أجنبي صادرة من مصر أو وثيقة السفر للاجئين.'],
    ['visa', 'For a foreigner the bank also records the details of a valid visa, or what shows you are in Egypt legally if you were allowed in without a visa.', 'وللأجنبي البنك بيسجل كمان بيانات التأشيرة السارية، أو اللي يثبت إن وجودك في مصر قانوني لو دخلت من غير تأشيرة.'],
    ['refugees', 'If a refugee uses a residence card, the bank checks the place of birth from other reliable papers, and may use the asylum-seeker registration card (the yellow card) or the refugee registration card (the blue card) for this.', 'لو اللاجئ استخدم بطاقة إقامة، البنك بيتأكد من محل الميلاد من مستندات تانية موثوقة، وممكن يعتمد على بطاقة تسجيل طالب اللجوء (الوثيقة الصفرا) أو بطاقة تسجيل اللاجئ (الوثيقة الزرقا).'],
    ['details', 'The bank records your full name, ID number and type, date and place of birth, sex, nationality, permanent address, phone numbers, email if you have one, job and employer, and why you are opening the account.', 'البنك بيسجل اسمك بالكامل ورقم ونوع مستند الهوية وتاريخ ومحل الميلاد والنوع والجنسية ومحل الإقامة الدائم وأرقام التليفون والإيميل لو موجود والوظيفة وجهة العمل والغرض من فتح الحساب.'],
    ['address', 'If your ID does not show your address, or it differs from where you live, bring proof of your address in Egypt, such as an electricity, water, gas or phone bill, an official or certified contract, or a record of receiving a housing unit.', 'لو مستند الهوية مفيهوش عنوانك أو مختلف عن سكنك: إثبات لمحل إقامتك في مصر، زي فاتورة كهربا أو مية أو غاز أو تليفون، أو عقد رسمي أو مصدق عليه، أو محضر استلام وحدة سكنية.'],
    ['work', 'If your ID does not show your job, or it differs: a letter from your employer, or for the self-employed a licence to practise or a tax card.', 'لو مستند الهوية مفيهوش وظيفتك أو مختلفة: خطاب من جهة العمل، أو لأصحاب المهن الحرة رخصة مزاولة المهنة أو البطاقة الضريبية.'],
    ['sign', 'You sign (or use a stamp and fingerprint, for people with a disability, people who cannot read and people aged 65 or over), confirm that you are the real owner of the money or name who is, and promise to update your details when they change.', 'بتمضي (أو بالختم والبصمة لذوي الإعاقة واللي مبيقروش والكبار من 65 سنة)، وبتتعهد إنك المستفيد الحقيقي أو تقول مين هو، وإنك هتحدّث بياناتك لما تتغير.'],
    ['refuse', 'If the bank cannot complete these checks, it does not open the account.', 'لو البنك مقدرش يكمل الإجراءات دي، مبيفتحش الحساب.'],
  ]),
  notEstablished: [L('Account types, fees or a minimum balance', 'أنواع الحسابات أو الرسوم أو الحد الأدنى للرصيد'), L('Anything a particular bank asks for on top', 'أي حاجة زيادة بنك معين بيطلبها')],
});

// ——— Electricity bill and prepaid card (Electricity Holding Company; read 10 December 2026) ———

const eehcQuestions = page('eehc-questions', L('Egyptian Electricity Holding Company', 'الشركة القابضة لكهرباء مصر'),
  L('Electricity Holding Company: frequently asked questions', 'الشركة القابضة لكهرباء مصر: الأسئلة الشائعة'),
  'https://eehc.gov.eg/CMSEehc/%D8%A7%D9%84%D8%A7%D8%B3%D8%A6%D9%84%D8%A9-%D8%A7%D9%84%D8%B4%D8%A7%D8%A6%D8%B9%D8%A9/%D8%A7%D9%84%D8%A7%D8%B3%D8%A6%D9%84%D8%A9-%D8%A7%D9%84%D8%B4%D8%A7%D8%A6%D8%B9%D8%A9/',
  L('Registering a meter reading, why bills rise, the kinds of meter, and the difference between a coded meter and a contracted one. It does not establish the prices per tier.', 'تسجيل قراءة العداد، والفواتير بتزيد ليه، وأنواع العدادات، والفرق بين العداد الكودي والعداد القانوني. المعلومات دي مش بتحدد أسعار الشرائح.'));

const eehcPayments = page('eehc-payment-services', L('Egyptian Electricity Holding Company', 'الشركة القابضة لكهرباء مصر'),
  L('Unified electricity services platform: recharge and payment services', 'المنصة الموحدة لخدمات الكهرباء: خدمات الشحن والتحصيل'),
  'https://eservices.eehc.gov.eg/services/subServices?nextLookupCode=7&code=8520fcc8-81ea-4801-98bb-dcf3befd10da',
  L('The payment services on the electricity platform: paying a bill, recharging or replacing a prepaid card, paying in advance and paying debts in instalments. The list is drawn by script. It does not establish fees or which documents each service needs.', 'خدمات الدفع على منصة الكهربا: سداد الفاتورة، وشحن الكارت أو استخراج بدل له، والدفعة المقدمة، وجدولة المديونية. المعلومات دي مش بتحدد الرسوم ولا المستندات اللي كل خدمة محتاجاها.'));

export const electricityBill = procedure({
  id: 'electricity-bill',
  category: 'utilities',
  title: L('Pay the electricity bill or recharge a prepaid card', 'دفع فاتورة الكهربا أو شحن كارت العداد'),
  keywords: {
    en: ['electricity bill', 'pay electricity', 'prepaid meter', 'prepaid card', 'meter reading', 'recharge electricity card', 'electricity card', 'kahraba'],
    ar: ['فاتورة الكهرباء', 'فاتورة الكهربا', 'كارت الكهرباء', 'كارت الكهربا', 'كارت العداد', 'شحن الكهربا', 'قراءة العداد'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [eehcPayments, eehcQuestions],
  steps: [
    ...steps(eehcPayments, [
      ['platform', 'The Electricity Holding Company’s unified services platform has a group of recharge and payment services: pay a bill, recharge a prepaid meter card, get a new card in place of a lost or damaged one, pay an amount in advance against your use, and schedule what you owe in monthly instalments.', 'المنصة الموحدة لخدمات الكهربا بتاعة الشركة القابضة فيها خدمات الشحن والتحصيل: سداد فاتورة، وشحن كارت العداد مسبق الدفع، واستخراج كارت بدل التالف أو المفقود، ودفعة مقدمة تحت حساب الاستهلاك، وجدولة المديونية على أقساط شهرية.'],
    ]),
    ...steps(eehcQuestions, [
      ['reading', 'If the meter reader did not come, register the reading yourself: call the number on the back of the bill, use the website or WhatsApp number of your distribution company, or call 121. Readings should be regular and no more than 30 days apart.', 'لو الكشاف معداش، سجل القراءة بنفسك: اتصل بالرقم اللي ورا الفاتورة، أو من موقع أو واتساب شركة التوزيع بتاعتك، أو كلم 121. القراءات لازم تكون منتظمة ومتعديش 30 يوم.'],
      ['high-bill', 'A high bill comes mainly from how much you use, because the price per unit rises in tiers. The amount taken when you move to another tier is a customer service charge that differs by tier.', 'الفاتورة العالية سببها الأساسي نمط الاستهلاك، لأن أسعار الشرائح متدرجة. والمبلغ اللي بيتخصم لما تنتقل لشريحة تانية هو مقابل خدمة عملاء وبيختلف من شريحة للتانية.'],
      ['prepaid', 'A prepaid meter is paid in advance: you load money onto the meter’s card.', 'العداد مسبق الدفع بيتحاسب مقدمًا: بتشحن الكارت الخاص بالعداد بقيمة الاستهلاك.'],
      ['coded', 'A coded meter has no name and no contract and gives no legal rights, though use is charged at the same prices. A contracted meter has a contract with the electricity company and the bill is in the subscriber’s name.', 'العداد الكودي من غير اسم ومن غير تعاقد ومبيترتبش عليه أي حقوق قانونية، والمحاسبة بنفس الأسعار. أما العداد القانوني فبتعاقد مع شركة الكهربا والفاتورة باسم المشترك.'],
      ['complaints', 'For complaints or questions, call 121.', 'للشكاوى والاستفسار: 121.'],
    ]),
  ],
  notEstablished: [L('The prices per tier', 'أسعار الشرائح'), L('Where to pay in person', 'تدفع فين بنفسك'), L('Fees for a replacement card', 'رسوم الكارت البدل')],
});

// ——— Starting a new job: social insurance papers (National Organization for Social Insurance; read 10 December 2026) ———

const nosi = L('National Organization for Social Insurance', 'الهيئة القومية للتأمين الاجتماعي');
const nosiInfo = 'https://www.nosi.gov.eg/ar/Services/Pages/Info/';

const nosiPrivateWorker = page('nosi-private-worker', nosi,
  L('Social insurance: insuring a private sector worker', 'التأمينات: التأمين على عامل بالقطاع الخاص'),
  `${nosiInfo}%D8%A7%D9%84%D8%AA%D8%A3%D9%85%D9%8A%D9%86-%D8%B9%D9%84%D9%89-%D8%B9%D8%A7%D9%85%D9%84-%D8%A8%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D8%B9-%D8%A7%D9%84%D8%AE%D8%A7%D8%B5.aspx`,
  L('Who files Form 1 when a worker joins a private employer, by when, and the papers that go with it. It does not establish fees or how long registration takes.', 'مين بيقدم استمارة 1 لما عامل يلتحق بصاحب شغل في القطاع الخاص، وإمتى، والورق اللي معاها. المعلومات دي مش بتحدد رسوم ولا التسجيل بياخد قد إيه.'));

const nosiJoining = page('nosi-worker-joining', nosi,
  L('Social insurance: a worker joining a private employer', 'التأمينات: إلتحاق عامل بالعمل لدى صاحب العمل بالقطاع الخاص'),
  `${nosiInfo}AddingNewEmployeeForEmployer.aspx`,
  L('Who signs Form 1 and what the insurance office does with it, including giving an insurance number. It does not establish fees.', 'مين بيوقع استمارة 1 ومكتب التأمينات بيعمل بيها إيه، ومنها إنه يدي رقم تأميني. المعلومات دي مش بتحدد رسوم.'));

const nosiWorkerNotice = page('nosi-worker-notice', nosi,
  L('Social insurance: the worker notifies the office on joining a job', 'التأمينات: إخطار العامل مكتب الهيئة عند التحاقه بعمل'),
  `${nosiInfo}NotifyOfficeEmpOrg.aspx`,
  L('The worker’s own duty to notify the insurance office after starting a private sector job, by when, and with which papers. It does not establish fees.', 'واجب العامل نفسه إنه يبلغ مكتب التأمينات بعد ما يستلم شغل في القطاع الخاص، وإمتى، وبأي ورق. المعلومات دي مش بتحدد رسوم.'));

const nosiForeignWorker = page('nosi-foreign-worker', nosi,
  L('Social insurance: a foreign worker joining a private employer', 'التأمينات: إلتحاق عامل أجنبي بخدمة صاحب العمل بالقطاع الخاص'),
  `${nosiInfo}%D8%A7%D9%84%D8%AA%D8%AD%D8%A7%D9%82-%D8%B9%D8%A7%D9%85%D9%84-%D8%A3%D8%AC%D9%86%D8%A8%D9%89.aspx`,
  L('That foreign workers are insured too, and how and by when the foreign worker submits Form 1. It does not establish which papers to attach.', 'إن العامل الأجنبي بيتأمن عليه هو كمان، وبيقدم استمارة 1 إزاي وإمتى. المعلومات دي مش بتحدد الورق اللي يترفق.'));

export const newJobInsurance = procedure({
  id: 'new-job-insurance',
  category: 'work',
  title: L('Starting a new job: your social insurance papers', 'بدأت شغل جديد: ورق التأمينات'),
  keywords: {
    en: ['new job papers', 'papers for a new job', 'new hire papers', 'insurance for a new employee', 'insurance form 1'],
    ar: ['ورق التعيين', 'مسوغات التعيين', 'ورق الشغل الجديد', 'تأمينات الموظف الجديد', 'استمارة 1 تأمينات'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [nosiPrivateWorker, nosiJoining, nosiWorkerNotice, nosiForeignWorker],
  steps: [
    ...steps(nosiPrivateWorker, [
      ['employer-files', 'In the private sector, your employer must apply for your social insurance on Form 1 within two weeks of your starting work, at the insurance office for the area where the business works.', 'في القطاع الخاص، صاحب الشغل لازم يقدم طلب اشتراكك في التأمينات على استمارة 1 خلال أسبوعين من استلامك الشغل، في مكتب التأمينات اللي في دايرته نشاط المنشأة.'],
      ['papers', 'Papers that go with Form 1: a copy of a computerised document showing your date of birth, a copy of your national ID card, a copy of your qualification (and proof of syndicate membership for jobs such as engineer, doctor, lawyer or accountant), the appointment decision or a certified statement of your start date or a copy of the work contract if there is one, and the work start acknowledgement if there is one.', 'الورق اللي مع استمارة 1: صورة مستند ميلاد مميكن، وصورة بطاقة الرقم القومي، وصورة المؤهل الدراسي (ومعاها ما يثبت عضوية النقابة لوظايف زي المهندس والطبيب والمحامي والمحاسب)، وقرار التعيين أو بيان معتمد بتاريخ بداية الاشتراك أو صورة عقد العمل لو موجود، وإقرار استلام العمل لو موجود.'],
      ['previous', 'If you were insured before: Form 3 (basic data sheet) and Form 4 (your statement of earlier insured periods or of another pension).', 'لو كنت متأمن عليك قبل كده: استمارة 3 (صحيفة البيانات الأساسية) واستمارة 4 (بيان منك بمدد الاشتراك السابقة أو لو بتستحق معاش تاني).'],
      ['medical', 'A medical fitness report on Form 111 from the competent medical body, or a copy of it, and Form 5 with your insurance coverage details.', 'تقرير اللياقة الطبية على نموذج 111 من الجهة الطبية المختصة أو صورة منه، واستمارة 5 ببيانات التغطية التأمينية.'],
    ]),
    ...steps(nosiJoining, [
      ['signatures', 'Form 1 is signed by you and by the employer or the manager in charge, as an original and two copies.', 'استمارة 1 بتتوقع منك ومن صاحب الشغل أو المدير المسئول، أصل وصورتين.'],
      ['number', 'The insurance office checks the form and looks up your insurance number. If you were never registered, it gives you one. You are then listed among the employer’s workers and the employer gets a copy of Form 1 back.', 'مكتب التأمينات بيراجع الاستمارة ويستعلم عن رقمك التأميني، ولو عمرك ما اتسجلت بيديك رقم. بعدها بتتسجل ضمن عمال المنشأة وصاحب الشغل بياخد صورة من استمارة 1.'],
    ]),
    ...steps(nosiWorkerNotice, [
      ['yourself', 'You also have a duty yourself: within three months of starting a private sector job, notify the insurance office for your workplace on Form 1, with a copy of a computerised birth document and the work contract and work start acknowledgement if there are any. An inspector checks the job is real before you are listed.', 'وإنت كمان عليك واجب: خلال تلات شهور من استلامك شغل في القطاع الخاص، بلغ مكتب التأمينات اللي في دايرته شغلك على استمارة 1، ومعاها صورة مستند ميلاد مميكن وعقد العمل وإقرار استلام العمل لو موجودين. مفتش الهيئة بيتأكد إن الشغل حقيقي قبل ما تتسجل.'],
    ]),
    ...steps(nosiForeignWorker, [
      ['foreign', 'Foreign workers covered by the employment or labour laws must be insured too. A foreign worker submits Form 1, as an original and two copies, by hand or by registered post, within three months of starting.', 'العامل الأجنبي اللي خاضع لقوانين التوظف أو قانون العمل لازم يتأمن عليه هو كمان. بيقدم استمارة 1 أصل وصورتين، باليد أو بالبريد المسجل، خلال تلات شهور من التحاقه بالشغل.'],
    ]),
  ],
  notEstablished: [L('Fees', 'الرسوم'), L('How long registration takes', 'التسجيل بياخد قد إيه')],
});

// ——— Form 111 medical report for a new job (Sada El Balad news report of 29 September 2026; read 10 December 2026) ———
// The Health Insurance Organization's site and the government services portal fail certificate checks, so the
// founder chose a news report that matches what they know. It was the first news source in the catalog.

const form111Report = {
  id: 'elbalad-form-111-2026-12-10',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('Form 111 online: the price and where to buy it', 'استخراج نموذج 111 أونلاين.. السعر وأماكن شرائه'),
  url: 'https://www.elbalad.news/7124116',
  scope: L('A news report on the price of the blank Form 111, where it is sold, who stamps it, how to book the medical exam and what to bring. It does not establish the cost of the exam itself.', 'تقرير إخباري عن سعر نموذج 111 الفاضي، وبيتباع فين، ومين بيختمه، وتحجز الكشف إزاي، وتاخد معاك إيه. المعلومات دي مش بتحدد تكلفة الكشف نفسه.'),
  ...READ,
  publishedDate: '2026-09-29',
} satisfies Source;

export const medicalForm111 = procedure({
  id: 'medical-form-111',
  category: 'work',
  title: L('Form 111: the medical fitness exam for a new job', 'نموذج 111: الكشف الطبي للتعيين'),
  keywords: {
    en: ['form 111', 'medical fitness report', 'medical exam for a new job', 'new hire papers'],
    ar: ['نموذج 111', 'استمارة 111', 'الكشف الطبي للتعيين', 'كشف لياقة', 'ورق الشغل الجديد'],
  },
  audiences: ['egyptian'],
  sources: [form111Report],
  steps: steps(form111Report, [
    ['buy', 'Buy a blank Form 111 at a Health Insurance office or hospital, or at some post offices.', 'اشتري نموذج 111 فاضي من مكاتب أو مستشفيات التأمين الصحي، أو من بعض مكاتب البريد.'],
    ['employer', 'Take it to your employer’s personnel department. They fill in your details, sign and stamp it, and put your photo on it and stamp the photo.', 'وديه لشئون العاملين في الشركة أو جهة الشغل: بيملوا بياناتك ويختموه ويوقعوه ويحطوا صورتك ويختموها.'],
    ['book', 'Book the medical exam by calling 19806 or 105. The exam and tests are done in person at the health insurance medical committee or hospital; the form cannot be done fully online.', 'احجز ميعاد الكشف على 19806 أو 105. الكشف والتحاليل بتتعمل بنفسك في اللجنة الطبية أو مستشفى التأمين الصحي، والنموذج مينفعش يخلص أونلاين بالكامل.'],
    ['bring', 'Bring your national ID card and a copy of it, with the form stamped by your employer.', 'خد معاك بطاقة الرقم القومي وصورة منها، والنموذج مختوم من جهة الشغل.'],
  ]),
  fees: [{ id: 'form', label: L('The blank Form 111', 'نموذج 111 الفاضي'), amountEgp: 50, sourceId: form111Report.id }],
  notEstablished: [L('The cost of the exam and tests themselves', 'تكلفة الكشف والتحاليل نفسها'), L('Which committee or hospital serves your area', 'اللجنة أو المستشفى التابع ليك'), L('How long the result takes', 'النتيجة بتطلع في قد إيه')],
});

// ——— Violence at home and sexual harassment (read 11 December 2026) ———
// The National Council for Women's own site (ncw.gov.eg) has an expired certificate, so its complaints office is
// described from UN Women Egypt. The founder added unwomen.org, sis.gov.eg and unicef.org on 11 December 2026.

const READ_11 = { checkedAt: '2026-12-11', reviewBy: '2027-01-10', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const moiNumbers: Source = {
  id: 'moi-public-numbers-2026-12-11',
  publisher: L('Ministry of Interior', 'وزارة الداخلية'),
  title: L('Ministry of Interior: public service numbers', 'وزارة الداخلية: أرقام الخدمات الجماهيرية'),
  url: 'https://www.moi.gov.eg/home/EmergancyNumber',
  scope: L('The ministry’s list of phone numbers with the name of each line, including 122 for emergency police and 108 for information technology crimes. It does not establish opening hours or whether the lines work from a foreign SIM.', 'قايمة أرقام الوزارة واسم كل خط، ومنها 122 شرطة النجدة و108 مكافحة جرائم تقنية المعلومات. المعلومات دي مش بتحدد مواعيد الرد ولا لو الأرقام بتشتغل من شريحة أجنبية.'),
  publishedDate: null,
  ...READ_11,
};

const unwomenComplaintsOffice: Source = {
  id: 'unwomen-complaints-office-2026-12-11',
  publisher: L('UN Women Egypt', 'هيئة الأمم المتحدة للمرأة في مصر'),
  title: L('In the words of Nancy Mohamed, a lawyer at the Women’s Complaints Office', 'حكاية نانسي محمد، محامية في مكتب شكاوى المرأة'),
  url: 'https://egypt.unwomen.org/en/stories/in-the-words-of/2024/12/in-the-words-of-nancy-mohamed-legal-work-is-not-just-about-defending-rights-but-it-is-also-about-regaining-hope-and-rebuilding-lives',
  scope: L('What the National Council for Women’s complaints office does, how to reach it, where it sends cases, and why early reporting matters. It does not establish opening hours, fees, or shelters.', 'مكتب شكاوى المرأة التابع للمجلس القومي للمرأة بيعمل إيه، وتوصليله إزاي، وبيحول الحالات لمين، وليه البلاغ بدري مهم. المعلومات دي مش بتحدد مواعيد ولا رسوم ولا دور إيواء.'),
  publishedDate: '2024-12-10',
  ...READ_11,
};

const unwomenLawMapping: Source = {
  id: 'unwomen-arab-states-mapping-2026-12-11',
  publisher: L('UN Women Arab States', 'هيئة الأمم المتحدة للمرأة، المكتب الإقليمي للدول العربية'),
  title: L('Mapping of laws and services for online and ICT-facilitated violence against women and girls in Arab States', 'رصد القوانين والخدمات الخاصة بالعنف الإلكتروني ضد النساء والفتيات في الدول العربية'),
  url: 'https://arabstates.unwomen.org/sites/default/files/2022-03/Mapping_report_laws_and_services.pdf',
  scope: L('How Egypt’s Penal Code, articles 306 bis (a) and (b), describes sexual harassment, and that they were amended in June 2021 to cover social media. It does not establish today’s penalties.', 'قانون العقوبات المصري في المادتين 306 مكرر (أ) و(ب) بيوصف التحرش إزاي، وإنهم اتعدلوا في يونيو 2021 عشان يشملوا السوشيال ميديا. المعلومات دي مش بتحدد العقوبات الحالية.'),
  publishedDate: '2022-03-01',
  ...READ_11,
};

const sisHumanRights: Source = {
  id: 'sis-human-rights-studies-13-2026-12-11',
  publisher: L('State Information Service', 'الهيئة العامة للاستعلامات'),
  title: L('Studies in Human Rights, issue 13 (April 2024)', 'دراسات في حقوق الإنسان، العدد 13 (أبريل 2024)'),
  url: 'https://sis.gov.eg/media/634205/english-2-1.pdf',
  scope: L('Law 177 of 2020 on keeping the victim’s identity confidential, when the penalty for harassment is doubled, and the units for violence against women at the Ministry of Interior and the Ministry of Justice. It does not establish their phone numbers or addresses.', 'قانون 177 لسنة 2020 عن سرية بيانات المجني عليها، وإمتى عقوبة التحرش بتتضاعف، والوحدات الخاصة بالعنف ضد المرأة في وزارة الداخلية ووزارة العدل. المعلومات دي مش بتحدد أرقامهم ولا عناوينهم.'),
  publishedDate: '2024-04-01',
  ...READ_11,
};

const unicefChildHelpline: Source = {
  id: 'unicef-egypt-bullying-2026-12-11',
  publisher: L('UNICEF Egypt', 'يونيسف مصر'),
  title: L('UNICEF Egypt: bullying', 'يونيسف مصر: التنمر'),
  url: 'https://www.unicef.org/egypt/bullying',
  scope: L('That the Child Helpline is 16000. It does not establish its hours or what it does in each case.', 'إن خط نجدة الطفل هو 16000. المعلومات دي مش بتحدد مواعيده ولا بيعمل إيه في كل حالة.'),
  publishedDate: null,
  ...READ_11,
};

const unwomenShelters: Source = {
  id: 'unwomen-shelters-2026-12-11',
  publisher: L('UN Women Egypt', 'هيئة الأمم المتحدة للمرأة في مصر'),
  title: L('Women’s shelters are turning into a space for women’s empowerment', 'دور استضافة المرأة بقت مساحة لتمكين الستات'),
  url: 'https://egypt.unwomen.org/en/news-and-events/stories/2021/12/shelter-story',
  scope: L('What the Ministry of Social Solidarity’s shelters for women survivors of violence offer, and who may stay since 2020. It does not establish how to apply, where they are, or any fees.', 'دور الاستضافة التابعة لوزارة التضامن الاجتماعي بتقدم إيه للستات اللي اتعرضوا لعنف، ومين يقدر يقعد فيها من 2020. المعلومات دي مش بتحدد تقدمي إزاي ولا أماكنها ولا رسومها.'),
  publishedDate: '2021-12-22',
  ...READ_11,
};

const sisShelterCount: Source = {
  id: 'sis-social-protection-forum-2026-12-11',
  publisher: L('State Information Service', 'الهيئة العامة للاستعلامات'),
  title: L('Egypt presents its social protection model at the Arab-Asian parliamentarians forum', 'مصر تعرض نموذجها في الحماية الاجتماعية في منتدى البرلمانيين العرب والآسيويين'),
  url: 'https://sis.gov.eg/en/media-center/news/egypt-presents-its-social-protection-model-at-the-arab-asian-parliamentarians-forum/',
  scope: L('That the Ministry of Social Solidarity said 13 shelters serve survivors of domestic violence. It does not establish where they are or how to get a place.', 'إن وزارة التضامن الاجتماعي قالت إن في 13 دار استضافة بتخدم الستات اللي اتعرضوا لعنف أسري. المعلومات دي مش بتحدد أماكنها ولا تاخدي مكان إزاي.'),
  publishedDate: '2025-10-25',
  ...READ_11,
};

const egyptBeijingReport: Source = {
  id: 'egypt-beijing-report-2019-2026-12-11',
  publisher: L('Government of Egypt, report published by UN Women', 'الحكومة المصرية، تقرير منشور على موقع هيئة الأمم المتحدة للمرأة'),
  title: L('Arab Republic of Egypt: report on progress in implementing the Beijing Platform for Action, 2014 to March 2019', 'جمهورية مصر العربية: تقرير التقدم في تنفيذ منهاج عمل بيجين، من 2014 لمارس 2019'),
  url: 'https://www.unwomen.org/sites/default/files/Headquarters/Attachments/Sections/CSW/64/National-reviews/Egypt_En.pdf',
  scope: L('The health care that public hospitals give women who faced violence, that harassment cases may be hosted in the women’s centres, and the anti-harassment units in public universities. It does not establish which hospitals, or how to get a written medical report.', 'الرعاية الصحية اللي المستشفيات العامة بتقدمها للستات اللي اتعرضوا لعنف، وإن حالات التحرش ممكن تتستضاف في مراكز المرأة، ووحدات مناهضة التحرش في الجامعات الحكومية. المعلومات دي مش بتحدد أنهي مستشفيات ولا تطلعي تقرير طبي مكتوب إزاي.'),
  publishedDate: null,
  ...READ_11,
};

const hospitalCare = steps(egyptBeijingReport, [
  ['hospital-care', 'Egypt’s public hospitals offer care to women who faced violence: counselling, first aid, medical and psychological care, and, after a sexual assault, quick collection and keeping of forensic evidence so that the woman keeps her legal rights.', 'المستشفيات العامة في مصر بتقدم رعاية للستات اللي اتعرضوا لعنف: مشورة وإسعافات أولية ورعاية طبية ونفسية، وبعد الاعتداء الجنسي بتجمع الأدلة الطبية الشرعية بسرعة وتحافظ عليها عشان الست تحفظ حقها القانوني.'],
]);

const shelters = [
  ...steps(sisShelterCount, [
    ['shelters', 'The Ministry of Social Solidarity runs shelters for women who faced violence at home: it said in October 2025 that 13 shelters serve them.', 'وزارة التضامن الاجتماعي عندها دور استضافة للستات اللي اتعرضوا لعنف في البيت: قالت في أكتوبر 2025 إن 13 دار بتخدمهم.'],
  ]),
  ...steps(unwomenShelters, [
    ['shelter-help', 'The shelters give a safe place to the woman and her children, with psychological support, family counselling, and medical, legal and work help. Since 2020 foreign women, survivors of trafficking and women with disabilities can also stay, for at least six months with their children.', 'الدار بتدي الست وولادها مكان آمن، ومعاه دعم نفسي وإرشاد أسري ومساعدة طبية وقانونية وفي الشغل. ومن 2020 الأجنبيات واللي اتعرضوا للاتجار بالبشر وذوات الإعاقة يقدروا يقعدوا كمان، لمدة ست شهور على الأقل مع ولادهم.'],
  ]),
];

// No official page gives the police report step by step. The founder asked for the steps most news reports agree on:
// five reports (Sada El Balad 2018, 2019 and 2026, Youm7 2022, El Watan 2025, Al-Ahram 2026) were read, and only the
// steps that three or more of them give are used. Sada El Balad is cited because it is already a trusted host.

const elbaladPoliceReportNow: Source = {
  id: 'elbalad-police-report-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('How to file a police report for insults or an assault', 'إجراءات تحرير محضر لإثبات الحق في حالات السب والاعتداء'),
  url: 'https://www.elbalad.news/7202588',
  scope: L('A lawyer on what to do after an assault in the street: call the emergency police first, otherwise go to the police station with a valid national ID card. It does not establish what a foreigner brings.', 'محامي بيشرح تعمل إيه بعد اعتداء في الشارع: تطلب النجدة الأول، وإلا تروح القسم ومعاك بطاقة رقم قومي سارية. المعلومات دي مش بتحدد الأجنبي ياخد معاه إيه.'),
  publishedDate: '2026-12-02',
  ...READ_11,
};

const elbaladPoliceReportSteps: Source = {
  id: 'elbalad-police-report-steps-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('To protect your rights: the steps of filing a police report', 'لضمان حقك.. تعرف على خطوات تحرير المحضر'),
  url: 'https://www.elbalad.news/3693366',
  scope: L('The steps at the police station: telling what happened, signing your statement, taking the report number, and following the report at the Public Prosecution.', 'الخطوات في القسم: تحكي اللي حصل، وتمضي على أقوالك، وتاخد رقم المحضر، وتتابعه في النيابة.'),
  publishedDate: '2019-02-09',
  ...READ_11,
};

const elbaladHarassmentReport: Source = {
  id: 'elbalad-harassment-report-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('8 steps on how to file a police report against a harasser', '8 خطوات تشرح كيف تحررين محضرا ضد متحرش'),
  url: 'https://www.elbalad.news/3432521',
  scope: L('A legal paper by a women’s rights organisation, as reported: witnesses, the police station for the area, the questions asked, and the Public Prosecution’s investigation.', 'ورقة قانونية من مؤسسة لحقوق المرأة زي ما اتنشرت: الشهود، وقسم الشرطة التابع للمكان، والأسئلة اللي بتتسأل، وتحقيق النيابة.'),
  publishedDate: '2018-08-20',
  ...READ_11,
};

const ppoCitizenServices: Source = {
  id: 'ppo-citizen-services-2026-12-11',
  publisher: L('Public Prosecution', 'النيابة العامة'),
  title: L('Citizen services', 'خدمات المواطنين'),
  url: 'https://www.ppo.gov.eg/ppo/r/ppoportal/ppoportal/citizens-services',
  scope: L('That the Public Prosecution takes complaints online, after signing in with a Digital Egypt identity. It does not establish fees or how long a complaint takes.', 'إن النيابة العامة بتاخد الشكاوى أونلاين، بعد تسجيل الدخول بالهوية الرقمية لمصر الرقمية. المعلومات دي مش بتحدد رسوم ولا الشكوى بتاخد قد إيه.'),
  publishedDate: null,
  ...READ_11,
};

// No Egyptian official page says what a foreign woman brings. The founder chose the UK government's Egypt travel
// advice. The Ministry of Interior's own list of numbers does not include 126.
const fcdoEgyptSafety: Source = {
  id: 'fcdo-egypt-safety-2026-12-11',
  publisher: L('UK Foreign, Commonwealth & Development Office', 'وزارة الخارجية البريطانية'),
  title: L('Egypt travel advice: safety and security', 'نصايح السفر لمصر: الأمان'),
  url: 'https://www.gov.uk/foreign-travel-advice/egypt/safety-and-security',
  scope: L('That police in Egypt ask foreigners for their passport and visa, that a crime can be reported to the tourist police on 126, and that it should be reported before leaving Egypt. It does not establish what the police station asks for when the report is filed.', 'إن الشرطة في مصر بتطلب من الأجانب الباسبور والتأشيرة، وإن الجريمة ممكن تتبلغ لشرطة السياحة على 126، وإن البلاغ لازم يكون قبل ما تمشي من مصر. المعلومات دي مش بتحدد القسم بيطلب إيه وقت عمل المحضر.'),
  publishedDate: null,
  ...READ_11,
};

const policeReport = [
  ...steps(elbaladPoliceReportNow, [
    ['police-station', 'To file a police report (a mahdar): if the emergency police cannot come, go to the police station with your national ID card, which must still be valid, and ask to file a report.', 'عشان تعملي محضر: لو النجدة مش هتقدر توصل، روحي قسم الشرطة ومعاكي بطاقة الرقم القومي، ولازم تكون سارية، واطلبي تعملي محضر.'],
  ]),
  ...steps(fcdoEgyptSafety, [
    ['foreign-id', 'If you are not Egyptian, take your passport, with your visa or a copy of it: police ask to see them. Tourists can also report a crime to the tourist police on 126. Report it before you leave Egypt, because it is hard to prosecute afterwards.', 'لو إنتي مش مصرية، خدي معاكي الباسبور والتأشيرة أو صورة منها، لأن الشرطة بتطلب تشوفهم. والسياح كمان يقدروا يبلغوا عن أي جريمة لشرطة السياحة على 126. بلغي قبل ما تسيبي مصر، لأن بعد كده صعب تتحاكم القضية.'],
  ]),
  ...steps(elbaladPoliceReportSteps, [
    ['statement', 'Tell the officer what happened; it is written down as you say it, and you have the right to say anything in it. Then sign your statement. If you have papers, copies are attached to the report after the officer sees the originals.', 'احكي للظابط اللي حصل، وهيتكتب زي ما بتقوليه، ومن حقك تقولي أي حاجة فيه. وبعدين امضي على أقوالك. لو معاكي ورق، الصور بتتلزق في المحضر بعد ما الظابط يشوف الأصل.'],
    ['report-number', 'Take the report number and check it. The report goes to the Public Prosecution, and you follow it there with that number.', 'خدي رقم المحضر واتأكدي منه. المحضر بيروح النيابة العامة، وبتتابعيه هناك بالرقم ده.'],
  ]),
  ...steps(ppoCitizenServices, [
    ['online-complaint', 'You can also send a complaint to the Public Prosecution online, signing in with a Digital Egypt account.', 'وممكن كمان تقدمي شكوى للنيابة العامة أونلاين، بتسجيل الدخول بحساب مصر الرقمية.'],
  ]),
];

const emergencyFirst = (id: string) => steps(moiNumbers, [
  [id, 'If you or someone else is in danger right now, call the emergency police on 122.', 'لو إنتي أو حد تاني في خطر دلوقتي، كلمي شرطة النجدة على 122.'],
]);

// The hours of 15115: the council's own site has an expired certificate. Five news reports were read; four (Sada El
// Balad 2021, El Watan 2024 and 2026, Masrawy 2024 quoting the council) say 9 a.m. to 9 p.m. every day, and one
// (Ahram Online 2022) says 24 hours. The founder asked for what most agree on; Sada El Balad is the trusted host.
const elbaladComplaintsHours: Source = {
  id: 'elbalad-complaints-office-hours-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('On the day to end violence against women: what to do if you face violence', 'فى اليوم العالمى للقضاء على العنف ضد المرأة.. ماذا تفعلين إذا تعرضتِ للعنف'),
  url: 'https://www.elbalad.news/5058739',
  scope: L('The hours of the Women’s Complaints Office hotline 15115. It does not establish whether the hours change on holidays.', 'مواعيد الخط المختصر 15115 لمكتب شكاوى المرأة. المعلومات دي مش بتحدد لو المواعيد بتتغير في الأجازات.'),
  publishedDate: '2021-11-25',
  ...READ_11,
};

// Free legal consultations for survivors, from an NGO's own newsletter (read 12 December 2026, no day shown on it).
const ecwrMohamek: Source = {
  id: 'ecwr-mohamek-newsletter-2026-12-12',
  publisher: L('Egyptian Center for Women’s Rights (an NGO)', 'المركز المصري لحقوق المرأة (منظمة أهلية)'),
  title: L('Mohamek newsletter, November 2025', 'نشرة محامك، نوفمبر 2025'),
  url: 'https://ecwronline.org/wp-content/uploads/2025/12/Mohamek-newsletter-Nov.-2025-English.pdf',
  scope: L('That the organisation lists free legal consultations for survivors of violence and harassment, and the phone numbers for them. It does not establish the working hours, or that the lines are answered at all times.', 'إن المنظمة كاتبة استشارات قانونية مجانية للناجيات من العنف والتحرش، وأرقام التليفون ليها. المعلومات دي مش بتحدد مواعيد العمل ولا إن الخطوط بترد في أي وقت.'),
  publishedDate: null,
  checkedAt: '2026-12-12', reviewBy: '2027-01-11', owner: 'Ma’aya founder (reviewer to be assigned)',
};

const complaintsOffice = [...steps(unwomenComplaintsOffice, [
  ['complaints-office', 'The National Council for Women’s Women’s Complaints Office gives legal and psychological support to women facing any form of violence, helps with the legal steps and takes complaints. You can reach it on the hotline 15115, on WhatsApp at 01007525600, through the council’s website, or at one of its branches around Egypt.', 'مكتب شكاوى المرأة في المجلس القومي للمرأة بيقدم دعم قانوني ونفسي لأي ست بتتعرض لأي نوع من العنف، وبيساعدها في الإجراءات القانونية وبياخد شكوتها. توصليله على الخط الساخن 15115، أو واتساب 01007525600، أو من موقع المجلس، أو في أي فرع من فروعه في المحافظات.'],
  ['referral', 'The office can file a report with the Public Prosecution or refer your case to the Ministry of Interior or the Ministry of Justice, and it works with volunteer lawyers who support women in court.', 'المكتب ممكن يقدم بلاغ للنيابة العامة أو يحول حالتك لوزارة الداخلية أو وزارة العدل، وبيشتغل مع محامين متطوعين بيساندوا الستات في المحاكم.'],
  ['report-early', 'Reporting early helps: the later a case is reported, the harder it is to gather evidence and what witnesses saw.', 'البلاغ بدري بيفرق: كل ما البلاغ يتأخر، كل ما يبقى أصعب تجميع الأدلة وشهادة الشهود.'],
]), ...steps(elbaladComplaintsHours, [
  ['hours', 'The 15115 line answers every day from 9 a.m. to 9 p.m. Outside those hours, if you are in danger, call 122.', 'خط 15115 بيرد كل يوم من 9 الصبح لـ 9 بالليل. بره المواعيد دي، لو إنتي في خطر، كلمي 122.'],
]), ...steps(ecwrMohamek, [
  ['free-consultation', 'The Egyptian Center for Women’s Rights, with the Mohamek legal platform, is listed as offering free legal consultations to survivors of violence and harassment. The numbers listed are 01061496144, 01066854655 and 0225242141, and 01061496144 is also on WhatsApp.', 'المركز المصري لحقوق المرأة، مع منصة محامك القانونية، مكتوب إنه بيقدم استشارات قانونية مجانية للناجيات من العنف والتحرش. الأرقام المكتوبة 01061496144 و01066854655 و0225242141، ورقم 01061496144 عليه واتساب كمان.'],
])];

const specialUnits = steps(sisHumanRights, [
  ['special-units', 'The Ministry of Interior’s security directorates in the governorates have special units for violence against women, and the Ministry of Justice has an anti-violence unit.', 'مديريات الأمن التابعة لوزارة الداخلية في المحافظات فيها وحدات متخصصة في مكافحة العنف ضد المرأة، ووزارة العدل فيها وحدة لمكافحة العنف.'],
]);

export const domesticViolenceHelp = procedure({
  id: 'domestic-violence-help',
  category: 'help',
  title: L('Violence at home: where to get help', 'عنف في البيت: تلاقي مساعدة فين'),
  keywords: {
    en: ['domestic violence', 'violence at home', 'my husband hits me', 'abuse at home', 'violence against women'],
    ar: ['عنف أسري', 'عنف منزلي', 'عنف في البيت', 'جوزي بيضربني', 'العنف ضد المرأة'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [moiNumbers, unwomenComplaintsOffice, elbaladComplaintsHours, ecwrMohamek, elbaladPoliceReportNow, elbaladPoliceReportSteps, ppoCitizenServices, fcdoEgyptSafety, sisHumanRights, unicefChildHelpline, egyptBeijingReport, sisShelterCount, unwomenShelters],
  steps: [
    ...emergencyFirst('danger'),
    ...complaintsOffice,
    ...policeReport,
    ...hospitalCare,
    ...shelters,
    ...specialUnits,
    ...steps(unicefChildHelpline, [
      ['children', 'If a child needs help too, the Child Helpline is 16000.', 'لو في طفل محتاج مساعدة كمان، خط نجدة الطفل 16000.'],
    ]),
  ],
  notEstablished: [L('How to apply for a place in a shelter, and where they are', 'تقدمي إزاي على مكان في دار استضافة، وأماكنها فين'), L('Which hospital to go to, and how to get a written medical report of injuries', 'تروحي أنهي مستشفى، وتطلعي تقرير طبي مكتوب بالإصابات إزاي')],
});

export const harassmentHelp = procedure({
  id: 'harassment-help',
  category: 'help',
  title: L('Sexual harassment: what it is and how to report it', 'التحرش: يعني إيه وتبلغي إزاي'),
  keywords: {
    en: ['sexual harassment', 'harassment', 'harassed me', 'harassment on the street', 'online harassment'],
    ar: ['التحرش', 'تحرش جنسي', 'اتعرضت لتحرش', 'تحرش في الشارع', 'تحرش على النت'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [moiNumbers, unwomenLawMapping, sisHumanRights, unwomenComplaintsOffice, elbaladComplaintsHours, ecwrMohamek, elbaladHarassmentReport, elbaladPoliceReportNow, elbaladPoliceReportSteps, ppoCitizenServices, fcdoEgyptSafety, egyptBeijingReport],
  steps: [
    ...emergencyFirst('danger'),
    ...steps(unwomenLawMapping, [
      ['what-it-is', 'Under the Penal Code, articles 306 bis (a) and (b), it is a crime to approach someone in a public or private place with sexual or indecent advances, insinuations or hints, by gestures, words or actions, by any means including phone calls and messages. In June 2021 the articles were amended to cover harassment on social media.', 'قانون العقوبات في المادتين 306 مكرر (أ) و(ب) بيجرم إن حد يتعرض لغيره في مكان عام أو خاص بأمور أو إيحاءات أو تلميحات جنسية أو إباحية، بالإشارة أو بالكلام أو بالفعل، وبأي وسيلة ومنها التليفون والرسايل. وفي يونيو 2021 المادتين اتعدلوا عشان يشملوا التحرش على السوشيال ميديا.'],
    ]),
    ...steps(sisHumanRights, [
      ['heavier', 'The penalty is doubled when the harasser is a family member or carer, works for the victim or has authority over them at work, at school or in the family, puts pressure on them, or when two or more people do it or one of them carries a weapon.', 'العقوبة بتتضاعف لو المتحرش من العيلة أو مسؤول عن رعايتها، أو بيشتغل عندها أو له سلطة عليها في الشغل أو المدرسة أو العيلة، أو ضغط عليها، أو لو اتنين أو أكتر عملوها أو واحد منهم معاه سلاح.'],
      ['confidential', 'Since Law 177 of 2020, police officers and investigators may not reveal the victim’s personal details in harassment and sexual assault cases, except to the people concerned. The aim is that fear for one’s reputation does not stop anyone reporting.', 'من قانون 177 لسنة 2020، مأموري الضبط وجهات التحقيق ممنوعين يكشفوا بيانات المجني عليها في قضايا التحرش والاعتداء الجنسي، إلا لأصحاب الشأن. الهدف إن الخوف على السمعة ميمنعش حد إنه يبلغ.'],
    ]),
    ...complaintsOffice,
    ...steps(elbaladHarassmentReport, [
      ['witnesses', 'If you can, ask people nearby to be witnesses, and go to the police station for the area where it happened. You will be asked your name, for your ID, your address, how and where it happened, and whether anyone saw it. The Public Prosecution then hears you, the witnesses and the harasser.', 'لو تقدري، اطلبي من الناس اللي حواليكي يشهدوا، وروحي قسم الشرطة التابع للمكان اللي حصل فيه. هيسألوكي عن اسمك وإثبات شخصيتك وعنوانك، وحصل إزاي وفين، وهل حد شاف. وبعدين النيابة العامة بتسمع أقوالك وأقوال الشهود والمتحرش.'],
    ]),
    ...policeReport,
    ...steps(moiNumbers, [
      ['online', 'For harassment online, the Ministry of Interior lists 108 for fighting information technology crimes.', 'لو التحرش على النت، وزارة الداخلية كاتبة رقم 108 لمكافحة جرائم تقنية المعلومات.'],
    ]),
    ...specialUnits,
    ...hospitalCare,
    ...steps(egyptBeijingReport, [
      ['harassment-hosting', 'Since 2014, women who faced sexual harassment can also be hosted in the women’s hosting and guidance centres, and public universities have anti-harassment units that support students and staff.', 'من 2014، الستات اللي اتعرضوا لتحرش جنسي يقدروا يتستضافوا في مراكز استضافة وتوجيه المرأة، والجامعات الحكومية فيها وحدات لمناهضة التحرش بتساند الطلبة والعاملين.'],
    ]),
  ],
  notEstablished: [L('Today’s penalties for harassment', 'عقوبات التحرش الحالية')],
});

export const addedSiteProcedures: Procedure[] = [propertyRegistration, taxCard, travelCashLimits, electricityNewConnection, internationalDrivingPermit, nationalIdRenew, bankAccountOpen, electricityBill, newJobInsurance, medicalForm111, domesticViolenceHelp, harassmentHelp];
