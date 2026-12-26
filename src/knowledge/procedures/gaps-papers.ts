import { L, procedure, steps } from './ministries';
import type { Fee, Localized, Procedure, Source, Step } from './types';

/**
 * Papers that earlier services did not list, and the military status certificate, read on 13 December 2026 from the
 * Interior Ministry (civil status, traffic, passports, police conscripts), the Defence Ministry's conscription
 * department and, where no official text was readable, two news sites. All were already trusted. The English is a
 * translation or summary of the Arabic.
 *
 * Looked for and not found: replacing a foreigner's lost or damaged residence card, official document lists for a
 * residence extension, and the documents and fee for a minor's travel permit.
 */
const READ = { checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const source = (id: string, publisher: Localized, title: Localized, url: string, scope: Localized, publishedDate: string | null = null): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, publishedDate, ...READ });

const civil = L('Ministry of Interior, civil status sector', 'وزارة الداخلية، قطاع الأحوال المدنية');
const traffic = L('Ministry of Interior, traffic portal', 'وزارة الداخلية، بوابة المرور');
const conscription = L('Ministry of Defence, conscription department', 'وزارة الدفاع، إدارة التجنيد والتعبئة');
const elbalad = L('Sada El Balad, a news site', 'صدى البلد، موقع إخباري');
const youm7 = L('Youm7, a news site', 'اليوم السابع، موقع إخباري');

const cardRules = source('cso-card-papers', civil, L('About the sector: documents, fees and times for the national ID card', 'عن القطاع: مستندات ورسوم ومدد بطاقة الرقم القومي'), 'https://cso.moi.gov.eg/about',
  L('The papers, fees and times for the national ID card at a civil status outlet. It lists no papers headed “renewal”.', 'ورق ورسوم ومدد بطاقة الرقم القومي في منافذ السجل المدني. مفيش فيها ورق بعنوان «تجديد».'));
const renewalReport = source('elbalad-id-renewal', elbalad, L('Renewing the national ID card', 'تجديد بطاقة الرقم القومي'), 'https://www.elbalad.news/7094668',
  L('The form and handing in the old card at renewal.', 'استمارة التجديد وتسليم البطاقة القديمة.'), '2026-09-03');
const licenceReplacement = source('traffic-licence-replacement', traffic, L('Replacement for a lost or damaged vehicle licence', 'خدمة الحصول على بدل فاقد أو تالف لرخص تسيير المركبات'),
  'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=6',
  L('The papers and steps at the traffic department and its hours. It states no fee amount.', 'الورق والخطوات في قسم المرور ومواعيده. مش بيحدد قيمة الرسوم.'));
const minorReport = source('elbalad-minor-travel', elbalad, L('When a minor is stopped from travelling', 'منع سفر القاصر'), 'https://www.elbalad.news/6057017',
  L('That the minor attends with the guardian, who signs a consent. It is a news report, not the official list.', 'إن القاصر بيحضر مع ولي أمره اللي بيمضي إقرار موافقة. ده خبر مش القائمة الرسمية.'), '2023-12-31');
const residenceReport = source('elbalad-residence-conditions', elbalad, L('Residence conditions for foreigners', 'شروط الإقامة للأجانب'), 'https://www.elbalad.news/5993198',
  L('Housing papers reported for a residence application in 2023. No official list was found.', 'ورق السكن المذكور لطلب الإقامة سنة 2023. مفيش قائمة رسمية.'), '2023-11-09');

type Addition = { sources: Source[]; steps: Step[]; fees?: Fee[]; settles: RegExp; stillOpen?: Localized[] };

const atOutlet = (reason: { en: string; ar: string }): Addition => ({
  sources: [cardRules],
  steps: steps(cardRules, [
    ['outlet-papers', `At a civil status office, with your details unchanged, the only paper listed is the national ID form with “${reason.en}” ticked.`, `في السجل المدني، ولو بياناتك زي ما هي، الورق المطلوب هو استمارة بطاقة الرقم القومي متعلم فيها على «${reason.ar}» بس.`],
  ]),
  fees: [{ id: 'replacement', label: L('Replacement card ordered online', 'بدل فاقد أو تالف أونلاين'), amountEgp: 175, sourceId: cardRules.id }],
  settles: /^The fee amount$|conditions or documents/,
});

