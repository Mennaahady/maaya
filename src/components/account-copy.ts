import type { Language } from '@/lib/i18n/direction';

export type AccountCopy = {
  title: string;
  joinTitle: string;
  sameButton: string;
  openInBrowser: string;
  skip: string;
  hello: string;
  providerRetry: string;
  lead: string;
  back: string;
  signInTitle: string;
  email: string;
  sendLink: string;
  sending: string;
  linkSent: string;
  linkFailed: string;
  invalidEmail: string;
  or: string;
  apple: string;
  google: string;
  providerFailed: string;
  collects: string;
  signedInAs: string;
  signedInNoEmail: string;
  audienceNote: string;
  signOut: string;
  signOutFailed: string;
  deleteTitle: string;
  deleteBody: string;
  deleteStart: string;
  deleteConfirm: string;
  deleteCancel: string;
  deleting: string;
  deleteFailed: string;
  deleted: string;
  privacy: string;
  terms: string;
  support: string;
  entry: string;
  blockedTitle: string;
  blockedBody: string;
  blockedNone: string;
  blockedFailed: string;
  unblock: string;
  unblockFailed: string;
};

export const accountCopy: Record<Language, AccountCopy> = {
  en: {
    title: 'Your account',
    joinTitle: 'Join Ma’aya',
    sameButton: 'New or coming back, it is the same button.',
    openInBrowser: 'Google sign-in does not work in the browser inside Facebook, Instagram and other apps. To sign in, open maayaapp.com in Chrome or Safari: tap the menu (⋯) at the top, then choose to open in your browser.',
    skip: 'Look around first',
    hello: 'Hi, {name}',
    providerRetry: 'Sign-in did not start. Try again.',
    lead: 'An account lets you share what happened to you, check off steps for others, and rate places. You do not need one to read the guidance.',
    back: 'Back to home',
    signInTitle: 'Sign in or create an account',
    email: 'Your email',
    sendLink: 'Email me a sign-in link',
    sending: 'Sending…',
    linkSent: 'Check your email for the sign-in link. It works once.',
    linkFailed: 'We could not send the link. Check the address and try again in a minute.',
    invalidEmail: 'That does not look like an email address.',
    or: 'or',
    apple: 'Continue with Apple',
    google: 'Continue with Google',
    providerFailed: 'Sign-in did not start. Try again, or use the email link.',
    collects: 'We keep your name, your email, the audience you chose, and what you choose to share. Stories are checked by a person before anyone else sees them.',
    signedInAs: 'Signed in as {email}',
    signedInNoEmail: 'You are signed in.',
    audienceNote: 'The audience you pick on the home page is saved to your account.',
    signOut: 'Sign out',
    signOutFailed: 'Could not sign out. Try again.',
    deleteTitle: 'Delete my account',
    deleteBody: 'This deletes your account and everything you wrote with it: check-ins, ratings, places you added, reports, and stories, including stories already published. It cannot be undone.',
    deleteStart: 'Delete my account…',
    deleteConfirm: 'Yes, delete everything',
    deleteCancel: 'Keep my account',
    deleting: 'Deleting…',
    deleteFailed: 'Could not delete the account. Nothing was deleted. Try again, or write to support.',
    deleted: 'Your account and everything you wrote have been deleted.',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    support: 'Support',
    entry: 'Account',
    blockedTitle: 'Blocked people',
    blockedBody: 'Each line is what was on your screen when you blocked its author.',
    blockedNone: 'You have not blocked anyone.',
    blockedFailed: 'Could not load your blocked list. Try again later.',
    unblock: 'Unblock',
    unblockFailed: 'Could not unblock. Try again.',
  },
  ar: {
    title: 'حسابك',
    joinTitle: 'انضم لمعايا',
    sameButton: 'جديد أو راجع، نفس الزرار.',
    openInBrowser: 'تسجيل الدخول بجوجل مش بيشتغل في المتصفح اللي جوه فيسبوك وإنستجرام وغيرهم. عشان تسجّل، افتح maayaapp.com في Chrome أو Safari: دوس على القايمة (⋯) فوق، واختار تفتح في المتصفح.',
    skip: 'اتفرج الأول',
    hello: 'أهلاً يا {name}',
    providerRetry: 'الدخول ماابتداش. جرّب تاني.',
    lead: 'الحساب بيخليك تحكي اللي حصل معاك، وتأكّد خطوات للناس، وتقيّم أماكن. مش محتاج حساب عشان تقرا الإرشادات.',
    back: 'ارجع للرئيسية',
    signInTitle: 'سجّل الدخول أو اعمل حساب',
    email: 'إيميلك',
    sendLink: 'ابعتلي لينك دخول على الإيميل',
    sending: 'بيتبعت…',
    linkSent: 'بصّ على إيميلك هتلاقي لينك الدخول. بيشتغل مرة واحدة.',
    linkFailed: 'ماقدرناش نبعت اللينك. اتأكد من العنوان وجرّب تاني بعد دقيقة.',
    invalidEmail: 'ده مش شكل إيميل.',
    or: 'أو',
    apple: 'كمّل بحساب Apple',
    google: 'كمّل بحساب Google',
    providerFailed: 'الدخول ماابتداش. جرّب تاني أو استخدم لينك الإيميل.',
    collects: 'بنحتفظ باسمك وإيميلك والفئة اللي اخترتها واللي بتختار تشاركه. الحكايات بيراجعها شخص قبل ما حد تاني يشوفها.',
    signedInAs: 'داخل بحساب {email}',
    signedInNoEmail: 'إنت داخل بحسابك.',
    audienceNote: 'الفئة اللي بتختارها في الصفحة الرئيسية بتتحفظ في حسابك.',
    signOut: 'اخرج',
    signOutFailed: 'ماقدرناش نخرجك. جرّب تاني.',
    deleteTitle: 'امسح حسابي',
    deleteBody: 'ده بيمسح حسابك وكل اللي كتبته بيه: التأكيدات والتقييمات والأماكن اللي ضفتها والبلاغات والحكايات، حتى اللي اتنشرت. مفيش رجوع.',
    deleteStart: 'امسح حسابي…',
    deleteConfirm: 'أيوه، امسح كل حاجة',
    deleteCancel: 'خلّي حسابي',
    deleting: 'بيتمسح…',
    deleteFailed: 'ماقدرناش نمسح الحساب. مفيش حاجة اتمسحت. جرّب تاني أو اكتب للدعم.',
    deleted: 'حسابك وكل اللي كتبته اتمسحوا.',
    privacy: 'سياسة الخصوصية',
    terms: 'شروط الاستخدام',
    support: 'الدعم',
    entry: 'الحساب',
    blockedTitle: 'اللي حجبتهم',
    blockedBody: 'كل سطر هو اللي كان قدامك وإنت بتحجب اللي كتبه.',
    blockedNone: 'ماحجبتش حد.',
    blockedFailed: 'ماقدرناش نحمّل قايمة الحجب. جرّب بعدين.',
    unblock: 'شيل الحجب',
    unblockFailed: 'ماقدرناش نشيل الحجب. جرّب تاني.',
  },
};
