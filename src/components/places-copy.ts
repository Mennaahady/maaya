import type { Language } from '@/lib/i18n/direction';
import type { PlaceGroup, PlaceKind } from '@/lib/places/types';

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
  groups: Record<PlaceGroup, string>;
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
  showMore: string;
  showing: string;
  fromDirectory: string;
  call: string;
  outsideDirectory: string;
  fromYou: string;
  unnamed: string;
  addTitle: string;
  addHint: string;
  addKind: string;
  addName: string;
  addButton: string;
  added: string;
  common: string;
  allIn: string;
  searchAgain: string;
  directoryOnly: string;
  tellUs: string;
  listingNote: string;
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
  fromSharedPending: string;
  fromSharedConfirmed: string;
  confirm: string;
  confirmThanks: string;
  confirmFailed: string;
  rate: string;
  starLabel: string;
  rateThanks: string;
  rateFailed: string;
  signInToDo: string;
  signInButton: string;
  addedShared: string;
  addFailed: string;
  addSignInHint: string;
};

export const placesCopy: Record<Language, PlacesCopy> = {
  en: {
    title: 'Find a place nearby',
    lead: 'Schools, clinics, pharmacies, mechanics, banks, shops and more around you.',
    back: 'Back to home',
    locate: 'Use my location',
    locating: 'Finding where you are…',
    locateDenied: 'Location is blocked. Move the map to your area instead.',
    locateUnavailable: 'This device cannot share a location. Move the map to your area instead.',
    kindsLabel: 'What are you looking for?',
    kinds: {
      fawry: 'Fawry', bank: 'Banks and ATMs', office: 'Government offices', post: 'Post offices', police: 'Police stations',
      supermarket: 'Supermarkets and groceries', kiosk: 'Kiosks and corner shops', bakery: 'Bakeries', pharmacy: 'Pharmacies', copy: 'Copy and photo', hardware: 'Hardware shops',
      school: 'Schools', nursery: 'Nurseries', university: 'Universities and colleges',
      hospital: 'Hospitals', clinic: 'Clinics and doctors',
      plumber: 'Plumbers and plumbing shops', electrician: 'Electricians and electrical work', carpenter: 'Carpenters', hvac: 'AC and appliance repair',
      mechanic: 'Car mechanics', fuel: 'Petrol stations',
    },
    groups: { money: 'Money and offices', shops: 'Shops and daily needs', learning: 'Education', health: 'Health', repair: 'Home repair', cars: 'Cars' },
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
    showMore: 'Show {n} more',
    showing: 'Showing the closest {shown} of {total}.',
    fromDirectory: 'From Overture Maps open data. Not checked by us, so call before you go.',
    call: 'Call',
    outsideDirectory: 'The place directory covers Greater Cairo. Here you only see OpenStreetMap places, which are fewer.',
    fromYou: 'Added by you. Stays in this page only.',
    unnamed: 'Unnamed',
    addTitle: 'Add a place you know',
    addHint: 'It is placed at the middle of the map, so move the map first.',
    addKind: 'What is it?',
    addName: 'Name (optional)',
    addButton: 'Add at the middle of the map',
    added: 'Added in this page. When accounts exist, other people will be able to confirm it.',
    common: 'Everyday essentials',
    allIn: 'Everything in {group}',
    searchAgain: 'Press “Find places here” to look for this.',
    tellUs: 'Wrong or private details? Tell us',
    listingNote: 'The listing’s name, kind, phone number and position are sent with your report, so a person can check it.',
    directoryOnly: 'These are from the built-in directory around the middle of the map, in central Cairo. Move the map or use your location, then press “Find places here” to search there.',
    attribution: 'Map data © OpenStreetMap contributors. Place directory: Overture Maps Foundation (CDLA-Permissive-2.0).',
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
    fromSharedPending: 'Added by a person. Unconfirmed: {n} of 3 other people have confirmed it.',
    fromSharedConfirmed: 'Added by a person and confirmed by {n} people.',
    confirm: 'This place is real',
    confirmThanks: 'Thanks. Your confirmation was counted.',
    confirmFailed: 'Could not confirm it. You cannot confirm a place you added yourself.',
    rate: 'Rate this place',
    starLabel: '{n} out of 5',
    rateThanks: 'Thanks. Ratings show once at least 5 different people have rated a place.',
    rateFailed: 'Your rating did not save. Try again.',
    signInToDo: 'Sign in to rate, confirm or report places.',
    signInButton: 'Go to sign in',
    addedShared: 'Added. People will see it as unconfirmed until 3 other people confirm it or a moderator approves it.',
    addFailed: 'The place did not save. You can add up to 20 a day. Try again later.',
    addSignInHint: 'You are not signed in, so a place you add stays on this page. Sign in to share it with others.',
  },
  ar: {
    title: 'دوّر على مكان قريب',
    lead: 'مدارس، عيادات، صيدليات، ميكانيكية، بنوك، محلات وأكتر حواليك.',
    back: 'ارجع للرئيسية',
    locate: 'استخدم موقعي',
    locating: 'بدوّر على مكانك…',
    locateDenied: 'الموقع مقفول. حرّك الخريطة لمنطقتك بدل كده.',
    locateUnavailable: 'الجهاز ده مش بيشارك الموقع. حرّك الخريطة لمنطقتك بدل كده.',
    kindsLabel: 'بتدوّر على إيه؟',
    kinds: {
      fawry: 'فوري', bank: 'بنوك وماكينات', office: 'مكاتب حكومية', post: 'مكاتب بريد', police: 'أقسام شرطة',
      supermarket: 'سوبر ماركت وبقالة', kiosk: 'أكشاك وبقالات', bakery: 'مخابز', pharmacy: 'صيدليات', copy: 'تصوير وطباعة', hardware: 'محلات أدوات',
      school: 'مدارس', nursery: 'حضانات', university: 'جامعات وكليات',
      hospital: 'مستشفيات', clinic: 'عيادات ودكاترة',
      plumber: 'سباكين وأدوات صحية', electrician: 'كهربائيين وأعمال كهرباء', carpenter: 'نجارين', hvac: 'تكييف وصيانة أجهزة',
      mechanic: 'ميكانيكيين', fuel: 'محطات بنزين',
    },
    groups: { money: 'فلوس ومكاتب', shops: 'محلات واحتياجات يومية', learning: 'تعليم', health: 'صحة', repair: 'صيانة البيت', cars: 'عربيات' },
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
    showMore: 'اعرض {n} كمان',
    showing: 'بتشوف أقرب {shown} من {total}.',
    fromDirectory: 'من بيانات Overture Maps المفتوحة. إحنا مراجعناهاش، فاتصل قبل ما تروح.',
    call: 'اتصل',
    outsideDirectory: 'دليل الأماكن بيغطي القاهرة الكبرى. هنا بتشوف أماكن OpenStreetMap بس، وهي أقل.',
    fromYou: 'ضفته إنت. بيفضل في الصفحة دي بس.',
    unnamed: 'من غير اسم',
    addTitle: 'ضيف مكان تعرفه',
    addHint: 'بيتحط في نص الخريطة، فحرّك الخريطة الأول.',
    addKind: 'إيه هو؟',
    addName: 'الاسم (اختياري)',
    addButton: 'ضيف في نص الخريطة',
    added: 'اتضاف في الصفحة دي. لما الحسابات تبقى موجودة، ناس تانية هتقدر تأكده.',
    common: 'الأساسيات اليومية',
    allIn: 'كل اللي في {group}',
    searchAgain: 'دوس «دوّر هنا» عشان تدوّر على ده.',
    tellUs: 'بيانات غلط أو خاصة؟ قولّنا',
    listingNote: 'اسم المكان ونوعه ورقمه ومكانه بيتبعتوا مع البلاغ عشان شخص يراجعه.',
    directoryOnly: 'دول من الدليل اللي جوه التطبيق حوالين نص الخريطة، في وسط القاهرة. حرّك الخريطة أو استخدم مكانك وبعدين دوس «دوّر هنا» عشان تدوّر هناك.',
    attribution: 'بيانات الخريطة © مساهمو OpenStreetMap. دليل الأماكن: Overture Maps Foundation (CDLA-Permissive-2.0).',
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
    fromSharedPending: 'ضافه شخص. لسه مش مأكّد: {n} من ٣ ناس تانيين أكّدوه.',
    fromSharedConfirmed: 'ضافه شخص وأكّده {n} ناس.',
    confirm: 'المكان ده حقيقي',
    confirmThanks: 'شكرًا. تأكيدك اتحسب.',
    confirmFailed: 'ماقدرناش نأكّده. مينفعش تأكّد مكان إنت ضفته.',
    rate: 'قيّم المكان',
    starLabel: '{n} من ٥',
    rateThanks: 'شكرًا. التقييمات بتظهر لما ٥ ناس مختلفين على الأقل يقيّموا المكان.',
    rateFailed: 'تقييمك ماتحفظش. جرّب تاني.',
    signInToDo: 'سجّل الدخول عشان تقيّم أو تأكّد أو تبلّغ عن أماكن.',
    signInButton: 'روح لتسجيل الدخول',
    addedShared: 'اتضاف. الناس هتشوفه غير مأكّد لحد ما ٣ ناس تانيين يأكّدوه أو مشرف يوافق عليه.',
    addFailed: 'المكان ماتحفظش. تقدر تضيف لحد ٢٠ في اليوم. جرّب بعدين.',
    addSignInHint: 'إنت مش مسجّل دخول، فالمكان اللي بتضيفه بيفضل في الصفحة دي. سجّل الدخول عشان تشاركه مع غيرك.',
  },
};
