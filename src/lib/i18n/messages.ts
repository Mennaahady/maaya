import type { Language } from './direction';

type MessageSet = {
  home: string;
  language: string;
  eyebrow: string;
  title: string;
  description: string;
  prompt: string;
  placeholder: string;
  privacy: string;
  submit: string;
  notConnected: string;
  howItWorks: string;
  trustTitle: string;
  official: string;
  officialNote: string;
  community: string;
  communityNote: string;
  clearNext: string;
  clearNote: string;
  footer: string;
  workingName: string;
};

export const messages: Record<Language, MessageSet> = {
  en: {
    home: 'Meshwarmate home',
    language: 'Language',
    eyebrow: 'Everyday life, figured out together',
    title: 'Real life in Egypt. Figured out together.',
    description: 'The little things, the big things, and everything in between. Hear what worked for people, get a little context, and figure out your next move.',
    prompt: 'What’s on your mind?',
    placeholder: 'Finding a plumber? Getting settled in a new neighborhood? Start anywhere…',
    privacy: 'Keep ID numbers and private details out of your question.',
    submit: 'Let’s figure it out',
    notConnected: 'The people-powered guide is still being set up. Nothing was sent or saved.',
    howItWorks: 'Better, together',
    trustTitle: 'Good advice has a story behind it.',
    official: 'Helpful info',
    officialNote: ' linked when it matters, so you can dig deeper.',
    community: 'Real-life stories',
    communityNote: ' from people who’ve been there. Always a personal experience, never a rule.',
    clearNext: 'Your next move',
    clearNote: ' brings the useful bits together in one place.',
    footer: 'Good questions are better together.',
    workingName: 'Meshwarmate',
  },
  ar: {
    home: 'الصفحة الرئيسية — مشوار',
    language: 'اللغة',
    eyebrow: 'الحياة اليومية نفهمها سوا',
    title: 'الحياة اليومية في مصر؟ نفهمها سوا.',
    description: 'من الحاجات الصغيرة للكبير، وكل اللي بينهم. اسمع اللي نفع مع الناس، خد فكرة أوضح، وحدد خطوتك الجاية.',
    prompt: 'إيه اللي في بالك؟',
    placeholder: 'بتدور على صنايعي؟ لسه منتقل لحي جديد؟ ابدأ من أي حتة…',
    privacy: 'خلي أرقام الهوية والتفاصيل الخاصة بره سؤالك.',
    submit: 'يلا نفكر فيها سوا',
    notConnected: 'دليل الناس لسه بيتجهز. ما اتبعتش أو اتحفظت أي بيانات.',
    howItWorks: 'الناس لبعضها',
    trustTitle: 'أحلى نصيحة وراها حكاية.',
    official: 'معلومة مفيدة',
    officialNote: ' بروابط تظهر وقت ما تحتاجها.',
    community: 'حكايات من الواقع',
    communityNote: ' من ناس عدّت بنفس التجربة. حكاية شخصية، مش قاعدة.',
    clearNext: 'خطوتك الجاية',
    clearNote: ' بنجمع فيها المفيد كله في مكان واحد.',
    footer: 'السؤال بيبقى أسهل لما نسأله سوا.',
    workingName: 'مشوار',
  },
};
