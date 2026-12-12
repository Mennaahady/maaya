import type { Language } from '@/lib/i18n/direction';

export type PlusCopy = {
  title: string; lead: string; free: string; statusOn: string; statusFree: string;
  active: string; month: string; year: string; save: string;
  how: string; native: string; opening: string;
  needSignIn: string; unavailable: string; busy: string; loadFailed: string;
  doneTitle: string; doneBody: string; doneCheck: string; doneBack: string;
};

export const plusCopy: Record<Language, PlusCopy> = {
  en: {
    title: 'Ma’aya Plus',
    statusOn: 'On',
    statusFree: 'Free plan',
    lead: 'Every step and fee on the website, and as many AI questions as you like.',
    free: 'Emergency help is free everywhere. The steps in the phone apps are free for now.',
    active: 'Plus is on until {date}.',
    month: '1 month',
    year: '12 months',
    save: 'about {percent}% less a month',
    how: 'One payment by card on Kashier’s secure page, in Egyptian pounds. It does not renew by itself, and Ma’aya never sees or keeps your card.',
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
    free: 'المساعدة في الطوارئ مجانية في كل مكان. والخطوات في تطبيقات الموبايل مجانية حاليًا.',
    active: 'Plus شغّال لحد {date}.',
    month: 'شهر',
    year: '١٢ شهر',
    save: 'أرخص حوالي {percent}٪ في الشهر',
    how: 'دفعة واحدة بالكارت في صفحة Kashier الآمنة، بالجنيه المصري. مابتتجدّدش لوحدها، ومعايا مابيشوفش كارتك ولا بيحتفظ بيه.',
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