const licence: Addition = {
  sources: [licenceReplacement],
  steps: steps(licenceReplacement, [
    ['traffic-papers', 'At your traffic department: fill in the form, show your national ID, and hand in the damaged licence, or declare that it was lost and not withdrawn from you. Pay the fee and collect the licence.', 'في قسم المرور المختص: قدم الطلب على النموذج، وأثبت شخصيتك ببطاقة الرقم القومي، وسلم الرخصة التالفة أو قدم إقرار إنها فقدت ومش مسحوبة منك. ادفع الرسوم واستلم الرخصة.'],
    ['plates', 'If the number plates were lost too, report it to the nearest police station or traffic department.', 'لو اللوحات المعدنية ضاعت كمان، بلغ أقرب قسم شرطة أو مرور.'],
  ]),
  settles: /conditions or documents/,
};

const ADDITIONS: Record<string, Addition> = {
  'national-id-lost': atOutlet({ en: 'lost', ar: 'بدل فاقد' }),
  'national-id-damaged': atOutlet({ en: 'damaged', ar: 'بدل تالف' }),
  'national-id-renew': {
    sources: [cardRules, renewalReport],
    steps: [
      ...steps(renewalReport, [
        ['old-card', 'To renew, fill in the national ID form at any civil status office and hand in the expired card with it.', 'للتجديد، املأ استمارة الرقم القومي من أي مكتب سجل مدني وسلم معاها البطاقة المنتهية.'],
      ]),
      ...steps(cardRules, [
        ['change-papers', 'To change a detail, tick “change of data” on the form and bring the document that proves the change. A new address is proved by a notarised contract, an electricity, gas or phone receipt, or a declaration by a relative up to the fourth degree whose card shows that address.', 'لتغيير بيان، علم على «تغيير بيانات» في الاستمارة وهات المستند اللي يثبت التغيير. العنوان الجديد بيثبت بعقد موثق، أو إيصال كهربا أو غاز أو تليفون، أو إقرار قريب لحد الدرجة الرابعة وبطاقته عليها نفس العنوان.'],
        ['times', 'At the office the card takes 15 days on the ordinary form, 72 hours urgent, 24 hours immediate, or the same day.', 'في السجل البطاقة بتاخد 15 يوم بالاستمارة العادية، و72 ساعة المستعجلة، و24 ساعة الفورية، أو في نفس اليوم.'],
      ]),
    ],
    fees: [
      { id: 'ordinary', label: L('Ordinary form (15 days)', 'استمارة عادية (15 يوم)'), amountEgp: 50, sourceId: cardRules.id },
      { id: 'urgent', label: L('Urgent form (72 hours)', 'استمارة مستعجلة (72 ساعة)'), amountEgp: 125, sourceId: cardRules.id },
      { id: 'immediate', label: L('Immediate form (24 hours)', 'استمارة فورية (24 ساعة)'), amountEgp: 175, sourceId: cardRules.id },
      { id: 'same-day', label: L('Same-day form', 'استمارة عاجلة في نفس اليوم'), amountEgp: 305, sourceId: cardRules.id },
    ],
    settles: /Which documents renewal needs|^The fees$|How long it takes/,
  },
  'vehicle-licence-damaged': licence,
  'vehicle-licence-lost': licence,
  'minor-travel-permit': {
    sources: [minorReport],
    steps: steps(minorReport, [
      ['attend', 'News reports say the minor attends with the guardian, who signs a statement agreeing to the minor travelling alone.', 'حسب المنشور، القاصر بيحضر مع ولي أمره، وولي الأمر بيمضي إقرار بالموافقة على سفره لوحده.'],
    ]),
    settles: /fee, the documents/,
    stillOpen: [L('The fee, the full list of documents and how long it takes', 'الرسوم وقائمة المستندات كاملة والمدة')],
  },
  'tourist-stay-extension': {
    sources: [residenceReport],
    steps: steps(residenceReport, [
      ['housing', 'A 2023 news report also lists proof of where you live: a lease registered at the real estate registry and a recent electricity bill. An owner of a property not registered there shows the ownership contract with a court validation of signature or a ruling of validity.', 'خبر من 2023 بيذكر كمان إثبات سكن: عقد إيجار موثق من الشهر العقاري وفاتورة كهربا حديثة. ولو مالك عقار مش متسجل في الشهر العقاري، بيقدم عقد التمليك وعليه صحة توقيع من المحكمة أو حكم صحة ونفاذ.'],
    ]),
    settles: /documents, the fee amounts/,
    stillOpen: [L('The official list of documents, the fee amounts and how long it takes', 'قائمة المستندات الرسمية والرسوم والمدة')],
  },
};

