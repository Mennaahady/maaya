import type { Language } from '@/lib/i18n/direction';

export type AgentCopy = {
  title: string;
  tag: string;
  lead: string;
  label: string;
  ask: string;
  asking: string;
  privacy: string;
  empty: string;
  from: string;
  checked: string;
  openSource: string;
  sourcesOnly: string;
  notCovered: string;
  otherAudience: string;
  tooLong: string;
  personal: string;
  badAnswer: string;
  refused: string;
  error: string;
  rateLimited: string;
  consentLabel: string;
  consentLink: string;
  consentNeeded: string;
  agreed: string;
  withdraw: string;
  withdrawn: string;
  reportNote: string;
  openService: string;
  consentFirst: string;
};

export const agentCopy: Record<Language, AgentCopy> = {
  en: {
    title: 'Ask Ma’aya',
    tag: 'Not an official source',
    lead: 'Ask in your own words, in English or Arabic. Ma’aya answers only from the reviewed sources and shows where each sentence comes from. If they do not cover it, it says so.',
    label: 'Your question',
    ask: 'Ask',
    asking: 'Reading the sources…',
    privacy: 'Pressing the button sends your question to our server and to the AI provider. Leave out ID numbers, phone numbers and emails. Nothing is saved.',
    empty: 'Type a question first.',
    from: 'Sources',
    checked: 'Checked',
    openSource: 'Open source',
    sourcesOnly: 'No AI is connected here, so this is what the reviewed sources say, as written.',
    openService: 'Review the steps for this service',
    consentFirst: 'To answer, Ma’aya sends your question to an AI provider. Tick the box below, then press Ask.',
    notCovered: 'The reviewed sources do not cover this yet. Nothing is made up. You can share what happened to you.',
    otherAudience: 'The reviewed sources for this cover other people, not your choice at the top of the page. Nothing sourced for you yet.',
    tooLong: 'That question is too long. Keep it under 500 characters.',
    personal: 'Your question has what looks like an ID, phone number or email. Take it out and try again.',
    badAnswer: 'The AI answer did not cite the sources properly, so it was thrown away. Try rephrasing.',
    refused: 'The AI declined to answer this one.',
    error: 'Something went wrong. Try again in a minute.',
    rateLimited: 'Too many questions just now. Wait a minute and try again.',
    consentLabel: 'I agree that my question is sent to Ma’aya’s server and to Anthropic, the AI provider, to write the summary. Nothing is saved by us.',
    consentLink: 'Privacy policy',
    consentNeeded: 'Tick the box to use the AI summary.',
    agreed: 'You agreed to send questions to the AI provider.',
    withdraw: 'Take back my agreement',
    withdrawn: 'Agreement taken back. The AI summary is off until you agree again.',
    reportNote: 'Your question and this answer are sent with the report so a person can see what went wrong.',
  },
  ar: {
    title: 'اسأل معايا',
    tag: 'مش مصدر رسمي',
    lead: 'اسأل بكلامك، بالعربي أو الإنجليزي. معايا بيجاوب من المصادر المراجعة بس وبيوريك كل جملة جاية منين. ولو مش مغطّياها بيقولك كده.',
    label: 'سؤالك',
    ask: 'اسأل',
    asking: 'بقرا المصادر…',
    privacy: 'لما تدوس الزرار، سؤالك بيتبعت للسيرفر بتاعنا ولمزوّد الذكاء الاصطناعي. ماتكتبش أرقام بطاقة أو موبايل أو إيميل. مفيش حاجة بتتحفظ.',
    empty: 'اكتب سؤال الأول.',
    from: 'المصادر',
    checked: 'اتراجع',
    openSource: 'افتح المصدر',
    sourcesOnly: 'مفيش ذكاء اصطناعي متوصّل هنا، فده اللي المصادر المراجعة بتقوله زي ما هو.',
    openService: 'راجع خطوات الخدمة دي',
    consentFirst: 'عشان نجاوبك، معايا بيبعت سؤالك لمزوّد ذكاء اصطناعي. علّم على المربع تحت وبعدين دوس اسأل.',
    notCovered: 'المصادر المراجعة مش بتغطي ده لسه. مفيش حاجة بتتألف. ممكن تحكي اللي حصل معاك.',
    otherAudience: 'المصادر المراجعة للموضوع ده بتغطي ناس تانيين مش اختيارك اللي فوق. مفيش حاجة موثّقة ليك لسه.',
    tooLong: 'السؤال طويل. خليه أقل من ٥٠٠ حرف.',
    personal: 'في سؤالك حاجة شبه رقم بطاقة أو موبايل أو إيميل. شيلها وجرّب تاني.',
    badAnswer: 'إجابة الذكاء الاصطناعي ماذكرتش المصادر صح فاتشالت. جرّب صياغة تانية.',
    refused: 'الذكاء الاصطناعي رفض يجاوب على ده.',
    error: 'حصلت مشكلة. جرّب تاني بعد دقيقة.',
    rateLimited: 'أسئلة كتير دلوقتي. استنى دقيقة وجرّب تاني.',
    consentLabel: 'أوافق إن سؤالي يتبعت لسيرفر معايا ولـAnthropic، مزوّدة الذكاء الاصطناعي، عشان تكتب الملخص. إحنا مابنحفظش حاجة.',
    consentLink: 'سياسة الخصوصية',
    consentNeeded: 'علّم على المربع عشان تستخدم الملخص بالذكاء الاصطناعي.',
    agreed: 'إنت وافقت إن الأسئلة تتبعت لمزوّدة الذكاء الاصطناعي.',
    withdraw: 'رجّع موافقتي',
    withdrawn: 'الموافقة اترجعت. الملخص بالذكاء الاصطناعي مقفول لحد ما توافق تاني.',
    reportNote: 'سؤالك وإجابة الملخص بيتبعتوا مع البلاغ عشان شخص يشوف إيه اللي غلط.',
  },
};
