import type { Language } from '@/shared/i18n/direction';

export type AgentCopy = {
  title: string;
  tag: string;
  label: string;
  ask: string;
  asking: string;
  privacy: string;
  empty: string;
  sourcesOnly: string;
  freeLimitOut: string; freeLimitOutCount: string; freeLimitIn: string; freeLimitOutNoPlus: string; freeLimitOutCountNoPlus: string; freeLimitInNoPlus: string; freeLimitSteps: string; seePlus: string; signInForMore: string; keepGoing: string;
  notCovered: string;
  notCoveredInvite: string;
  otherAudience: string;
  changeAudience: string;
  urgent: string;
  ambulance: string;
  police: string;
  tooLong: string;
  personal: string;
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
  partnerNote: string;
  followUp: string; askAgain: string; closeMatches: string; continuing: string;
  consentFirst: string;
};

export const agentCopy: Record<Language, AgentCopy> = {
  en: {
    title: 'Ask Ma’aya',
    tag: 'Not an official source',
    label: 'Your question',
    ask: 'Ask',
    asking: 'Looking it up…',
    privacy: 'Leave out ID numbers, phone numbers and emails.',
    empty: 'Type a question first.',
    sourcesOnly: 'No AI is connected here, so this is the checked information as written.',
    freeLimitOut: 'That was your free question without an account. To keep the conversation going, make a free account: you get more AI questions every day. Need even more? Plus has no daily limit.',
    freeLimitOutCount: 'That was your free question without an account. To keep the conversation going, make a free account: you get {count} AI questions every day. Need even more? Plus has no daily limit.',
    freeLimitIn: 'You have used today’s free AI questions. With Plus you can keep asking, as much as you like, until you get where you are going: {month} a month or {year} a year. Or come back tomorrow for more free questions.',
    // Shown while nothing is sold (src/features/plus/monetization.ts): the same messages without Plus.
    freeLimitOutNoPlus: 'That was your free question without an account. To keep the conversation going, make a free account: you get more AI questions every day.',
    freeLimitOutCountNoPlus: 'That was your free question without an account. To keep the conversation going, make a free account: you get {count} AI questions every day.',
    freeLimitInNoPlus: 'You have used today’s free AI questions. Come back tomorrow for more free questions.',
    freeLimitSteps: 'The checked information below stays free.',
    seePlus: 'Get Plus',
    signInForMore: 'Make a free account',
    keepGoing: 'Want to keep going? Make a free account: you get more AI questions every day, and your step reports count.',
    openService: 'Review the steps for this service',
    partnerNote: 'Not part of the answer: a business that pays to be listed in Ma’aya.',
    followUp: 'Need something else, or is something not clear? Ask a follow-up, or open the steps.',
    askAgain: 'Ask a follow-up',
    closeMatches: 'These may be close to what you need:',
    continuing: 'You saved the steps of {service} and ticked {done} of {total}. Ask what to do next and the answer carries on from there.',
    consentFirst: 'To answer, Ma’aya sends your question to an AI provider. Tick the box below, then press Ask.',
    notCovered: 'We have no checked information on this yet. Nothing is made up.',
    notCoveredInvite: 'You can share what happened to you.',
    otherAudience: 'What we have checked on this covers other people. It depends on your answer to “Who is this for?” on the Home screen.',
    changeAudience: 'Change who this is for',
    urgent: 'Need help now? Call:',
    ambulance: 'Ambulance 123',
    police: 'Police 122',
    tooLong: 'That question is too long. Keep it under 500 characters.',
    personal: 'Your question has what looks like an ID, phone number or email. Take it out and try again.',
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
    label: 'سؤالك',
    ask: 'اسأل',
    asking: 'بدوّر على الإجابة…',
    privacy: 'ماتكتبش أرقام بطاقة أو موبايل أو إيميل.',
    empty: 'اكتب سؤال الأول.',
    sourcesOnly: 'مفيش ذكاء اصطناعي متوصّل هنا، فدي المعلومات المتراجعة زي ما هي.',
    freeLimitOut: 'ده كان سؤالك المجاني من غير حساب. عشان تكمّل كلامك معانا اعمل حساب مجاني: هتاخد أسئلة أكتر للذكاء الاصطناعي كل يوم. ولو محتاج أكتر كمان، Plus من غير حد يومي.',
    freeLimitOutCount: 'ده كان سؤالك المجاني من غير حساب. عشان تكمّل كلامك معانا اعمل حساب مجاني: هتاخد {count} أسئلة للذكاء الاصطناعي كل يوم. ولو محتاج أكتر كمان، Plus من غير حد يومي.',
    freeLimitIn: 'خلصت أسئلة الذكاء الاصطناعي المجانية بتاعة النهارده. مع Plus تقدر تكمّل تسأل براحتك لحد ما توصل للي عايزه: {month} في الشهر أو {year} في السنة. أو ارجع بكرة لأسئلة مجانية تانية.',
    freeLimitOutNoPlus: 'ده كان سؤالك المجاني من غير حساب. عشان تكمّل كلامك معانا اعمل حساب مجاني: هتاخد أسئلة أكتر للذكاء الاصطناعي كل يوم.',
    freeLimitOutCountNoPlus: 'ده كان سؤالك المجاني من غير حساب. عشان تكمّل كلامك معانا اعمل حساب مجاني: هتاخد {count} أسئلة للذكاء الاصطناعي كل يوم.',
    freeLimitInNoPlus: 'خلصت أسئلة الذكاء الاصطناعي المجانية بتاعة النهارده. ارجع بكرة لأسئلة مجانية تانية.',
    freeLimitSteps: 'المعلومات المتراجعة اللي تحت هتفضل مجانية.',
    seePlus: 'اشترك في Plus',
    signInForMore: 'اعمل حساب مجاني',
    keepGoing: 'عايز تكمّل؟ اعمل حساب مجاني: هتاخد أسئلة ذكاء اصطناعي أكتر كل يوم، وتقييماتك للخطوات بتتحسب.',
    openService: 'راجع خطوات الخدمة دي',
    partnerNote: 'مش جزء من الإجابة: نشاط بيدفع عشان يتعرض في معايا.',
    followUp: 'محتاج حاجة تانية، أو في حاجة مش واضحة؟ اسأل سؤال تاني، أو افتح الخطوات.',
    askAgain: 'اسأل سؤال تاني',
    closeMatches: 'دول ممكن يكونوا قريبين من اللي محتاجه:',
    continuing: 'إنت حافظ خطوات {service} وعلّمت على {done} من {total}. اسأل تعمل إيه بعد كده والإجابة هتكمّل من هناك.',
    consentFirst: 'عشان نجاوبك، معايا بيبعت سؤالك لمزوّد ذكاء اصطناعي. علّم على المربع تحت وبعدين دوس اسأل.',
    notCovered: 'لسه معندناش معلومات متراجعة في ده. مفيش حاجة بتتألف.',
    notCoveredInvite: 'ممكن تحكي اللي حصل معاك.',
    otherAudience: 'المعلومات المتراجعة للموضوع ده بتغطي ناس تانيين. ده حسب إجابتك على «إنت مين؟» في الصفحة الرئيسية.',
    changeAudience: 'غيّر اختيارك',
    urgent: 'محتاج مساعدة دلوقتي؟ اتصل:',
    ambulance: 'الإسعاف ١٢٣',
    police: 'النجدة ١٢٢',
    tooLong: 'السؤال طويل. خليه أقل من ٥٠٠ حرف.',
    personal: 'في سؤالك حاجة شبه رقم بطاقة أو موبايل أو إيميل. شيلها وجرّب تاني.',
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
