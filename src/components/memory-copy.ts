import type { Language } from '@/shared/i18n/direction';

type MemoryCopy = {
  title: string; shared: string; nothing: string; checklists: string; ticks: string; dates: string; who: string; forget: string; forgetAsk: string; keep: string;
  claim: string; claimNote: string; share: string; shareNote: string; consentOn: string; withdraw: string; clear: string; clearAsk: string; sent: string;
  rememberTitle: string; rememberWhat: string; remember: string; cancel: string;
  nextTitle: string; nextStep: string; which: string; review: string; open: string; done: string; archive: string; remind: string;
};

export const memoryCopy: Record<Language, MemoryCopy> = {
  en: {
    title: 'What Ma’aya remembers', shared: 'This is kept on this device. Anyone who uses it can see what was saved without signing in.', nothing: 'Nothing is saved.', checklists: 'Checklists', ticks: '{done} of {all} steps ticked', dates: 'Expiry dates', who: 'Who you said you are', forget: 'Forget', forgetAsk: 'Forget this, with its ticks and linked reminders? This cannot be undone.', keep: 'Keep it',
    claim: 'Keep with my account', claimNote: 'Saved without an account.', share: 'Use my ticked steps in answers', shareNote: 'Sends the service you have open and which steps are ticked with your question. No notes, dates or answers.', consentOn: 'You agreed to use the AI assistant.', withdraw: 'Withdraw', clear: 'Forget everything', clearAsk: 'Forget every checklist, date and choice on this device? This cannot be undone.', sent: 'Forgetting removes it from this device. It does not erase questions already sent to the AI service.',
    rememberTitle: 'Remember this journey on this device', rememberWhat: 'Saved: the service, its steps, what you tick, and how each step went if you say. Not saved: your questions or answers. Anyone using this device can see it.', remember: 'Remember it', cancel: 'Cancel',
    nextTitle: 'Where you are', nextStep: 'Next step', which: 'Which one are you continuing?', review: 'Something changed in a saved checklist. Look at it before going on.', open: 'Open', done: 'Every step is ticked for {service}.', archive: 'Put it away', remind: 'Set an expiry reminder',
  },
  ar: {
    title: 'معايا فاكرة إيه', shared: 'ده محفوظ على الجهاز. أي حد بيستخدمه يقدر يشوف اللي اتحفظ من غير تسجيل دخول.', nothing: 'مفيش حاجة محفوظة.', checklists: 'القوايم', ticks: '{done} من {all} خطوات متعلّمة', dates: 'تواريخ الانتهاء', who: 'قلت إنك', forget: 'انسى', forgetAsk: 'تنسى ده بعلاماته وتذكيراته؟ مش هينفع ترجعه.', keep: 'سيبه',
    claim: 'خليها مع حسابي', claimNote: 'محفوظة من غير حساب.', share: 'استخدم خطواتي المتعلّمة في الإجابات', shareNote: 'بيبعت مع سؤالك الخدمة المفتوحة والخطوات المتعلّمة بس. من غير ملاحظات ولا تواريخ ولا إجابات.', consentOn: 'وافقت على استخدام المساعد الذكي.', withdraw: 'اسحب موافقتي', clear: 'انسى كل حاجة', clearAsk: 'تنسى كل القوايم والتواريخ والاختيارات على الجهاز ده؟ مش هينفع ترجعها.', sent: 'النسيان بيمسح من الجهاز ده. ما بيمسحش الأسئلة اللي اتبعتت لخدمة الذكاء الاصطناعي.',
    rememberTitle: 'افتكر المشوار ده على الجهاز', rememberWhat: 'بيتحفظ: الخدمة وخطواتها واللي بتعلّم عليه، ورأيك في كل خطوة لو قلته. مش بيتحفظ: أسئلتك ولا إجاباتك. أي حد بيستخدم الجهاز يقدر يشوفه.', remember: 'افتكره', cancel: 'إلغاء',
    nextTitle: 'إنت فين', nextStep: 'الخطوة الجاية', which: 'بتكمّل أنهي واحدة؟', review: 'فيه حاجة اتغيرت في قايمة محفوظة. بص عليها قبل ما تكمّل.', open: 'افتح', done: 'كل خطوات {service} متعلّمة.', archive: 'شيلها على جنب', remind: 'اعمل تذكير انتهاء',
  },
};
