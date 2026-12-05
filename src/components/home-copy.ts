import type { Audience } from '@/lib/audience/audience';
import type { Language } from '@/lib/i18n/direction';

export type Copy = {
  tagline: string; title: string; intro: string; ask: string; placeholder: string; privacy: string; go: string;
  get: string; share: string; explore: string; journeys: string; categories: string; procedures: string; legal: string;
  home: string; people: string; today: string; action: string; otherType: string; chooseTopic: string; showOnMap: string; continue: string;
  official: string; completed: string; checklist: string; savedHere: string; clearJourney: string; shareSteps: string; shareFailed: string; reminderSet: string; reminderOn: string; reminderCancel: string; reminderDenied: string; reminderFailed: string;
  shareTitle: string; sharePrompt: string; review: string; pending: string; learnTitle: string; empty: string;
  finds: string; findsHint: string; footer: string; fromSources: string; whatPeopleSay: string; demo: string; selectType: string; confirmFirst: string; askElse: string; moreBelow: string; privacyLabel: string;
  resultTitle: string; concept: string; saved: string; journeyEmpty: string;
  navShare: string; navExplore: string; aiTag: string; assistant: string; pickUp: string; shortcuts: string[];
  howTitle: string; howBody: string; reactSame: string; reactDiff: string; draftTitle: string; edit: string;
  nothingYet: string; verifiable: string; checked: string; navLabel: string; language: string;
  mainAction: string; consent: string;
  startsTitle: string; startsTitleVisit: string; placesEntry: string; placesEntryHint: string; starts: Record<Audience, string[]>; audienceTitle: string; audienceHint: string; audienceLabels: Record<Audience, string>; audienceNames: Record<Audience, string>; otherAudience: string; roadTitle: string; roadEmpty: string; roadHere: string; roadStart: string; youAsked: string; helpNext: string;
  notCovered: string; stale: string; notConfirmed: string; noMatch: string;
  checkinTitle: string; checkinSame: string; checkinDiff: string; checkinNote: string; checkinHint: string; checkinSaved: string; checkinCounted: string; checkinSignIn: string;
  partners: string; partnersNone: string; maker: string;
  feesTitle: string; feeNone: string; noCosts: string; costCheckin: string; costCheckinHint: string; costInvalid: string;
};

