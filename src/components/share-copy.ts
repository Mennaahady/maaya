import type { Language } from '@/lib/i18n/direction';
import type { IssueKind } from '@/lib/share/redaction';

export type ShareCopy = {
  optional: string;
  goal: { label: string; placeholder: string };
  institution: { label: string; hint: string; placeholder: string };
  area: { label: string; hint: string; placeholder: string };
  month: { label: string; hint: string };
  steps: { label: string; hint: string };
  requirements: { label: string };
  unexpected: { label: string };
  outcome: { label: string; choose: string; done: string; partly: string; open: string; gaveUp: string };
  advice: { label: string };
  required: string;
  invalidMonth: string;
  errorSummary: string;
  review: string;
  previewTitle: string;
  previewIntro: string;
  fixBefore: string;
  holdNote: string;
  issue: Record<IssueKind, string>;
  displayTitle: string;
  anonymous: string;
  firstName: string;
  firstNameLabel: string;
  submit: string;
  back: string;
  areas: string[];
  cost: { label: string; hint: string };
  invalidCost: string;
  totalCost: string;
};

export const shareCopy: Record<Language, ShareCopy> = {
  en: {
    optional: '(optional)',
    goal: { label: 'What were you trying to get done?', placeholder: 'For example: put the electricity in my name' },
    institution: { label: 'Which office or provider?', hint: 'Name the place, not a person.', placeholder: 'For example: the electricity company branch' },
    area: { label: 'Which area?', hint: 'Neighbourhood or district. Not your street address.', placeholder: 'For example: Maadi' },
    month: { label: 'Which month?', hint: 'The month it happened.' },
    steps: { label: 'What happened when you tried it?', hint: 'Steps in the order they happened. Include visits and what each one needed.' },
    requirements: { label: 'What were you asked to bring or do?' },
    unexpected: { label: 'Was anything different from what you had been told?' },
    outcome: { label: 'How did it end?', choose: 'Choose one', done: 'Done', partly: 'Partly done', open: 'Still open', gaveUp: 'I gave up' },
    advice: { label: 'What would you tell someone about to do the same?' },
    cost: { label: 'What did it cost in total? (EGP)', hint: 'Official fees and normal costs such as copies and photos. Leave out any payment you were not officially asked for.' },
    invalidCost: 'Enter a number above 0, for example 150.',
    totalCost: 'Total cost',
    required: 'Please fill this in.',
    invalidMonth: 'Choose a month that is not in the future.',
    errorSummary: 'Some answers are missing or need fixing.',
    review: 'Review my story',
    previewTitle: 'Check your story before it goes anywhere',
    previewIntro: 'This is how it would read. Nothing is sent or published from this demo.',
    fixBefore: 'Fix these before you continue',
    holdNote: 'A moderator will read these first',
    issue: {
      id: 'Looks like an ID number. Remove it.',
      number: 'A long number. Remove it if it identifies you or someone else.',
      phone: 'Looks like a phone number. Remove it.',
      email: 'Looks like an email address. Remove it.',
      person: 'May name a person. Describe the role and the office instead.',
      allegation: 'Mentions an allegation. A moderator reviews it before anything is published.',
    },
    displayTitle: 'How should your story appear?',
    anonymous: 'Anonymous',
    firstName: 'Show my first name',
    firstNameLabel: 'First name',
    submit: 'Submit for moderation',
    back: 'Back to my answers',
    areas: ['Maadi', 'Zamalek', 'New Cairo', 'Nasr City', 'Heliopolis', 'Dokki', 'Mohandessin', 'Sheikh Zayed', '6th of October', 'Haram'],
  },
  ar: {
    optional: '(اختياري)',
    goal: { label: 'كنت بتحاول تخلّص إيه؟', placeholder: 'مثلًا: أنقل الكهربا على اسمي' },
    institution: { label: 'أنهي مكان أو جهة؟', hint: 'اكتب اسم المكان، مش اسم شخص.', placeholder: 'مثلًا: فرع شركة الكهربا' },
    area: { label: 'في أنهي منطقة؟', hint: 'الحي أو المنطقة. مش عنوان الشارع.', placeholder: 'مثلًا: المعادي' },
    month: { label: 'في أنهي شهر؟', hint: 'الشهر اللي حصل فيه الموضوع.' },
    steps: { label: 'حصل إيه لما جرّبت؟', hint: 'الخطوات بالترتيب. اكتب الزيارات وكل زيارة احتاجت إيه.' },
    requirements: { label: 'طلبوا منك تجيب أو تعمل إيه؟' },
    unexpected: { label: 'فيه حاجة اختلفت عن اللي اتقالك؟' },
    outcome: { label: 'خلصت إزاي؟', choose: 'اختار واحدة', done: 'خلصت', partly: 'خلصت جزئيًا', open: 'لسه مفتوحة', gaveUp: 'سبتها' },
    advice: { label: 'هتقول إيه لحد على وشك يعمل زيك؟' },
    cost: { label: 'كلّفك كام في الآخر؟ (جنيه)', hint: 'الرسوم الرسمية والمصاريف العادية زي التصوير والنسخ. سيب أي مبلغ ماطلبوش منك رسميًا.' },
    invalidCost: 'اكتب رقم أكبر من صفر، مثلًا ١٥٠.',
    totalCost: 'إجمالي التكلفة',
    required: 'من فضلك املا الخانة دي.',
    invalidMonth: 'اختار شهر مش في المستقبل.',
    errorSummary: 'فيه إجابات ناقصة أو محتاجة تصليح.',
    review: 'راجع حكايتي',
    previewTitle: 'راجع حكايتك قبل ما تروح لأي مكان',
    previewIntro: 'كده هتتقرا. مفيش حاجة بتتبعت أو بتتنشر من النسخة التجريبية دي.',
    fixBefore: 'صلّح دول قبل ما تكمّل',
    holdNote: 'مراجع هيقرا دول الأول',
    issue: {
      id: 'شبه رقم بطاقة. شيله.',
      number: 'رقم طويل. شيله لو بيدل عليك أو على حد.',
      phone: 'شبه رقم تليفون. شيله.',
      email: 'شبه إيميل. شيله.',
      person: 'ممكن يكون فيه اسم شخص. وصّف الوظيفة والمكتب بدل الاسم.',
      allegation: 'فيه اتهام. مراجع هيراجعها قبل ما تتنشر.',
    },
    displayTitle: 'تظهر حكايتك إزاي؟',
    anonymous: 'من غير اسم',
    firstName: 'اسمي الأول يظهر',
    firstNameLabel: 'الاسم الأول',
    submit: 'ابعت للمراجعة',
    back: 'ارجع لإجاباتي',
    areas: ['المعادي', 'الزمالك', 'القاهرة الجديدة', 'مدينة نصر', 'مصر الجديدة', 'الدقي', 'المهندسين', 'الشيخ زايد', '٦ أكتوبر', 'الهرم'],
  },
};
