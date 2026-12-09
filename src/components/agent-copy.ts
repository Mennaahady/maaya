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
  sourcesOnly: string;
  freeLimitOut: string; freeLimitIn: string; seePlus: string; signInForMore: string;
  notCovered: string;
  notCoveredInvite: string;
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
    lead: 'Ask in your own words, in English or Arabic. Ma’aya answers only from information it has checked. If that does not cover your question, it says so.',
    label: 'Your question',
    ask: 'Ask',
    asking: 'Looking it up…',
    privacy: 'Leave out ID numbers, phone numbers and emails.',
    empty: 'Type a question first.',
    sourcesOnly: 'No AI is connected here, so this is the checked information as written.',
    freeLimitOut: 'You have used today’s free AI question. Here is the checked information as written, and it stays free. Sign in for your own free question each day, or get Plus for as many as you like.',
    freeLimitIn: 'You have used today’s free AI question. Here is the checked information as written, and it stays free. Plus gives you as many questions as you like.',
    seePlus: 'See Plus',
    signInForMore: 'Sign in',
    openService: 'Review the steps for this service',
    consentFirst: 'To answer, Ma’aya sends your question to an AI provider. Tick the box below, then press Ask.',
    notCovered: 'We have no checked information on this yet. Nothing is made up.',
    notCoveredInvite: 'You can share what happened to you.',
    otherAudience: 'What we have checked on this covers other people, not your choice at the top of the screen. Nothing for you yet.',
    tooLong: 'That question is too long. Keep it under 500 characters.',
    personal: 'Your question has what looks like an ID, phone number or email. Take it out and try again.',
    badAnswer: 'The AI answer did not match the checked information, so it was thrown away. Try rephrasing.',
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
    lead: 'اسأل بكلامك، بالعربي أو الإنجليزي. معايا بيجاوب من المعلومات المتراجعة بس. ولو مش مغطّية سؤالك بيقولك كده.',
    label: 'سؤالك',
    ask: 'اسأل',
    asking: 'بدوّر على الإجابة…',
    privacy: 'ماتكتبش أرقام بطاقة أو موبايل أو إيميل.',
    empty: 'اكتب سؤال الأول.',
    sourcesOnly: 'مفيش ذكاء اصطناعي متوصّل هنا، فدي المعلومات المتراجعة زي ما هي.',
    freeLimitOut: 'استخدمت سؤال الذكاء الاصطناعي المجاني النهارده. دي المعلومات المتراجعة زي ما هي، وهتفضل مجانية. سجّل دخول عشان يبقى ليك سؤالك المجاني كل يوم، أو خد Plus لأسئلة بلا حدود.',
    freeLimitIn: 'استخدمت سؤال الذكاء الاصطناعي المجاني النهارده. دي المعلومات المتراجعة زي ما هي، وهتفضل مجانية. Plus بيديك أسئلة بلا حدود.',
    seePlus: 'شوف Plus',
    signInForMore: 'سجّل دخول',
    openService: 'راجع خطوات الخدمة دي',
    consentFirst: 'عشان نجاوبك، معايا بيبعت سؤالك لمزوّد ذكاء اصطناعي. علّم على المربع تحت وبعدين دوس اسأل.',
    notCovered: 'لسه معندناش معلومات متراجعة في ده. مفيش حاجة بتتألف.',
    notCoveredInvite: 'ممكن تحكي اللي حصل معاك.',
    otherAudience: 'المعلومات المتراجعة للموضوع ده بتغطي ناس تانيين مش اختيارك اللي فوق. مفيش حاجة ليك لسه.',
    tooLong: 'السؤال طويل. خليه أقل من ٥٠٠ حرف.',
    personal: 'في سؤالك حاجة شبه رقم بطاقة أو موبايل أو إيميل. شيلها وجرّب تاني.',
    badAnswer: 'إجابة الذكاء الاصطناعي ماطابقتش المعلومات المتراجعة فاتشالت. جرّب صياغة تانية.',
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
