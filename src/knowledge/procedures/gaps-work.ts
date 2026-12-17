import { medicalForm111, newJobInsurance } from './added-sites';
import { birthCertificateCopy, criminalRecord } from './digital-egypt';
import { militaryCertificate } from './gaps-papers';
import { L, procedure, steps } from './ministries';
import type { Procedure, Source } from './types';
import { employmentRegistration } from './work';

/**
 * One checklist for someone who has just been hired: what to bring, and where each paper comes from. The list is
 * the one a Ministry of Labour job notice asked for, as reported in November 2026. Each "where to get it" step
 * rests on the same source as that paper's own guide. There is no single official list for private companies.
 */
const notice: Source = {
  id: 'elbalad-hiring-notice-2026-12-13',
  publisher: L('Sada El Balad, a news site', 'صدى البلد، موقع إخباري'),
  title: L('A Ministry of Labour job notice and its hiring papers', 'إعلان وظائف من وزارة العمل ومسوغات التعيين'),
  url: 'https://www.elbalad.news/7195429',
  scope: L('The papers one employer asked new hires for. Other employers ask for different ones.', 'الورق اللي شركة واحدة طلبته من المتعينين. الشركات التانية بتطلب حاجات مختلفة.'),
  publishedDate: '2026-11-26',
  checkedAt: '2026-12-13',
  reviewBy: '2027-01-12',
  owner: 'Ma’aya founder (reviewer to be assigned)',
};

/** The source a paper's own guide rests on. */
const from = (guide: Procedure, idStart: string): Source => {
  const found = guide.sources.find(source => source.id.startsWith(idStart));
  if (!found) throw new Error(`${guide.id} has no source starting with ${idStart}`);
  return found;
};

const birth = from(birthCertificateCopy, 'digital-egypt-birth-certificate-copy');
const record = from(criminalRecord, 'digital-egypt-criminal-record');
const labour = from(employmentRegistration, 'labour-job-seekers');
const form111 = from(medicalForm111, 'elbalad-form-111');
const military = from(militaryCertificate, 'tagned-exemption-request');
const insurance = from(newJobInsurance, 'nosi-private-worker');

export const newHirePapers = procedure({
  id: 'new-hire-papers',
  category: 'work',
  title: L('Hiring papers: what to bring and where to get them', 'مسوغات التعيين: الورق وتطلعه منين'),
  keywords: {
    en: ['new job papers', 'new hire papers', 'mosawghat el ta3yeen'],
    ar: ['مسوغات التعيين', 'ورق التعيين'],
  },
  audiences: ['egyptian'],
  sources: [notice, birth, record, labour, form111, military, insurance],
  steps: [
    ...steps(notice, [
      ['ask', 'Employers ask for different papers, so ask yours for its list. As one example, a Ministry of Labour job notice in November 2026 asked for the papers below.', 'كل جهة بتطلب ورق مختلف، فاسأل جهة شغلك على قائمتها. كمثال، إعلان وظائف من وزارة العمل في نوفمبر 2026 طلب الورق ده.'],
      ['copies', 'Six personal photos, three copies of your national ID card, your birth certificate (original and copy), your qualification certificate and, for men, the military service certificate.', '6 صور شخصية، و3 صور للبطاقة، وشهادة الميلاد (أصل وصورة)، وشهادة المؤهل، وللرجالة شهادة الخدمة العسكرية.'],
      ['rest', 'A recent work registration certificate (kaab amal), a criminal record certificate addressed to the company, medical Form 111 and a social insurance printout.', 'كعب عمل حديث، وفيش جنائي موجه للشركة، ونموذج 111 تأمين صحي، وبرنت تأمينات.'],
    ]),
    ...steps(birth, [
      ['birth', 'Birth certificate: order a computerised copy on the Digital Egypt portal and it is delivered to your address.', 'شهادة الميلاد: اطلب نسخة مميكنة من بوابة مصر الرقمية وتوصلك على عنوانك.'],
    ]),
    ...steps(record, [
      ['record', 'Criminal record certificate: request it on Digital Egypt. Your fingerprints must already be registered with Civil Status. It is finished within 72 hours and sent by post.', 'الفيش: اطلبه من مصر الرقمية. لازم تكون بصماتك متسجلة قبل كده في الأحوال المدنية. بيخلص خلال 72 ساعة ويجيلك بالبريد.'],
    ]),
    ...steps(labour, [
      ['kaab', 'Work registration certificate: free, from a labour directorate employment office. Take your national ID, your military position and your insurance number.', 'كعب العمل: ببلاش، من مكتب التشغيل بمديرية العمل. خد بطاقتك وموقفك من التجنيد ورقمك التأميني.'],
      ['number', 'Insurance number: the social insurance office for your address gives it, or the social insurance website.', 'الرقم التأميني: من مكتب التأمينات اللي تبع عنوانك، أو من موقع التأمينات.'],
    ]),
    ...steps(form111, [
      ['form111', 'Form 111: buy it at a Health Insurance office or some post offices, have your employer fill and stamp it, then book the exam on 19806 or 105.', 'نموذج 111: اشتريه من التأمين الصحي أو بعض مكاتب البريد، وخلي جهة شغلك تملاه وتختمه، وبعدين احجز الكشف على 19806 أو 105.'],
    ]),
    ...steps(military, [
      ['military', 'Military certificate: for an exemption certificate, register a request on the conscription website and choose where to collect it.', 'شهادة التجنيد: لشهادة الإعفاء، سجل طلب على موقع التجنيد واختار تستلمها منين.'],
    ]),
    ...steps(insurance, [
      ['after', 'After you start, your employer must register you for social insurance within two weeks.', 'بعد ما تستلم الشغل، جهة العمل لازم تأمن عليك خلال أسبوعين.'],
    ]),
  ],
  notEstablished: [L('Your own employer’s list', 'قائمة جهة شغلك نفسها'), L('What women are asked for instead of the military certificate', 'الستات بيتطلب منهم إيه بدل شهادة الجيش')],
});

export const gapsWorkProcedures: Procedure[] = [newHirePapers];
