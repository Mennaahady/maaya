import type { Language } from '@/shared/i18n/direction';
import type { Category } from '@/features/reminders/expiry';

type ExpiryCopy = {
  title: string; intro: string; add: string; what: string; categories: Record<Category, string>; date: string; time: string; cairo: string;
  leads: string; leadsHint: string; upcoming: string; none: string; past: string; needDate: string; save: string; cancel: string;
  expires: string; passed: string; edit: string; remove: string; removeAsk: string; keep: string;
  onPhone: string; listOnly: string; unsupported: string; denied: string; partial: string; failed: string; notAsked: string; notSaved: string;
};

export const expiryCopy: Record<Language, ExpiryCopy> = {
  en: {
    title: 'Remind me before expiry', intro: 'Type the date from your document. No number or photo is kept, and the date stays on this device.', add: 'Add a date', what: 'What is it for?',
    categories: { passport: 'Passport', residence: 'Residence', visa: 'Visa', 'national-id': 'National ID', licence: 'Licence', other: 'Something else' },
    date: 'Expiry date', time: 'Time of the reminder', cairo: 'Cairo time', leads: 'Days before', leadsHint: 'For your convenience, not legal deadlines. For example: 30, 7, 1', upcoming: 'You would be reminded on', none: 'No reminder date is left: the date has passed or is too close.', past: 'Dates already past are left out.', needDate: 'Type the expiry date and at least one number of days.', save: 'Save', cancel: 'Cancel',
    expires: 'Expires {date}', passed: 'This date has passed. Change it after you renew.', edit: 'Change', remove: 'Delete', removeAsk: 'Delete this date and its reminders?', keep: 'Keep it',
    onPhone: 'Scheduled on this phone', listOnly: 'In this list only', unsupported: 'Phone notifications are not available here. Your dates are listed below; open Ma’aya to see them.', denied: 'Notifications are off for Ma’aya, so your dates are listed here only. Turn them on in your phone’s settings.', partial: 'The phone did not accept every reminder. The ones marked “Scheduled” are set.', failed: 'The reminders could not be set. Your dates are saved here.', notAsked: 'Your phone has not allowed notifications yet.', notSaved: 'This could not be saved on your device.',
  },
  ar: {
    title: 'فكرني قبل ما يخلص', intro: 'اكتب التاريخ اللي في ورقتك. مفيش رقم ولا صورة بتتحفظ، والتاريخ بيفضل على جهازك.', add: 'ضيف تاريخ', what: 'التاريخ ده بتاع إيه؟',
    categories: { passport: 'جواز السفر', residence: 'الإقامة', visa: 'التأشيرة', 'national-id': 'البطاقة', licence: 'رخصة', other: 'حاجة تانية' },
    date: 'تاريخ الانتهاء', time: 'ميعاد التذكير', cairo: 'بتوقيت القاهرة', leads: 'قبلها بكام يوم', leadsHint: 'دي لراحتك، مش مواعيد قانونية. مثلًا: ٣٠، ٧، ١', upcoming: 'هنفكرك يوم', none: 'مفيش ميعاد تذكير فاضل: التاريخ عدى أو قرّب قوي.', past: 'المواعيد اللي عدت مش بتتحسب.', needDate: 'اكتب تاريخ الانتهاء ورقم يوم واحد على الأقل.', save: 'احفظ', cancel: 'إلغاء',
    expires: 'بينتهي {date}', passed: 'التاريخ ده عدى. غيّره بعد ما تجدد.', edit: 'غيّر', remove: 'امسح', removeAsk: 'تمسح التاريخ ده وتذكيراته؟', keep: 'سيبه',
    onPhone: 'متظبط على الموبايل', listOnly: 'في القايمة دي بس', unsupported: 'إشعارات الموبايل مش متاحة هنا. تواريخك تحت، افتح معايا عشان تشوفها.', denied: 'الإشعارات مقفولة لمعايا، فتواريخك هنا بس. افتحها من إعدادات الموبايل.', partial: 'الموبايل ما قبلش كل التذكيرات. اللي مكتوب عليها «متظبط» هي اللي شغالة.', failed: 'التذكيرات ما اتظبطتش. تواريخك محفوظة هنا.', notAsked: 'الموبايل لسه ما سمحش بالإشعارات.', notSaved: 'ما قدرناش نحفظ ده على جهازك.',
  },
};
