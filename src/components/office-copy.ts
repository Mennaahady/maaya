import type { Language } from '@/shared/i18n/direction';

type Copy = {
  listTitle: string;
  listNote: string;
  search: string;
  noMatch: string;
  subtitle: string;
  served: string;
  services: string;
  listed: string;
  notStated: string;
  expired: string;
  official: string;
  hours: string;
  hoursUnknown: string;
  place: string;
  placeUnknown: string;
  mapSearch: string;
  prepare: string;
  prepareFor: string;
  confirmAtOffice: string;
  fullGuide: string;
  seeOffices: string;
  entry: string;
  visitsHere: string;
  noVisits: string;
  shareVisit: string;
  back: string;
};

export const officeCopy: Record<Language, Copy> = {
  en: {
    listTitle: 'Passport offices in Cairo',
    listNote: 'Not every office does every service. Open one to see what is stated about it. No location needed.',
    search: 'Type your district or an office name',
    noMatch: 'No office matches that.',
    subtitle: 'Passports office',
    served: 'Where it is and who it serves',
    services: 'What it does',
    listed: 'Listed by the authority',
    notStated: 'No source says. Ask before you go.',
    expired: 'Due for review, so it is not shown. Ask {authority} before you go.',
    official: 'Official source: {authority}. Checked {date}.',
    hours: 'Opening hours',
    hoursUnknown: 'Hours not confirmed.',
    place: 'Exact location',
    placeUnknown: 'We have not confirmed the exact spot.',
    mapSearch: 'Search for it in maps',
    prepare: 'What to prepare',
    prepareFor: 'For which service?',
    confirmAtOffice: 'These are the general steps. A branch may ask for more.',
    fullGuide: 'Open the full guide',
    seeOffices: 'See each passport office',
    entry: 'Passport offices',
    visitsHere: 'Visits people reported here',
    noVisits: 'No recent visits reported here',
    shareVisit: 'Share a visit',
    back: 'Back',
  },
  ar: {
    listTitle: 'مكاتب الجوازات في القاهرة',
    listNote: 'مش كل مكتب بيعمل كل خدمة. افتح المكتب وشوف المكتوب عنه. من غير ما تحدد مكانك.',
    search: 'اكتب منطقتك أو اسم المكتب',
    noMatch: 'مفيش مكتب بالاسم ده.',
    subtitle: 'مكتب جوازات',
    served: 'مكانه وبيخدم مين',
    services: 'بيعمل إيه',
    listed: 'مذكور في المصدر الرسمي',
    notStated: 'مفيش مصدر بيقول. اسأل قبل ما تروح.',
    expired: 'محتاج مراجعة، فمش ظاهر. اسأل {authority} قبل ما تروح.',
    official: 'مصدر رسمي: {authority}. اتراجع يوم {date}.',
    hours: 'المواعيد',
    hoursUnknown: 'المواعيد مش متأكدين منها.',
    place: 'المكان بالظبط',
    placeUnknown: 'لسه ما أكدناش المكان بالظبط.',
    mapSearch: 'دوّر عليه في الخرايط',
    prepare: 'تجهّز إيه',
    prepareFor: 'لأنهي خدمة؟',
    confirmAtOffice: 'دي الخطوات العامة. ممكن الفرع يطلب حاجة زيادة.',
    fullGuide: 'افتح الدليل كامل',
    seeOffices: 'شوف كل مكاتب الجوازات',
    entry: 'مكاتب الجوازات',
    visitsHere: 'زيارات الناس حكت عنها هنا',
    noVisits: 'لسه مفيش تجارب زيارة حديثة هنا',
    shareVisit: 'احكي عن زيارة',
    back: 'ارجع',
  },
};
