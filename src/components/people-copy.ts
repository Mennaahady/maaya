import type { Language } from '@/lib/i18n/direction';
import type { ConsensusStatus } from '@/lib/consensus/consensus';

export type PeopleCopy = {
  loading: string;
  failed: string;
  stepsTitle: string;
  status: Record<ConsensusStatus, string>;
  counts: string;
  needed: string;
  costRange: string;
  costNone: string;
  storiesTitle: string;
  noStories: string;
  anonymous: string;
  outcomes: Record<'done' | 'partly' | 'open' | 'gave-up', string>;
  cost: string;
  note: string;
  report: string;
  reportTitle: string;
  reportReason: string;
  reasons: Record<'inaccurate' | 'private-info' | 'abuse' | 'spam' | 'other', string>;
  reportDetail: string;
  reportSend: string;
  reportSending: string;
  reportThanks: string;
  reportFailed: string;
  reportNeedSignIn: string;
  reportSignIn: string;
  cancel: string;
  block: string;
  blockAnonymous: string;
  blockSigned: string;
  blockConfirm: string;
  blocking: string;
  blockFailed: string;
  blockNeedSignIn: string;
  blockDone: string;
};

export const peopleCopy: Record<Language, PeopleCopy> = {
  en: {
    loading: 'Loading what people said…',
    failed: 'Could not load what people said. Try again later.',
    stepsTitle: 'Step by step, from people who did it',
    status: {
      agreed: 'Most people say this went as listed',
      contradicted: 'Most people say this went differently',
      split: 'People are split on this',
      insufficient: 'Not enough people yet',
    },
    counts: '{same} said as listed, {different} said different (of {total} people, last 6 months)',
    needed: 'It needs at least {min} different people before we say anything.',
    costRange: 'People paid {low} to {high} for this step, typically {median} (from {n} people)',
    costNone: 'No cost range yet.',
    storiesTitle: 'Stories from people',
    noStories: 'No stories yet. Stories appear here after a person has checked them.',
    anonymous: 'Anonymous',
    outcomes: { done: 'It got done', partly: 'Partly done', open: 'Still open', 'gave-up': 'They gave up' },
    cost: 'Paid',
    note: 'These are people’s accounts, not official rules. They may be out of date or not apply to you.',
    report: 'Report',
    reportTitle: 'Report this',
    reportReason: 'What is wrong?',
    reasons: { inaccurate: 'It is wrong or out of date', 'private-info': 'It shows private information', abuse: 'It is abusive or unfair to someone', spam: 'It is spam or an advert', other: 'Something else' },
    reportDetail: 'Anything we should know (optional)',
    reportSend: 'Send report',
    reportSending: 'Sending…',
    reportThanks: 'Thank you. A person will look at it.',
    reportFailed: 'The report did not send. Try again.',
    reportNeedSignIn: 'Sign in to report something.',
    reportSignIn: 'Go to sign in',
    cancel: 'Cancel',
    block: 'Block this person',
    blockAnonymous: 'You will no longer see this person’s anonymous stories or the places they added. They are not told. You can undo this in your account.',
    blockSigned: 'You will no longer see the stories this person signed with their first name. They are not told. You can undo this in your account.',
    blockConfirm: 'Block',
    blocking: 'Blocking…',
    blockFailed: 'Could not block. Try again.',
    blockNeedSignIn: 'Sign in to block someone.',
    blockDone: 'Blocked. You can undo this in your account.',
  },
  ar: {
    loading: 'بنحمّل اللي الناس قالته…',
    failed: 'ماقدرناش نحمّل اللي الناس قالته. جرّب بعدين.',
    stepsTitle: 'خطوة بخطوة، من ناس عملوها',
    status: {
      agreed: 'أغلب الناس بتقول إن ده حصل زي المكتوب',
      contradicted: 'أغلب الناس بتقول إن ده حصل بشكل تاني',
      split: 'الناس مختلفة في ده',
      insufficient: 'مفيش ناس كفاية لسه',
    },
    counts: '{same} قالوا زي المكتوب، و{different} قالوا مختلف (من {total} شخص، آخر ٦ شهور)',
    needed: 'محتاجين {min} ناس مختلفين على الأقل قبل ما نقول حاجة.',
    costRange: 'الناس دفعت من {low} لـ{high} في الخطوة دي، وغالبًا {median} (من {n} شخص)',
    costNone: 'مفيش نطاق تكلفة لسه.',
    storiesTitle: 'حكايات من الناس',
    noStories: 'مفيش حكايات لسه. الحكايات بتظهر هنا بعد ما شخص يراجعها.',
    anonymous: 'مجهول',
    outcomes: { done: 'خلصت', partly: 'خلصت جزئيًا', open: 'لسه مفتوحة', 'gave-up': 'استسلم' },
    cost: 'دفع',
    note: 'دي حكايات ناس مش قواعد رسمية. ممكن تكون قديمة أو ماتنطبقش عليك.',
    report: 'بلّغ',
    reportTitle: 'بلّغ عن ده',
    reportReason: 'إيه الغلط؟',
    reasons: { inaccurate: 'غلط أو قديم', 'private-info': 'فيه معلومات خاصة', abuse: 'فيه إساءة أو ظلم لحد', spam: 'سبام أو إعلان', other: 'حاجة تانية' },
    reportDetail: 'أي حاجة نعرفها (اختياري)',
    reportSend: 'ابعت البلاغ',
    reportSending: 'بيتبعت…',
    reportThanks: 'شكرًا. شخص هيبصّ عليه.',
    reportFailed: 'البلاغ ماتبعتش. جرّب تاني.',
    reportNeedSignIn: 'سجّل الدخول عشان تبلّغ.',
    reportSignIn: 'روح لتسجيل الدخول',
    cancel: 'إلغاء',
    block: 'احجب الشخص ده',
    blockAnonymous: 'مش هتشوف تاني حكايات الشخص ده المجهولة ولا الأماكن اللي ضافها. مش هيتقال له. تقدر ترجع في كلامك من حسابك.',
    blockSigned: 'مش هتشوف تاني الحكايات اللي الشخص ده كاتب عليها اسمه الأول. مش هيتقال له. تقدر ترجع في كلامك من حسابك.',
    blockConfirm: 'احجب',
    blocking: 'بيتحجب…',
    blockFailed: 'ماقدرناش نحجبه. جرّب تاني.',
    blockNeedSignIn: 'سجّل الدخول عشان تحجب حد.',
    blockDone: 'اتحجب. تقدر ترجع في كلامك من حسابك.',
  },
};