/** The sources read for these papers, apart from the services they were added to. */
export const PAPER_SOURCES = new Set(Object.values(ADDITIONS).flatMap(extra => extra.sources.map(item => item.id)));

/** Adds the papers above to the services that had none, and drops the “not established” lines they answer. */
export function withPapers(procedures: Procedure[]): Procedure[] {
  return procedures.map(procedure => {
    const extra = ADDITIONS[procedure.id];
    if (!extra) return procedure;
    return {
      ...procedure,
      sources: [...procedure.sources, ...extra.sources],
      steps: [...procedure.steps, ...extra.steps],
      fees: [...procedure.fees, ...(extra.fees ?? [])],
      notEstablished: [...procedure.notEstablished.filter(line => !extra.settles.test(line.en)), ...(extra.stillOpen ?? [])],
    };
  });
}

// ——— Military status certificate ———

const certificateTypes = source('tagned-certificates', conscription, L('Certificates and forms the conscription department gives', 'الشهادات والنماذج التي تقدمها إدارة التجنيد'), 'https://tagned.mod.gov.eg/392cetificate.aspx',
  L('The kinds of certificate and form.', 'أنواع الشهادات والنماذج.'));
const exemptionRequest = source('tagned-exemption-request', conscription, L('Getting an exemption certificate', 'إستخراج شهادة الإعفاء'), 'https://tagned.mod.gov.eg/16militaryServiceExemptionC.aspx',
  L('Requesting an exemption certificate online and following it.', 'طلب شهادة الإعفاء أونلاين ومتابعته.'));
const exemptionCases = source('tagned-exemption-cases', conscription, L('Cases of exemption from military service', 'حالات الإعفاء من الخدمة العسكرية'), 'https://tagned.mod.gov.eg/16militaryServiceExemption.aspx',
  L('Who is exempt for good or for a time, and the papers.', 'مين معفي نهائي أو مؤقت، والورق.'));
const overAge = source('tagned-over-thirty', conscription, L('Passing the age of thirty without settling military status', 'تخطي سن الثلاثين دون تحديد الموقف'), 'https://tagned.mod.gov.eg/19militaryServiceOverAge.aspx',
  L('What a man over thirty with no settled status does.', 'اللي عدى التلاتين من غير موقف تجنيدي بيعمل ايه.'));
// Read on 2026-12-26 on the department's own site, which was added to the trusted list the same day.
const secondCopy: Source = {
  ...source('mod-records-second-copy', { en: 'Ministry of Defence (military records department)', ar: 'وزارة الدفاع (إدارة السجلات العسكرية)' },
    L('A second copy of the certificate of completed service', 'إصدار تالٍ لشهادة إنهاء الخدمة العسكرية'),
    'https://seglat.mod.gov.eg/Application.aspx',
    L('That a second copy of form 25 or 26 is asked for on the department’s site, followed with your basic details and the attachments it asks for, and collected from the department or its governorate offices. The papers it lists and any fee could not be read.', 'إن الإصدار التالي لشهادة إنهاء الخدمة (نموذج 25س أو 26س) بيتطلب من موقع الإدارة، ويتابع ببياناتك الأساسية والمرفقات المطلوبة، ويتسلم من الإدارة أو مكاتبها في المحافظات. الورق اللي بتطلبه وأي رسوم ماقدرتش أقراهم.')),
  id: 'mod-records-second-copy-2026-12-26',
  checkedAt: '2026-12-26',
  reviewBy: '2027-01-25',
};

