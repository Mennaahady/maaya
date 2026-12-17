import type { Language } from '@/shared/i18n/direction';
import type { VisitOutcome, WaitBand } from '@/features/office-reports/offices';

type Copy = {
  title: string;
  label: string;
  empty: string;
  loading: string;
  failed: string;
  visits: (n: number) => string;
  usually: string;
  extra: string;
  waits: Record<WaitBand, string>;
  outcomes: Record<VisitOutcome, string>;
  tell: string;
  tellSignedOut: string;
  formTitle: string;
  office: string;
  day: string;
  today: string;
  yesterday: string;
  earlier: string;
  earlierDate: string;
  wait: string;
  papers: string;
  yes: string;
  no: string;
  outcome: string;
  note: string;
  noteHint: string;
  send: string;
  sending: string;
  cancel: string;
  thanks: string;
  duplicate: string;
  personal: string;
  failedSend: string;
  needDay: string;
};

/** Arabic has its own forms for one, two, 3 to 10, and 11 or more. */
function arabicVisits(n: number): string {
  const number = new Intl.NumberFormat('ar-EG').format(n);
  if (n === 1) return 'زيارة واحدة في آخر أسبوعين';
  if (n === 2) return 'زيارتين في آخر أسبوعين';
  if (n <= 10) return `${number} زيارات في آخر أسبوعين`;
  return `${number} زيارة في آخر أسبوعين`;
}

export const officeReportsCopy: Record<Language, Copy> = {
  en: {
    title: 'At the passports offices lately',
    label: 'What people said, not official information',
    empty: 'No visits reported yet in the last 14 days.',
    loading: 'Loading what people said.',
    failed: 'Could not load the visits now.',
    visits: n => `${n} ${n === 1 ? 'visit' : 'visits'} in the last 2 weeks`,
    usually: 'usually {band}',
    extra: '{x} of {n} asked for extra papers',
    waits: { 'under-30': 'under 30 minutes', '30-60': '30 to 60 minutes', '1-2h': '1 to 2 hours', 'over-2h': 'over 2 hours' },
    outcomes: { done: 'It got done', partly: 'Partly done', 'sent-away': 'Sent away' },
    tell: 'Tell us about your visit',
    tellSignedOut: 'Sign in to tell us about your visit',
    formTitle: 'Your visit',
    office: 'Office',
    day: 'Day of the visit',
    today: 'Today',
    yesterday: 'Yesterday',
    earlier: 'Earlier this week',
    earlierDate: 'Date of the visit',
    wait: 'How long did you wait?',
    papers: 'Did they ask for extra papers?',
    yes: 'Yes',
    no: 'No',
    outcome: 'How did it end?',
    note: 'A note (optional)',
    noteHint: 'No names or numbers',
    send: 'Send',
    sending: 'Sending',
    cancel: 'Cancel',
    thanks: 'Thanks, it\'s sent.',
    duplicate: 'You already told us about this office in the last 7 days.',
    personal: 'Please remove personal details, such as names, phone numbers or emails, from the note.',
    failedSend: 'Could not send it now. Try again in a moment.',
    needDay: 'Pick the date of the visit.',
  },
  ar: {
    title: 'في مكاتب الجوازات الفترة دي',
    label: 'ده كلام الناس، مش معلومات رسمية',
    empty: 'مفيش زيارات متسجّلة في آخر ١٤ يوم.',
    loading: 'بنحمّل كلام الناس.',
    failed: 'مقدرناش نحمّل الزيارات دلوقتي.',
    visits: arabicVisits,
    usually: 'عادةً {band}',
    extra: '{x} من {n} اتطلب منهم ورق زيادة',
    waits: { 'under-30': 'أقل من ٣٠ دقيقة', '30-60': 'من ٣٠ لـ ٦٠ دقيقة', '1-2h': 'من ساعة لساعتين', 'over-2h': 'أكتر من ساعتين' },
    outcomes: { done: 'خلصت', partly: 'خلصت حتة منها', 'sent-away': 'ماخلصتش، رجّعوني' },
    tell: 'احكيلنا عن زيارتك',
    tellSignedOut: 'سجّل دخولك عشان تحكيلنا عن زيارتك',
    formTitle: 'زيارتك',
    office: 'المكتب',
    day: 'يوم الزيارة',
    today: 'النهارده',
    yesterday: 'امبارح',
    earlier: 'يوم تاني الأسبوع ده',
    earlierDate: 'تاريخ الزيارة',
    wait: 'استنيت قد إيه؟',
    papers: 'طلبوا ورق زيادة؟',
    yes: 'أيوه',
    no: 'لأ',
    outcome: 'الزيارة خلصت إزاي؟',
    note: 'ملاحظة (اختياري)',
    noteHint: 'من غير أسماء أو أرقام',
    send: 'ابعت',
    sending: 'بنبعت',
    cancel: 'إلغاء',
    thanks: 'شكرًا، اتبعتت.',
    duplicate: 'إنت بعت عن المكتب ده في آخر ٧ أيام.',
    personal: 'من فضلك شيل البيانات الشخصية زي الأسماء وأرقام التليفون والإيميلات من الملاحظة.',
    failedSend: 'مقدرناش نبعتها دلوقتي. جرّب كمان شوية.',
    needDay: 'اختار تاريخ الزيارة.',
  },
};
