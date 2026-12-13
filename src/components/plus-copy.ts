import type { Language } from '@/lib/i18n/direction';

export type PlusCopy = {
  title: string; lead: string; statusOn: string; statusFree: string;
  active: string; more: string; haveCode: string; codeLabel: string; useCode: string; codeUsedUp: string; codeAlready: string; codeInvalid: string; codeFailed: string; month: string; year: string;
  native: string; opening: string;
  needSignIn: string; unavailable: string; busy: string; loadFailed: string;
  doneTitle: string; doneBody: string; doneCheck: string; doneBack: string;
};

export const plusCopy: Record<Language, PlusCopy> = {
  en: {
    title: 'Ma’aya Plus',
    statusOn: 'On',
    statusFree: 'Free plan',
    lead: 'Every step and fee on the website, and as many AI questions as you like.',
    active: 'Plus is on until {date}. Nothing to pay.',
    more: 'Add more time',
    haveCode: 'I have a code',
    codeLabel: 'Your code',
    useCode: 'Use code',
    codeUsedUp: 'All the places for this code are taken.',
    codeAlready: 'You have already used this code.',
    codeInvalid: 'That code did not work. Check the letters.',
    codeFailed: 'Could not check the code. Try again.',
    month: '1 month',
    year: '12 months',
    native: 'Plus is bought on the website, maayaapp.com. Buy it there with the same account and it works here too.',
    opening: 'Opening the payment page…',
    needSignIn: 'Sign in again, then try once more.',
    unavailable: 'Plus cannot be bought right now. Try again later.',
    busy: 'Too many tries. Wait a minute and try again.',
    loadFailed: 'Could not check your Plus. Reload to try again.',
    doneTitle: 'Thank you',
    doneBody: 'Your payment is being confirmed. Plus starts as soon as Kashier tells us, usually within a minute.',
    doneCheck: 'Open Ma’aya and look at your account to see it. If nothing changes after ten minutes, write to support with the time you paid.',
    doneBack: 'Back to Ma’aya',
  },
  ar: {
    title: 'معايا Plus',
    statusOn: 'شغّال',
    statusFree: 'الباقة المجانية',
    lead: 'كل الخطوات والرسوم على الموقع، وأسئلة ذكاء اصطناعي من غير حد.',
    active: 'Plus شغّال لحد {date}. مفيش حاجة تدفعها.',
    more: 'زوّد مدة',
    haveCode: 'معايا كود',
    codeLabel: 'الكود',
    useCode: 'استخدم الكود',
    codeUsedUp: 'كل الأماكن في الكود ده خلصت.',
    codeAlready: 'إنت استخدمت الكود ده قبل كده.',
    codeInvalid: 'الكود ده مانفعش. راجع الحروف.',
    codeFailed: 'معرفناش نتأكد من الكود. جرّب تاني.',
    month: 'شهر',
    year: '١٢ شهر',
    native: 'Plus بيتشترى من الموقع maayaapp.com. اشتريه من هناك بنفس الحساب وهيشتغل هنا كمان.',
    opening: 'بفتح صفحة الدفع…',
    needSignIn: 'سجّل دخول تاني وجرّب مرة كمان.',
    unavailable: 'مش ممكن تشتري Plus دلوقتي. جرّب بعدين.',
    busy: 'محاولات كتير. استنى دقيقة وجرّب تاني.',
    loadFailed: 'مقدرناش نشوف Plus بتاعك. حمّل الصفحة تاني.',
    doneTitle: 'شكرًا',
    doneBody: 'الدفع بيتأكّد. Plus بيبدأ أول ما Kashier تبلّغنا، عادةً في أقل من دقيقة.',
    doneCheck: 'افتح معايا وبص على حسابك. لو ماتغيّرش حاجة بعد ١٠ دقايق، اكتب للدعم بوقت الدفع.',
    doneBack: 'ارجع لمعايا',
  },
};