export const militaryCertificate = procedure({
  id: 'military-certificate',
  category: 'military',
  title: L('Get your military service status certificate (exemption or replacement)', 'شهادة الموقف من التجنيد: الإعفاء أو بدل الفاقد'),
  keywords: {
    en: ['military service certificate', 'military exemption', 'army certificate', 'lost military certificate', 'shahadet el gaysh', 'e3fa2 men el gaysh'],
    ar: ['شهادة التجنيد', 'شهادة الجيش', 'إعفاء من التجنيد', 'إعفاء من الجيش', 'شهادة تأدية الخدمة العسكرية', 'الموقف من التجنيد', 'وحيد والده'],
  },
  audiences: ['egyptian'],
  sources: [certificateTypes, exemptionRequest, exemptionCases, overAge, secondCopy],
  steps: [
    ...steps(certificateTypes, [
      ['kinds', 'The certificates are: final exemption, temporary exemption, on call, not reached in turn, and exception.', 'الشهادات هي: الإعفاء النهائي، والإعفاء المؤقت، وتحت الطلب، ولم يصبه الدور، والاستثناء.'],
    ]),
    ...steps(exemptionRequest, [
      ['register', 'For an exemption certificate, register a request on the conscription site, choose where to collect it and keep the request number. The paper certificate is standard; the card-size one costs extra.', 'لشهادة الإعفاء، سجل طلب على موقع التجنيد، واختار مكان الاستلام واحتفظ برقم الطلب. الشهادة ورقية، واللي بحجم الكارنيه برسوم إضافية.'],
      ['follow', 'Check the request with the exemption type, your conscription number and your national ID. You may be told to pay, upload or bring papers, or visit your conscription area with a 4×6 photo on a white background. The voice line is 15499.', 'تابع الطلب بنوع الإعفاء والرقم التجنيدي والرقم القومي. ممكن يطلبوا تدفع أو ترفع مرفقات أو تجيب ورق أو تروح منطقة التجنيد بصورة 4×6 خلفية بيضا. الخط الصوتي 15499.'],
    ]),
    ...steps(exemptionCases, [
      ['final', 'Final exemption includes: being medically unfit, being the only son of a father who has died or can never earn, and turning thirty while entitled to temporary exemption.', 'الإعفاء النهائي من حالاته: عدم اللياقة الطبية، والابن الوحيد لأبيه المتوفى أو غير القادر على الكسب نهائيًا، ومن تجاوز الثلاثين وهو مستحق للإعفاء المؤقت.'],
      ['temporary', 'Temporary exemption includes: the only son of a living father, and the only provider for a widowed or finally divorced mother.', 'الإعفاء المؤقت من حالاته: الابن الوحيد لأبيه الحي، والعائل الوحيد لأمه الأرملة أو المطلقة طلاقًا بائنًا.'],
      ['papers', 'Papers: the father’s family record from civil status, the document proving the reason, the family sheet from your conscription area, your parents’ marriage record, and death certificates where they apply.', 'الورق: قيد عائلي لبطاقة الوالد من السجل المدني، والمستند الدال على سبب الإعفاء، والكشف العائلي من منطقة التجنيد، وقسيمة زواج الوالدين، وشهادات الوفاة لو فيه.'],
    ]),
    ...steps(overAge, [
      ['over-thirty', 'Past thirty with no settled status: take a criminal record certificate, birth certificate, national ID and military service card (form 6) to your conscription area. The case goes to the military prosecution first; the law sets a fine of 3,000 to 10,000 pounds, imprisonment, or both.', 'لو عديت التلاتين من غير موقف تجنيدي: روح منطقة التجنيد بفيش جنائي وشهادة الميلاد والبطاقة وبطاقة الخدمة العسكرية (6 جند). الموضوع بيروح للنيابة العسكرية الأول، والقانون محدد غرامة من 3000 لـ10 آلاف جنيه أو الحبس أو الاتنين.'],
    ]),
    ...steps(secondCopy, [
      ['lost', 'For a second copy of your certificate of completed service, ask the Military Records Department: register a request on its website, follow it with your basic details, upload the attachments it asks for, and choose where to collect the copy, at the Department or at its offices in the governorates.', 'لإصدار تالٍ لشهادة إنهاء الخدمة، اطلبه من إدارة السجلات العسكرية: سجل طلب على موقعها، وتابعه ببياناتك الأساسية، وارفع المرفقات اللي يطلبوها، واختار مكان الاستلام: الإدارة أو مكاتبها في المحافظات.'],
    ]),
  ],
  notEstablished: [L('Which papers the second-copy request needs', 'الورق اللي طلب الإصدار التالي محتاجه'), L('The fees', 'الرسوم')],
});

export const gapsPapersProcedures: Procedure[] = [militaryCertificate];
