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
};

export const agentCopy: Record<Language, AgentCopy> = {
  en: {
    title: 'AI summary',
    tag: 'Not an official source',
    lead: 'The AI reads only the reviewed sources and cites each sentence. If they do not cover your question it says so.',
    label: 'Your question',
    ask: 'Summarise from the sources',
    asking: 'Reading the sources…',
    privacy: 'Pressing the button sends your question to our server and to the AI provider. Leave out ID numbers, phone numbers and emails. Nothing is saved.',
    empty: 'Type a question first.',
    from: 'Sources',
    checked: 'Checked',
    openSource: 'Open source',
    sourcesOnly: 'The AI summary is not switched on here, so these are the source passages as written.',
    notCovered: 'The reviewed sources do not cover this yet. Nothing is made up. You can share what happened to you.',
    otherAudience: 'The reviewed sources for this cover other people, not your choice at the top of the page. Nothing sourced for you yet.',
    tooLong: 'That question is too long. Keep it under 500 characters.',
    personal: 'Your question has what looks like an ID, phone number or email. Take it out and try again.',
    badAnswer: 'The AI answer did not cite the sources properly, so it was thrown away. Try rephrasing.',
    refused: 'The AI declined to answer this one.',
    error: 'Something went wrong. Try again in a minute.',
    rateLimited: 'Too many questions just now. Wait a minute and try again.',
  },
  ar: {
    title: 'ملخص بالذكاء الاصطناعي',
    tag: 'مش مصدر رسمي',
    lead: 'الذكاء الاصطناعي بيقرا المصادر المراجعة بس وبيذكر المصدر عند كل جملة. لو المصادر مش بتغطي سؤالك بيقولك كده.',
    label: 'سؤالك',
    ask: 'لخّصلي من المصادر',
    asking: 'بقرا المصادر…',
    privacy: 'لما تدوس الزرار، سؤالك بيتبعت للسيرفر بتاعنا ولمزوّد الذكاء الاصطناعي. ماتكتبش أرقام بطاقة أو موبايل أو إيميل. مفيش حاجة بتتحفظ.',
    empty: 'اكتب سؤال الأول.',
    from: 'المصادر',
    checked: 'اتراجع',
    openSource: 'افتح المصدر',
    sourcesOnly: 'الملخص بالذكاء الاصطناعي مش شغال هنا، فده نص المصادر زي ما هو.',
    notCovered: 'المصادر المراجعة مش بتغطي ده لسه. مفيش حاجة بتتألف. ممكن تحكي اللي حصل معاك.',
    otherAudience: 'المصادر المراجعة للموضوع ده بتغطي ناس تانيين مش اختيارك اللي فوق. مفيش حاجة موثّقة ليك لسه.',
    tooLong: 'السؤال طويل. خليه أقل من ٥٠٠ حرف.',
    personal: 'في سؤالك حاجة شبه رقم بطاقة أو موبايل أو إيميل. شيلها وجرّب تاني.',
    badAnswer: 'إجابة الذكاء الاصطناعي ماذكرتش المصادر صح فاتشالت. جرّب صياغة تانية.',
    refused: 'الذكاء الاصطناعي رفض يجاوب على ده.',
    error: 'حصلت مشكلة. جرّب تاني بعد دقيقة.',
    rateLimited: 'أسئلة كتير دلوقتي. استنى دقيقة وجرّب تاني.',
  },
};
