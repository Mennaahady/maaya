import type { Language } from '@/shared/i18n/direction';

export type AccountCopy = {
  title: string;
  joinTitle: string;
  openInBrowser: string;
  useEmail: string;
  codeLabel: string;
  codeSubmit: string;
  codeChecking: string;
  codeFailed: string;
  resend: string;
  offline: string;
  linkSentInApp: string;
  skip: string;
  signInWhy: string;
  hello: string;
  providerRetry: string;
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
  signedInAs: string;
  signedInNoEmail: string;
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
  blockedNone: string;
  blockedFailed: string;
  unblock: string;
  unblockFailed: string;
};

export const accountCopy: Record<Language, AccountCopy> = {
  en: {
    title: 'Your account',
    joinTitle: 'Join Ma’aya',
    openInBrowser: 'Google sign-in does not work in the browser inside Facebook, Instagram and other apps. To sign in, open maayaapp.com in Chrome or Safari: tap the menu (⋯) at the top, then choose to open in your browser.',
    useEmail: 'Google sign-in does not work in the browser inside Facebook, Instagram and other apps. Sign in with your email instead.',
    codeLabel: 'Code from the email',
    codeSubmit: 'Sign in',
    codeChecking: 'Checking…',
    codeFailed: 'That code did not work. It may have expired, so check it or send a new one.',
    resend: 'Send a new code',
    offline: 'You seem to be offline. Check your connection and try again.',
    linkSentInApp: 'Check your email, and the spam folder. Type the code below to stay on this page: the link would open in another browser, which does not have your checklist.',
    skip: 'Continue as guest',
    signInWhy: 'An account gives you more AI questions every day, and lets you share your experience and count your check-ins.',
    hello: 'Hi, {name}',
    providerRetry: 'Sign-in did not start. Try again.',
    back: 'Back to home',
    signInTitle: 'Sign in or create a free account',
    email: 'Your email',
    sendLink: 'Email me a sign-in code',
    sending: 'Sending…',
    linkSent: 'Check your email, and the spam folder. Type the code below, or tap the link.',
    linkFailed: 'We could not send the email. Check the address and try again in a minute.',
    invalidEmail: 'That does not look like an email address.',
    or: 'or',
    apple: 'Continue with Apple',
    google: 'Continue with Google',
    providerFailed: 'Sign-in did not start. Try again, or use the email link.',
    signedInAs: 'Signed in as {email}',
    signedInNoEmail: 'You are signed in.',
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
    blockedNone: 'You have not blocked anyone.',
    blockedFailed: 'Could not load your blocked list. Try again later.',
    unblock: 'Unblock',
    unblockFailed: 'Could not unblock. Try again.',
  },
  ar: {
    title: 'حسابك',
    joinTitle: 'انضم لمعايا',
    openInBrowser: 'تسجيل الدخول بجوجل مش بيشتغل في المتصفح اللي جوه فيسبوك وإنستجرام وغيرهم. عشان تسجّل، افتح maayaapp.com في Chrome أو Safari: دوس على القايمة (⋯) فوق، واختار تفتح في المتصفح.',
    useEmail: 'تسجيل الدخول بجوجل مش بيشتغل في المتصفح اللي جوه فيسبوك وإنستجرام وغيرهم. ادخل بالإيميل بدالها.',
    codeLabel: 'الكود اللي في الإيميل',
    codeSubmit: 'دخول',
    codeChecking: 'بنتأكد…',
    codeFailed: 'الكود مانفعش. ممكن يكون انتهى، فراجعه أو ابعت واحد جديد.',
    resend: 'ابعت كود جديد',
    offline: 'باين إنك مش متصل بالإنترنت. اتأكد من الاتصال وجرّب تاني.',
    linkSentInApp: 'بصّ على إيميلك (والـ Spam). اكتب الكود تحت عشان تفضل في الصفحة دي: اللينك هيفتح في متصفح تاني مفيهوش قايمة خطواتك.',
    skip: 'كمّل من غير حساب',
    signInWhy: 'الحساب بيدّيك أسئلة ذكاء اصطناعي أكتر كل يوم، وبيخليك تحكي تجربتك وتتحسب تقييماتك.',
    hello: 'أهلاً يا {name}',
    providerRetry: 'الدخول ماابتداش. جرّب تاني.',
    back: 'ارجع للرئيسية',
    signInTitle: 'سجّل دخولك أو اعمل حساب مجاني',
    email: 'إيميلك',
    sendLink: 'ابعتلي كود الدخول على الإيميل',
    sending: 'بيتبعت…',
    linkSent: 'بصّ على إيميلك (والـ Spam). اكتب الكود تحت، أو دوس على اللينك.',
    linkFailed: 'ماقدرناش نبعت اللينك. اتأكد من العنوان وجرّب تاني بعد دقيقة.',
    invalidEmail: 'ده مش شكل إيميل.',
    or: 'أو',
    apple: 'كمّل بحساب Apple',
    google: 'كمّل بحساب Google',
    providerFailed: 'الدخول ماابتداش. جرّب تاني أو استخدم لينك الإيميل.',
    signedInAs: 'داخل بحساب {email}',
    signedInNoEmail: 'إنت داخل بحسابك.',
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
    blockedNone: 'ماحجبتش حد.',
    blockedFailed: 'ماقدرناش نحمّل قايمة الحجب. جرّب بعدين.',
    unblock: 'شيل الحجب',
    unblockFailed: 'ماقدرناش نشيل الحجب. جرّب تاني.',
  },
};