export const copy: Record<Language, Copy> = {
  en: {
    tagline: 'A little less figuring it out alone.', title: 'What do you need to get done today?',
    intro: 'Ration card, ID, car licence, residency, a plumber nearby. Get your next step, and see what happened to people who did it before you.',
    ask: 'Start with what’s on your mind', placeholder: 'Tell us what you’re trying to do…', privacy: 'Leave out ID numbers and private details.', go: 'Find my next step',
    partners: 'Partners', partnersNone: 'No partners are listed right now.', maker: 'A product of MJOAT',
    get: 'Get help', share: 'Share my experience', explore: 'Explore experiences', journeys: 'My journeys', categories: 'A few places to start', procedures: 'Everyday procedures', legal: 'Legal & paperwork',
    home: 'Home', people: 'From people, for people', today: 'A clearer next step', action: 'Choose your path', otherType: 'Something else', chooseTopic: 'Pick a topic', showOnMap: 'Show {place} on the map', continue: 'Show me what’s known',
    official: 'Steps', fromSources: 'Steps', whatPeopleSay: 'What people say', completed: 'Done', checklist: 'Your small checklist', savedHere: 'Prototype only: progress is saved on this device, not in an account. Clearing your browser data removes it.', clearJourney: 'Clear my journey from this device', shareSteps: 'Share these steps', shareFailed: 'Could not open sharing. Try again.', reminderSet: 'Remind me in 2 days', reminderOn: 'We will remind you on {date}. The reminder does not say which procedure it is.', reminderCancel: 'Cancel the reminder', reminderDenied: 'Notifications are off for Ma’aya. Turn them on in your phone settings to get a reminder.', reminderFailed: 'The reminder could not be set. Try again.',
    shareTitle: 'What happened when you tried it?', sharePrompt: 'Your experience can help someone take their next step.', review: 'Review my story', pending: 'Prototype only: this draft is not sent or published. A real community would review it before anyone could see it.',
    learnTitle: 'Real people. Real context.', empty: 'No community stories here yet. We won’t fill this with made-up experiences.', finds: 'Good local finds', findsHint: 'What do you need nearby? Each one opens the map. Nothing in this list is paid for or recommended by us.', footer: 'Made for getting through the everyday, together.', demo: 'A first look at Ma’aya', selectType: 'What kind of paperwork?', confirmFirst: 'Tick what is true for you to see the steps.', askElse: 'Ask something else', moreBelow: 'More below', privacyLabel: 'Your details stay in this browser demo.', resultTitle: 'Your next steps', concept: 'Concept preview • Nothing submitted or stored', saved: 'Added to My Journeys in this browser demo.', journeyEmpty: 'No journeys yet. Start from Get Help and add the steps to your list.',
    navShare: 'Share', navExplore: 'Explore', aiTag: 'Not an official source', assistant: 'Ma’aya', pickUp: 'Pick up your journey',
    shortcuts: ['Everyday procedures', 'Legal & paperwork', 'Home & housing', 'Everyday life'],
    howTitle: 'When stories arrive', howBody: 'You will be able to mark “I experienced this too” or “My experience was different”. Counts show how many people matched, not whether something is correct.',
    reactSame: 'I experienced this too', reactDiff: 'My experience was different', draftTitle: 'Your draft', edit: 'Edit',
    nothingYet: 'Nothing here yet', verifiable: 'What we can tell you', checked: 'Checked', navLabel: 'Main navigation', language: 'Language',
    mainAction: 'Ma’aya home', consent: 'I reviewed this draft and want to submit it for moderation.',
    startsTitle: 'Settling in? Start here', startsTitleVisit: 'Visiting? Start here',
    placesEntry: 'Find a place near me', placesEntryHint: 'Schools, clinics, pharmacies, mechanics, banks and shops on a map.',
    starts: {
      egyptian: ['Replace a lost ration card', 'I lost my national ID', 'Renew my car licence', 'Get a new passport', 'Transfer car ownership', 'Register my family for health insurance', 'What can I bring back through customs?', 'Emergency and help numbers', 'Find a school or nursery near me', 'Find a plumber or repair person', 'Pharmacy near me'],
      expat: ['Book a residence permit appointment', 'What can I bring back through customs?', 'Emergency and help numbers', 'Find a school or nursery near me', 'Sort out my residency papers', 'Renew my residence', 'Get my foreign degree recognised', 'Find a plumber or repair person', 'Pharmacy near me'],
      tourist: ['Get an e-Visa for Egypt', 'What can I bring into Egypt?', 'Emergency and help numbers', 'Where can I get cash?', 'Where is the nearest supermarket?', 'Pharmacy near me'],
    },
    audienceTitle: 'Who is this for?', audienceHint: 'Pick one and what you see changes to fit. It is saved on this device only.',
    audienceLabels: { egyptian: 'I live here, Egyptian', expat: 'I live here, not Egyptian', tourist: 'I am visiting' },
    audienceNames: { egyptian: 'Egyptians', expat: 'foreign residents', tourist: 'tourists' },
    otherAudience: 'What we have on this covers Egyptian citizens only. We have nothing sourced for {audience} on this yet.',
    roadTitle: 'Your road', roadEmpty: 'Ask for help and the steps land here as stops on your road. This demo keeps them on this device only.', roadHere: 'You are here', roadStart: 'Start: say what you need', youAsked: 'You asked', helpNext: 'Next: the steps, then what people say.',
    notCovered: 'We don’t have checked information on this yet, so we won’t guess. If you have been through it, your experience would help the next person.',
    stale: 'This was last checked on {date} and is overdue for review, so we are not showing its steps.',
    notConfirmed: 'Not confirmed:',
    noMatch: 'Nothing we have checked matches what you typed yet.',
    checkinTitle: 'How did this step go?', checkinSame: 'Went as listed', checkinDiff: 'Different from the list',
    checkinNote: 'What was different?', checkinHint: 'Say what you were asked for or what happened. No names or numbers.',
    checkinCounted: 'Counted toward what people say once at least 5 different people have checked this step. Only the first answer, your cost and, if you wrote one, a note that stays private.', checkinSignIn: 'Saved on this device. Sign in (the person icon at the top) to add it to what people say.',
    checkinSaved: 'Saved on this device only. Once stories launch, check-ins like this will help show what most people experienced.',
    feesTitle: 'Fees', feeNone: 'We don’t have a confirmed fee for this, so we are not showing one.',
    noCosts: 'No cost reports yet. When people share what they paid, the typical range shows here with how many reported.',
    costCheckin: 'What did this step cost? (EGP)', costCheckinHint: 'Official fees and normal costs only. Leave it empty if you are not sure.', costInvalid: 'Enter a number above 0.',
  },
  ar: {
    tagline: 'مش لازم تفهم كل حاجة لوحدك.', title: 'محتاج تخلّص إيه النهارده؟',
    intro: 'بطاقة التموين، البطاقة، رخصة العربية، الإقامة، سباك قريب. اعرف خطوتك الجاية، وشوف اللي حصل مع ناس عدّت قبلك.',
    ask: 'ابدأ من اللي في بالك', placeholder: 'احكيلنا بتحاول تعمل إيه…', privacy: 'من غير أرقام هوية أو تفاصيل خاصة.', go: 'اعرف خطوتك الجاية',
    partners: 'شركاء', partnersNone: 'مفيش شركاء معروضين دلوقتي.', maker: 'منتج من MJOAT',
    get: 'محتاج مساعدة', share: 'احكيلنا حصل معاك إيه', explore: 'شوف تجارب الناس', journeys: 'مشاويري', categories: 'نبدأ منين؟', procedures: 'إجراءات يومية', legal: 'ورق وحاجات قانونية',
    home: 'الرئيسية', people: 'من الناس للناس', today: 'خطوة أوضح', action: 'اختار طريقك', otherType: 'نوع تاني', chooseTopic: 'اختار الموضوع', showOnMap: 'اعرض {place} على الخريطة', continue: 'ورّيني المتاح',
    official: 'الخطوات', fromSources: 'الخطوات', whatPeopleSay: 'اللي الناس بتقوله', completed: 'تم', checklist: 'قائمة خطواتك', savedHere: 'نسخة تجريبية: التقدم محفوظ على جهازك ده مش في حساب. لو مسحت بيانات المتصفح بيتمسح.', clearJourney: 'امسح مشواري من الجهاز ده', shareSteps: 'شارك الخطوات دي', shareFailed: 'ماقدرناش نفتح المشاركة. جرّب تاني.', reminderSet: 'فكّرني بعد يومين', reminderOn: 'هنفكّرك يوم {date}. التذكير مابيقولش الإجراء إيه.', reminderCancel: 'الغي التذكير', reminderDenied: 'الإشعارات مقفولة لمعايا. افتحها من إعدادات موبايلك عشان توصلك تذكيرات.', reminderFailed: 'ماقدرناش نظبط التذكير. جرّب تاني.',
    shareTitle: 'حصل إيه لما جرّبت؟', sharePrompt: 'تجربتك ممكن تساعد حد يعرف خطوته الجاية.', review: 'راجع حكايتي', pending: 'نسخة تجريبية: الحكاية مش بتتبعت أو بتتنشر. المجتمع الحقيقي بيراجعها قبل ما حد يشوفها.',
    learnTitle: 'ناس حقيقية. تفاصيل تفرق.', empty: 'لسه مافيش حكايات من المجتمع هنا. مش هنخترع تجارب.', finds: 'أماكن حلوة قريبة', findsHint: 'محتاج إيه قريب منك؟ كل واحدة بتفتح الخريطة. مفيش حاجة في القايمة دي مدفوعة ولا بنرشحها.', footer: 'الحياة أسهل لما نعدّيها سوا.', demo: 'تجربة أولية لمشاوير', selectType: 'نوع الورق إيه؟', confirmFirst: 'علّم على اللي ينطبق عليك علشان تشوف الخطوات.', askElse: 'اسأل عن حاجة تانية', moreBelow: 'فيه كمان تحت', privacyLabel: 'تفاصيلك بتفضل في النسخة التجريبية دي.', resultTitle: 'خطواتك الجاية', concept: 'عرض تجريبي • ما اتبعتش أو اتحفظت بيانات', saved: 'اتضافت لمشاويري في النسخة التجريبية دي.', journeyEmpty: 'لسه مافيش مشوار. ابدأ من «محتاج مساعدة» وضيف الخطوات لقائمتك.',
    navShare: 'احكي', navExplore: 'تجارب', aiTag: 'مش مصدر رسمي', assistant: 'معايا', pickUp: 'كمّل مشوارك',
    shortcuts: ['إجراءات يومية', 'ورق وحاجات قانونية', 'البيت والسكن', 'الحياة اليومية'],
    howTitle: 'لما الحكايات توصل', howBody: 'هتقدر تختار «حصل معايا برضه» أو «حصل معايا غير كده». الأرقام بتقول كام واحد حصل معاه زيك، مش إن المعلومة صح.',
    reactSame: 'حصل معايا برضه', reactDiff: 'حصل معايا غير كده', draftTitle: 'مسودتك', edit: 'عدّل',
    nothingYet: 'لسه مافيش حاجة هنا', verifiable: 'اللي نقدر نقوله', checked: 'تاريخ المراجعة', navLabel: 'القائمة الرئيسية', language: 'اللغة',
    mainAction: 'معايا — الرئيسية', consent: 'راجعت الحكاية وعايز/ة أبعتها للمراجعة.',
    startsTitle: 'لسه منتقل؟ ابدأ من هنا', startsTitleVisit: 'زائر؟ ابدأ من هنا',
    placesEntry: 'دوّر على مكان قريب', placesEntryHint: 'مدارس وعيادات وصيدليات وميكانيكية وبنوك ومحلات على الخريطة.',
    starts: {
      egyptian: ['أطلع بدل فاقد لبطاقة التموين', 'بطاقتي الشخصية ضاعت', 'أجدد رخصة العربية', 'أطلع جواز سفر جديد', 'أنقل ملكية العربية', 'أسجّل أسرتي في التأمين الصحي', 'أرجّع إيه من الجمارك؟', 'أرقام الطوارئ والمساعدة', 'مدرسة أو حضانة قريبة', 'ألاقي سباك أو صنايعي', 'صيدلية قريبة'],
      expat: ['أحجز ميعاد لتصريح الإقامة', 'أرجّع إيه من الجمارك؟', 'أرقام الطوارئ والمساعدة', 'مدرسة أو حضانة قريبة', 'أظبّط ورق الإقامة', 'أجدد الإقامة', 'معادلة شهادتي الأجنبية', 'ألاقي سباك أو صنايعي', 'صيدلية قريبة'],
      tourist: ['أطلع تأشيرة إلكترونية لمصر', 'أدخّل إيه مصر؟', 'أرقام الطوارئ والمساعدة', 'أسحب فلوس كاش منين؟', 'فين أقرب سوبر ماركت؟', 'صيدلية قريبة'],
    },
    audienceTitle: 'الأداة دي لمين؟', audienceHint: 'اختار واحد والمعروض هيتغيّر عشان يناسبك. بيتحفظ على جهازك ده بس.',
    audienceLabels: { egyptian: 'ساكن هنا، مصري/ة', expat: 'ساكن هنا، مش مصري/ة', tourist: 'زائر/ة' },
    audienceNames: { egyptian: 'المصريين', expat: 'المقيمين الأجانب', tourist: 'السياح' },
    otherAudience: 'اللي معانا في الموضوع ده بيغطي المواطنين المصريين بس. معندناش حاجة موثّقة لـ{audience} في الموضوع ده لسه.',
    roadTitle: 'طريقك', roadEmpty: 'اطلب مساعدة وخطواتك هتظهر هنا محطات على طريقك. النسخة التجريبية بتحتفظ بيها على جهازك ده بس.', roadHere: 'إنت هنا', roadStart: 'البداية: قول محتاج إيه', youAsked: 'سألت', helpNext: 'بعد كده: الخطوات، وبعدين اللي بيقوله الناس.',
    notCovered: 'لسه ماعندناش معلومات متراجعة في الموضوع ده، فمش هنخمّن. لو عدّيت بيه، تجربتك هتساعد اللي بعدك.',
    stale: 'آخر مراجعة للموضوع ده كانت في {date} ومتأخرة عن موعدها، فمش هنعرض خطواته.',
    notConfirmed: 'لسه ما أكدتش:',
    noMatch: 'مفيش حاجة متراجعة عندنا بتطابق اللي كتبته لسه.',
    checkinTitle: 'الخطوة دي مشيت إزاي؟', checkinSame: 'زي المكتوب', checkinDiff: 'اختلفت عن المكتوب',
    checkinNote: 'إيه اللي اختلف؟', checkinHint: 'قول طلبوا منك إيه أو حصل إيه. من غير أسماء أو أرقام.',
    checkinCounted: 'بتتحسب في اللي الناس بتقوله لما ٥ ناس مختلفين على الأقل يأكدوا الخطوة دي. إجابتك والتكلفة بس، والملاحظة لو كتبت واحدة بتفضل خاصة.', checkinSignIn: 'اتحفظت على جهازك. سجّل الدخول (أيقونة الشخص فوق) عشان تتضاف لللي الناس بتقوله.',
    checkinSaved: 'اتحفظت على جهازك ده بس. لما الحكايات تبدأ، تقييمات زي دي هتساعد تبيّن اللي حصل مع أغلب الناس.',
    feesTitle: 'الرسوم', feeNone: 'معندناش رسوم متأكدين منها للموضوع ده، فمش هنعرض رقم.',
    noCosts: 'لسه مافيش تقارير عن التكلفة. لما الناس تحكي دفعت كام، المدى المعتاد هيظهر هنا مع عدد اللي بلّغوا.',
    costCheckin: 'الخطوة دي كلّفتك كام؟ (جنيه)', costCheckinHint: 'الرسوم الرسمية والمصاريف العادية بس. سيبها فاضية لو مش متأكد.', costInvalid: 'اكتب رقم أكبر من صفر.',
  },
};
