import type { Language } from '@/lib/i18n/direction';
import type { PlaceKind } from '@/lib/places/types';

export type PlacesCopy = {
  title: string;
  lead: string;
  back: string;
  locate: string;
  locating: string;
  locateDenied: string;
  locateUnavailable: string;
  kindsLabel: string;
  kinds: Record<PlaceKind, string>;
  search: string;
  searching: string;
  searchHint: string;
  privacy: string;
  searchFailed: string;
  noneFound: string;
  found: string;
  beforeSearch: string;
  mapLabel: string;
  listTitle: string;
  directions: string;
  fromOsm: string;
  fromYou: string;
  unnamed: string;
  addTitle: string;
  addHint: string;
  addKind: string;
  addName: string;
  addButton: string;
  added: string;
  noKinds: string;
  attribution: string;
  caution: string;
  sortLabel: string;
  sortClosest: string;
  sortRated: string;
  noPeopleRatings: string;
  peopleRating: string;
  googleShow: string;
  googleLoading: string;
  googleResult: string;
  googleNone: string;
  googleUnavailable: string;
  googleNote: string;
};

export const placesCopy: Record<Language, PlacesCopy> = {
  en: {
    title: 'Find a place nearby',
    lead: 'Fawry points, copy shops, banks, offices and supermarkets around you.',
    back: 'Back to home',
    locate: 'Use my location',
    locating: 'Finding where you are…',
    locateDenied: 'Location is blocked. Move the map to your area instead.',
    locateUnavailable: 'This device cannot share a location. Move the map to your area instead.',
    kindsLabel: 'What are you looking for?',
    kinds: { fawry: 'Fawry', copy: 'Copy and photo', bank: 'Banks and ATMs', office: 'Offices', supermarket: 'Supermarkets' },
    search: 'Find places here',
    searching: 'Looking…',
    searchHint: 'Searches the area around the middle of the map.',
    privacy: 'Pressing the button sends the area of the map, not your exact location, to public OpenStreetMap data servers. Nothing is saved.',
    searchFailed: 'The place data did not load. Try again in a minute.',
    noneFound: 'Nothing found around here. Zoom in or out, or add a place you know.',
    found: 'places found',
    beforeSearch: 'Move the map to your area, then press "Find places here".',
    mapLabel: 'Map of places',
    listTitle: 'Closest first',
    directions: 'Directions',
    fromOsm: 'From OpenStreetMap. Not checked by us.',
    fromYou: 'Added by you. Stays in this page only.',
    unnamed: 'Unnamed',
    addTitle: 'Add a place you know',
    addHint: 'It is placed at the middle of the map, so move the map first.',
    addKind: 'What is it?',
    addName: 'Name (optional)',
    addButton: 'Add at the middle of the map',
    added: 'Added in this page. When accounts exist, other people will be able to confirm it.',
    noKinds: 'Choose at least one kind of place.',
    attribution: 'Map data © OpenStreetMap contributors.',
    caution: 'Places and hours change. Check before you travel.',
    sortLabel: 'Order by',
    sortClosest: 'Closest',
    sortRated: 'Best rated by people',
    noPeopleRatings: 'No ratings from people yet. They appear here once at least 5 different people have rated a place.',
    peopleRating: 'People rate it {mean} out of 5, from {count} people',
    googleShow: 'Show Google rating',
    googleLoading: 'Looking up…',
    googleResult: 'Google rating: {rating} out of 5, from {count} ratings',
    googleNone: 'No matching Google rating found.',
    googleUnavailable: 'Google ratings are not switched on here.',
    googleNote: 'From Google, not checked by us. Matched by name and position, so it could be a different place.',
  },
  ar: {
    title: 'دوّر على مكان قريب',
    lead: 'نقط فوري، محلات تصوير، بنوك، مكاتب وسوبر ماركت حواليك.',
    back: 'ارجع للرئيسية',
    locate: 'استخدم موقعي',
    locating: 'بدوّر على مكانك…',
    locateDenied: 'الموقع مقفول. حرّك الخريطة لمنطقتك بدل كده.',
    locateUnavailable: 'الجهاز ده مش بيشارك الموقع. حرّك الخريطة لمنطقتك بدل كده.',
    kindsLabel: 'بتدوّر على إيه؟',
    kinds: { fawry: 'فوري', copy: 'تصوير وطباعة', bank: 'بنوك وماكينات', office: 'مكاتب', supermarket: 'سوبر ماركت' },
    search: 'دوّر هنا',
    searching: 'بدوّر…',
    searchHint: 'بتدوّر حوالين نص الخريطة.',
    privacy: 'لما تدوس الزرار، منطقة الخريطة (مش موقعك بالظبط) بتتبعت لسيرفرات بيانات OpenStreetMap العامة. مفيش حاجة بتتحفظ.',
    searchFailed: 'بيانات الأماكن ماتحمّلتش. جرّب تاني بعد دقيقة.',
    noneFound: 'مالقيناش حاجة هنا. قرّب أو بعّد الخريطة، أو ضيف مكان تعرفه.',
    found: 'مكان اتلاقى',
    beforeSearch: 'حرّك الخريطة لمنطقتك وبعدين دوس «دوّر هنا».',
    mapLabel: 'خريطة الأماكن',
    listTitle: 'الأقرب الأول',
    directions: 'الاتجاهات',
    fromOsm: 'من OpenStreetMap. إحنا مراجعناهوش.',
    fromYou: 'ضفته إنت. بيفضل في الصفحة دي بس.',
    unnamed: 'من غير اسم',
    addTitle: 'ضيف مكان تعرفه',
    addHint: 'بيتحط في نص الخريطة، فحرّك الخريطة الأول.',
    addKind: 'إيه هو؟',
    addName: 'الاسم (اختياري)',
    addButton: 'ضيف في نص الخريطة',
    added: 'اتضاف في الصفحة دي. لما الحسابات تبقى موجودة، ناس تانية هتقدر تأكده.',
    noKinds: 'اختار نوع مكان واحد على الأقل.',
    attribution: 'بيانات الخريطة © مساهمو OpenStreetMap.',
    caution: 'الأماكن والمواعيد بتتغيّر. اتأكد قبل ما تتحرك.',
    sortLabel: 'رتّب حسب',
    sortClosest: 'الأقرب',
    sortRated: 'الأعلى تقييم من الناس',
    noPeopleRatings: 'مفيش تقييمات من الناس لسه. بتظهر هنا لما ٥ ناس مختلفين على الأقل يقيّموا المكان.',
    peopleRating: 'الناس بيقيّموه {mean} من ٥، من {count} شخص',
    googleShow: 'اعرض تقييم جوجل',
    googleLoading: 'بدوّر…',
    googleResult: 'تقييم جوجل: {rating} من ٥، من {count} تقييم',
    googleNone: 'مالقيناش تقييم جوجل مطابق.',
    googleUnavailable: 'تقييمات جوجل مش شغالة هنا.',
    googleNote: 'من جوجل، إحنا مراجعناهوش. اتطابق بالاسم والمكان، فممكن يكون مكان تاني.',
  },
};
