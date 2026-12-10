import { L, procedure, steps } from './ministries';
import type { Procedure, Source } from './types';

/**
 * Papers asked for when starting a job. Read in a browser on 2026-12-08 from the Ministry of Labour's page on
 * registering job seekers and the National Organization for Social Insurance's page on form 6. Neither shows a
 * publication date. The form 111 medical exam is not here: the Health Insurance Authority's site could not be
 * opened, so nothing about it has been read.
 */
const READ = { publishedDate: null, checkedAt: '2026-12-08', reviewBy: '2027-01-07', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const page = (id: string, publisher: Source['publisher'], title: Source['title'], url: string, scope: Source['scope']): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher, url, scope, ...READ });

const registrationPage = page('labour-job-seekers',
  L('Ministry of Labour', 'وزارة العمل'),
  L('Ministry of Labour: registering to work', 'وزارة العمل: تسجيل راغبي العمل'),
  'https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86%D9%8A%D9%86/%D8%A7%D9%84%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%88%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D8%B9%D9%85%D9%84/',
  L('Who can register, what to bring, where, and the cost. It does not establish how long the certificate takes or how long it stays valid.', 'مين يقدر يسجل وياخد معاه إيه وفين وبكام. المعلومات دي مش بتحدد الشهادة بتاخد وقت قد إيه ولا صلاحيتها.'));

export const employmentRegistration = procedure({
  id: 'employment-registration',
  category: 'work',
  title: L('Work registration certificate (kaab amal)', 'شهادة القيد (كعب العمل)'),
  keywords: {
    en: ['kaab amal', 'work registration certificate', 'employment registration', 'labour office', 'new job papers', 'new hire papers'],
    ar: ['كعب العمل', 'كعب عمل', 'شهادة قيد', 'مكتب العمل', 'ورق التعيين', 'كعب العمل ضمن مسوغات التعيين', 'ورق الشغل الجديد'],
  },
  audiences: ['egyptian'],
  sources: [registrationPage],
  steps: steps(registrationPage, [
    ['who', 'You can register from age 18, with or without a qualification, including people with disabilities who are trained for work.', 'تقدر تسجل من سن 18 سنة، بمؤهل أو من غير، وكمان ذوي الاحتياجات الخاصة المؤهلين مهنيًا.'],
    ['identity', 'Bring the original of your national ID card, or your birth certificate with a person who vouches for you. Register in person.', 'خد معاك أصل البطاقة، أو شهادة الميلاد ومعاك ضامن. التسجيل لازم يكون بنفسك.'],
    ['also', 'Also bring the original of your military service position, if you have one, and your social insurance number. The insurance office for your address or the social insurance website gives you the number.', 'وكمان أصل موقفك من التجنيد لو موجود، والرقم التأميني. الرقم بتطلعه من مكتب التأمينات التابع لسكنك أو من موقع التأمينات.'],
    ['where', 'Go to an employment office of the labour directorate in your governorate. Automated offices also take it electronically.', 'روح مكتب التشغيل التابع لمديرية العمل في محافظتك. المكاتب المميكنة بتقبل التسجيل إلكترونيًا.'],
    ['card', 'Fill in the registration card, with the officer’s help if you need it. An inspector checks it, then you ask for the registration certificate.', 'املا بطاقة التسجيل بنفسك أو بمساعدة الموظف. المفتش بيراجعها، وبعدين تطلب شهادة القيد.'],
    ['free', 'The service is free. The ministry also lists getting the certificate through the Digital Egypt portal.', 'الخدمة مجانية. والوزارة كاتبة كمان إنك تقدر تطلع الشهادة من بوابة مصر الرقمية.'],
  ]),
  notEstablished: [L('How long it takes and how long the certificate stays valid', 'المدة وصلاحية الشهادة'), L('Whether your employer asks for it', 'لو صاحب الشغل هيطلبها منك')],
});

const formSixPage = page('nosi-form-six',
  L('National Organization for Social Insurance', 'الهيئة القومية للتأمين الاجتماعي'),
  L('Social insurance: notice that a worker has left', 'التأمينات: الإخطار بانتهاء اشتراك مؤمن عليه لدى صاحب العمل'),
  'https://www.nosi.gov.eg/ar/Services/Pages/Info/NotifyTermSecuredSubsEmp.aspx',
  L('Who files form 6 in the private sector and by when. It does not establish how the worker gets a copy or what to do if the employer does not file it.', 'مين بيقدم استمارة 6 في القطاع الخاص وإمتى. المعلومات دي مش بتحدد العامل بياخد نسخته إزاي ولا يعمل إيه لو صاحب الشغل ما قدمهاش.'));

export const socialInsuranceEndNotice = procedure({
  id: 'social-insurance-end-notice',
  category: 'work',
  title: L('Form 6: ending your insurance with an old employer', 'استمارة 6 تأمينات: إنهاء اشتراكك عند صاحب الشغل القديم'),
  keywords: {
    en: ['form 6', 'social insurance form 6', 'end of service form', 'papers for a new job', 'new hire papers'],
    ar: ['استمارة 6', 'استمارة ٦', 'نموذج 6 تأمينات', 'انتهاء الخدمة', 'مسوغات التعيين', 'استمارة 6 ضمن ورق التعيين', 'ورق الشغل الجديد'],
  },
  audiences: ['egyptian'],
  sources: [formSixPage],
  steps: steps(formSixPage, [
    ['who', 'In the private sector it is your old employer who files form 6, the notice that your insurance with them has ended.', 'في القطاع الخاص صاحب الشغل القديم هو اللي بيقدم استمارة 6، إخطار انتهاء اشتراكك عنده.'],
    ['when', 'The employer files it at their social insurance office within a week of the day your work with them ended.', 'بيقدمها في مكتب التأمينات التابع له خلال أسبوع من تاريخ انتهاء خدمتك.'],
  ]),
  notEstablished: [L('How you get your copy', 'إزاي تاخد نسختك'), L('What to do if the old employer does not file it', 'تعمل إيه لو صاحب الشغل القديم ما قدمهاش')],
});

export const workProcedures: Procedure[] = [employmentRegistration, socialInsuranceEndNotice];
