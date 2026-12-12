/** Words for the website's Plus lock. `{n}` is how many steps are locked, `{month}` the price of a month. */
export const lockCopy = {
  en: {
    locked: 'The other {n} steps and the fees come with Plus: {month} a month.',
    lockedAnswer: 'The other steps and the fees come with Plus: {month} a month.',
    // For a service we have no fee for: Plus must not be sold on fees that are not there.
    lockedNoFees: 'The other {n} steps come with Plus: {month} a month.',
    lockedAnswerNoFees: 'The other steps come with Plus: {month} a month.',
    asWritten: 'This is the checked information as written.',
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
    lockedNoFees: 'باقي الخطوات ({n}) مع Plus: {month} في الشهر.',
    lockedAnswerNoFees: 'باقي الخطوات مع Plus: {month} في الشهر.',
    asWritten: 'دي المعلومات المتراجعة زي ما هي.',
    get: 'اشترك في Plus',
    signIn: 'سجّل دخولك عشان تشترك',
    failed: 'معرفناش نحمّل خطواتك. جرّب تاني.',
    retry: 'جرّب تاني',
    loading: 'بنحمّل خطواتك…',
    unchecked: 'معرفناش نتأكد من اشتراكك. جرّب تاني.',
    notice: 'من ٢٠ ديسمبر، الخطوات كاملة على الموقع محتاجة Plus. المساعدة في الطوارئ هتفضل مجانية.',
  },
} as const;
