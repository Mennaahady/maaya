/** Words for the website's Plus lock. `{n}` is how many steps are locked, `{month}` the price of a month. */
export const lockCopy = {
  en: {
    locked: 'The other {n} steps and the fees come with Plus: {month} a month.',
    lockedAnswer: 'The other steps and the fees come with Plus: {month} a month.',
    get: 'Get Plus',
    signIn: 'Sign in to get Plus',
    failed: 'Could not load your steps. Try again.',
    retry: 'Try again',
    loading: 'Loading your steps…',
    unchecked: 'Could not check your Plus. Try again.',
    // The date is LOCK_FROM in words.
    notice: 'From 20 December, the full steps on this website need Plus. Emergency help stays free.',
  },
  ar: {
    locked: 'باقي الخطوات ({n}) والرسوم مع Plus: {month} في الشهر.',
    lockedAnswer: 'باقي الخطوات والرسوم مع Plus: {month} في الشهر.',
    get: 'اشترك في Plus',
    signIn: 'سجّل دخولك عشان تشترك',
    failed: 'معرفناش نحمّل خطواتك. جرّب تاني.',
    retry: 'جرّب تاني',
    loading: 'بنحمّل خطواتك…',
    unchecked: 'معرفناش نتأكد من اشتراكك. جرّب تاني.',
    notice: 'من ٢٠ ديسمبر، الخطوات كاملة على الموقع محتاجة Plus. المساعدة في الطوارئ هتفضل مجانية.',
  },
} as const;
