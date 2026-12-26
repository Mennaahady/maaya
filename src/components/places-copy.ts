import type { Language } from '@/shared/i18n/direction';
import type { PlaceGroup, PlaceKind } from '@/features/places/types';
import type { Verdict } from '@/features/reviews/ratings';

export type PlacesCopy = {
  title: string;
  back: string;
  backExplore: string;
  backAsk: string;
  tilesFailed: string;
  locate: string;
  locating: string;
  locateDenied: string;
  locateUnavailable: string;
  kindsLabel: string;
  kinds: Record<PlaceKind, string>;
  groups: Record<PlaceGroup, string>;
  search: string;
  searching: string;
  privacy: string;
  searchFailed: string;
  noneFound: string;
  /** Nothing found for a kind people cannot add themselves, so no "add a place" ask. */
  noneFoundHome: string;
  /** No nanny or housekeeper agency is listed. The list holds agencies only, never individual people. */
  noneDomestic: string;
  found: string;
  beforeSearch: string;
  mapLabel: string;
  listTitle: string;
  directions: string;
  fromOsm: string;
  showMore: string;
  showing: string;
  showingMixed: string;
  fromDirectory: string;
  call: string;
  /** Shown under a nanny or housekeeper agency: a listing is open data, not an endorsement. */
  domesticNote: string;
  outsideDirectory: string;
  fromYou: string;
  unnamed: string;
  addTitle: string;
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
  overall: Record<Verdict, string>;
  /** Names for 1 to 5 stars, in that order. */
  starNames: [string, string, string, string, string];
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
    back: 'Back to home',
    backExplore: 'Back to Explore',
    backAsk: 'Back to Ask',
    tilesFailed: 'The map picture is not loading. The list below still works, and each place has directions.',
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
      plumber: 'Plumbers and plumbing shops', electrician: 'Electricians and electrical work', carpenter: 'Carpenters', hvac: 'AC and appliance repair', painter: 'Painters and paint shops', locksmith: 'Locksmiths',
      cleaning: 'Home cleaning companies', domestic: 'Nanny and housekeeper agencies', pest: 'Pest control', mover: 'Movers', laundry: 'Laundry and dry cleaning',
      mechanic: 'Car mechanics', fuel: 'Petrol stations',
    },
    groups: { money: 'Money and offices', shops: 'Shops and daily needs', learning: 'Education', health: 'Health', repair: 'Home repair', home: 'Home help', cars: 'Cars' },
    search: 'Find places here',
    searching: 'Looking…',
    privacy: 'Only the map area is sent to OpenStreetMap, not your exact location.',
    searchFailed: 'The place data did not load. Try again in a minute.',
    noneFound: 'Nothing found around here. Zoom in or out, or add a place you know.',
    noneFoundHome: 'Nothing found around here. Zoom in or out.',
    noneDomestic: 'No nanny or housekeeper agencies found around here. Zoom in or out. This list holds agencies only, never individual people.',
    found: 'places found',
    beforeSearch: 'Move the map to your area, then press "Find places here".',
    mapLabel: 'Map of places',
    listTitle: 'Closest first',
    directions: 'Directions',
    fromOsm: 'From OpenStreetMap. Not checked by us.',
    showMore: 'Show {n} more',
    showing: 'Showing the closest {shown} of {total}.',
    showingMixed: 'Showing {shown} of {total}, with the closest of each kind.',
    fromDirectory: 'From Overture Maps open data. Not checked by us, so call before you go.',
    call: 'Call',
    domesticNote: 'A listing is not a recommendation. Ask to see ID and a written agreement before anyone works in your home.',
    outsideDirectory: 'The place directory covers Greater Cairo, Alexandria, Hurghada and Sharm el-Sheikh. Here you only see OpenStreetMap places, which are fewer.',
    fromYou: 'Added by you. Stays in this page only.',
    unnamed: 'Unnamed',
    addTitle: 'Add a place you know',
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
    caution: 'Check before you go.',
    sortLabel: 'Order by',
    sortClosest: 'Closest',
    sortRated: 'Best rated by people',
    noPeopleRatings: 'No ratings from people yet. They appear here once at least 5 different people have rated a place.',
    peopleRating: 'People rate it {mean} out of 5, from {count} people',
    overall: { good: 'Overall: mostly good', okay: 'Overall: mostly okay', poor: 'Overall: mostly poor', mixed: 'Overall: mixed' },
    starNames: ['1 star', '2 stars', '3 stars', '4 stars', '5 stars'],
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
    addSignInHint: 'Not signed in: the place stays on this page.',
  },
  ar: {
    title: 'دوّر على مكان قريب',
    back: 'ارجع للرئيسية',
    backExplore: 'ارجع لاستكشف',
    backAsk: 'ارجع لاسأل',
    tilesFailed: 'صورة الخريطة مش بتحمّل. القائمة اللي تحت شغالة، وكل مكان له اتجاهات.',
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
      plumber: 'سباكين وأدوات صحية', electrician: 'كهربائيين وأعمال كهرباء', carpenter: 'نجارين', hvac: 'تكييف وصيانة أجهزة', painter: 'نقاشين ودهانات', locksmith: 'كوالين ومفاتيح',
      cleaning: 'شركات تنضيف', domestic: 'مكاتب مربيات وعمالة منزلية', pest: 'مكافحة حشرات', mover: 'نقل عفش', laundry: 'مغاسل وكي',
      mechanic: 'ميكانيكيين', fuel: 'محطات بنزين',
    },
    groups: { money: 'فلوس ومكاتب', shops: 'محلات واحتياجات يومية', learning: 'تعليم', health: 'صحة', repair: 'صيانة البيت', home: 'خدمات البيت', cars: 'عربيات' },
    search: 'دوّر هنا',
    searching: 'بدوّر…',
    privacy: 'بنبعت منطقة الخريطة بس لـ OpenStreetMap، مش مكانك بالظبط.',
    searchFailed: 'بيانات الأماكن ماتحمّلتش. جرّب تاني بعد دقيقة.',
    noneFound: 'مالقيناش حاجة هنا. قرّب أو بعّد الخريطة، أو ضيف مكان تعرفه.',
    noneFoundHome: 'مالقيناش حاجة هنا. قرّب أو بعّد الخريطة.',
    noneDomestic: 'مفيش مكاتب مربيات أو عمالة منزلية هنا. قرّب أو بعّد الخريطة. القايمة فيها مكاتب بس، مش أشخاص.',
    found: 'مكان اتلاقى',
    beforeSearch: 'حرّك الخريطة لمنطقتك وبعدين دوس «دوّر هنا».',
    mapLabel: 'خريطة الأماكن',
    listTitle: 'الأقرب الأول',
    directions: 'الاتجاهات',
    fromOsm: 'من OpenStreetMap. إحنا مراجعناهوش.',
    showMore: 'اعرض {n} كمان',
    showing: 'بتشوف أقرب {shown} من {total}.',
    showingMixed: 'بتشوف {shown} من {total}، وفيهم الأقرب من كل نوع.',
    fromDirectory: 'من بيانات Overture Maps المفتوحة. إحنا مراجعناهاش، فاتصل قبل ما تروح.',
    call: 'اتصل',
    domesticNote: 'ظهور المكتب هنا مش توصية بيه. اطلب تشوف البطاقة واتفاق مكتوب قبل ما حد يشتغل في بيتك.',
    outsideDirectory: 'دليل الأماكن بيغطي القاهرة الكبرى والإسكندرية والغردقة وشرم الشيخ. هنا بتشوف أماكن OpenStreetMap بس، وهي أقل.',
    fromYou: 'ضفته إنت. بيفضل في الصفحة دي بس.',
    unnamed: 'من غير اسم',
    addTitle: 'ضيف مكان تعرفه',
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
    caution: 'اتأكد قبل ما تروح.',
    sortLabel: 'رتّب حسب',
    sortClosest: 'الأقرب',
    sortRated: 'الأعلى تقييم من الناس',
    noPeopleRatings: 'مفيش تقييمات من الناس لسه. بتظهر هنا لما ٥ ناس مختلفين على الأقل يقيّموا المكان.',
    peopleRating: 'الناس بيقيّموه {mean} من ٥، من {count} شخص',
    overall: { good: 'الإجمالي: أغلب الناس شايفينه كويس', okay: 'الإجمالي: أغلب الناس شايفينه عادي', poor: 'الإجمالي: أغلب الناس مش مبسوطين منه', mixed: 'الإجمالي: الآراء مختلفة' },
    starNames: ['نجمة واحدة', 'نجمتين', '٣ نجوم', '٤ نجوم', '٥ نجوم'],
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
    addSignInHint: 'من غير حساب، المكان بيفضل في الصفحة دي بس.',
  },
};
