import type { Language } from '@/shared/i18n/direction';

export type FeedbackCopy = {
  open: string; close: string; goal: string; foundQuestion: string; found: { yes: string; partly: string; no: string };
  missing: string; optional: string; privacy: string; addressLabel: string; send: string; sendAgain: string;
  copy: string; copied: string; copyFailed: string; drafted: string; needGoal: string; needFound: string;
  inviteTitle: string; inviteBody: string; dismiss: string;
  pageTitle: string; pageIntro: string; back: string;
};

export const feedbackCopy: Record<Language, FeedbackCopy> = {
  en: {
    open: 'Give feedback', close: 'Close',
    goal: 'What were you trying to do?',
    foundQuestion: 'Did you find your next step?', found: { yes: 'Yes', partly: 'Partly', no: 'No' },
    missing: 'What was missing or confusing?', optional: '(optional)',
    privacy: 'Please do not write ID numbers, documents or other personal details.',
    addressLabel: 'This opens a draft in your email app. You can also write to',
    send: 'Open email draft', sendAgain: 'Open the draft again',
    copy: 'Copy address', copied: 'Address copied.', copyFailed: 'Your browser would not copy it. Select the address above and copy it yourself.',
    drafted: 'A draft is open in your email app. Nothing is sent until you press send there. If nothing opened, copy the address and write to us.',
    needGoal: 'Tell us what you were trying to do.', needFound: 'Choose Yes, Partly or No.',
    inviteTitle: 'Help shape Ma’aya', inviteBody: 'Tell us what you were trying to do and whether you found your next step. It takes a minute.', dismiss: 'Not now',
    pageTitle: 'Give feedback', pageIntro: 'Ma’aya is new, and what you tell us decides what we fix next. Three short questions.', back: 'Back to Ma’aya',
  },
  ar: {
    open: 'ابعتلنا رأيك', close: 'اقفل',
    goal: 'كنت بتحاول تعمل إيه؟',
    foundQuestion: 'لقيت خطوتك الجاية؟', found: { yes: 'أيوه', partly: 'جزئيًا', no: 'لأ' },
    missing: 'إيه اللي كان ناقص أو لخبطك؟', optional: '(اختياري)',
    privacy: 'من فضلك ماتكتبش أرقام هوية أو مستندات أو أي بيانات شخصية.',
    addressLabel: 'ده بيفتح مسودة في تطبيق الإيميل عندك. وتقدر كمان تكتب على',
    send: 'افتح مسودة الإيميل', sendAgain: 'افتح المسودة تاني',
    copy: 'انسخ العنوان', copied: 'العنوان اتنسخ.', copyFailed: 'المتصفح ماقدرش ينسخ. علّم على العنوان اللي فوق وانسخه بإيدك.',
    drafted: 'فيه مسودة مفتوحة في تطبيق الإيميل. مفيش حاجة اتبعتت لحد ما تدوس إرسال هناك. لو ماحصلش حاجة، انسخ العنوان واكتبلنا.',
    needGoal: 'قولنا كنت بتحاول تعمل إيه.', needFound: 'اختار أيوه أو جزئيًا أو لأ.',
    inviteTitle: 'ساعدنا نحسّن معايا', inviteBody: 'قولنا كنت بتحاول تعمل إيه ولقيت خطوتك الجاية ولا لأ. بياخد دقيقة.', dismiss: 'مش دلوقتي',
    pageTitle: 'ابعتلنا رأيك', pageIntro: 'معايا لسه جديد، واللي تقوله هو اللي بيحدد هنصلّح إيه بعد كده. تلات أسئلة قصيرة.', back: 'ارجع لمعايا',
  },
};
