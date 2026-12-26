import type { Language } from '@/shared/i18n/direction';

/** Words for the invitation to share an experience, for the sign-in screen it leads to, and for a check-in written before signing in. */
export type InviteCopy = {
  title: string;
  body: string;
  accept: string;
  later: string;
  explainTitle: string;
  explainSteps: string;
  explainReview: string;
  explainDevice: string;
  explainSignIn: string;
  backToGuide: string;
  /** On the sign-in screen, when it was opened from the invitation. */
  accountTitle: string;
  accountNext: string;
  /** The story form, opened after signing in from the invitation. */
  shareReady: string;
  shareCancel: string;
  /** A check-in written before signing in. */
  draftNote: string;
  draftSend: string;
};

export const inviteCopy: Record<Language, InviteCopy> = {
  en: {
    title: 'Already tried this process?',
    body: 'Share what happened so the next person knows what to expect. You’ll need a free account to share. You can keep using the guide without one.',
    accept: 'Share my experience',
    later: 'Maybe later',
    explainTitle: 'Before you share',
    explainSteps: 'Next you’ll sign in or create a free account, then see the story form. Nothing is sent until you review it and choose Submit for moderation.',
    explainReview: 'A person reads every story before anyone else can. It stays anonymous unless you choose to show your first name.',
    explainDevice: 'Your checklist stays on this device either way.',
    explainSignIn: 'Sign in or create a free account',
    backToGuide: 'Back to guide',
    accountTitle: 'Sign in or create a free account',
    accountNext: 'The next screen is where you review your story. Nothing is sent until you choose Submit for moderation there.',
    shareReady: 'You’re signed in. Write your story, review it, then choose Submit for moderation. Nothing is sent before that.',
    shareCancel: 'Cancel and go back to the guide',
    draftNote: 'Written before you signed in. It stays on this device until you send it.',
    draftSend: 'Send it',
  },
  ar: {
    title: 'جرّبت تخلّص الورق ده قبل كده؟',
    body: 'احكي تجربتك عشان اللي بعدك يعرف يتوقّع إيه. محتاج حساب مجاني عشان تشارك، وتقدر تكمّل الدليل من غير حساب.',
    accept: 'احكي تجربتي',
    later: 'مش دلوقتي',
    explainTitle: 'قبل ما تشارك',
    explainSteps: 'بعد كده هتسجّل دخولك أو تعمل حساب مجاني، وبعدها هتلاقي استمارة الحكاية. مفيش حاجة بتتبعت غير لما تراجعها وتدوس «ابعت للمراجعة».',
    explainReview: 'شخص بيقرا كل حكاية قبل ما حد تاني يشوفها. وبتفضل من غير اسمك إلا لو اخترت تظهر اسمك الأول.',
    explainDevice: 'قايمة خطواتك بتفضل على جهازك ده في الحالتين.',
    explainSignIn: 'سجّل دخولك أو اعمل حساب مجاني',
    backToGuide: 'ارجع للدليل',
    accountTitle: 'سجّل دخولك أو اعمل حساب مجاني',
    accountNext: 'الشاشة اللي بعد كده هي اللي هتراجع فيها حكايتك. مفيش حاجة بتتبعت غير لما تدوس «ابعت للمراجعة» هناك.',
    shareReady: 'إنت دخلت حسابك. اكتب حكايتك وراجعها، وبعدها دوس «ابعت للمراجعة». مفيش حاجة بتتبعت قبل كده.',
    shareCancel: 'إلغاء والرجوع للدليل',
    draftNote: 'اتكتبت قبل ما تسجّل دخولك. بتفضل على جهازك ده لحد ما تبعتها.',
    draftSend: 'ابعتها',
  },
};
