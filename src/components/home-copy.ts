import type { Audience } from '@/features/audience/audience';
import type { Language } from '@/shared/i18n/direction';

export type Copy = {
  tagline: string; title: string; ask: string; about: string; freeNote: string; placeholder: string; privacy: string; go: string;
  get: string; share: string; explore: string; journeys: string; categories: string; procedures: string; legal: string;
  home: string; people: string; today: string; action: string; otherType: string; chooseTopic: string; showOnMap: string; continue: string;
  official: string; completed: string; checklist: string; clearJourney: string; shareSteps: string; shareFailed: string; reminderSet: string; reminderOn: string; reminderCancel: string; reminderDenied: string; reminderFailed: string;
  shareTitle: string; review: string; shareClosed: string; learnTitle: string; empty: string;
  finds: string; footer: string; fromSources: string; whatPeopleSay: string; demo: string; selectType: string; confirmFirst: string; askElse: string;
  resultTitle: string; saved: string; 
  navShare: string; navExplore: string; aiTag: string; assistant: string; navAsk: string; shortcuts: string[];
  draftTitle: string; edit: string;
  nothingYet: string; verifiable: string; checked: string; navLabel: string; language: string;
  mainAction: string; consent: string;
  startsTitle: string; startsTitleVisit: string; moreStarts: string; fewerStarts: string; placesEntry: string; starts: Record<Audience, string[]>; audienceTitle: string; audienceLabels: Record<Audience, string>; audienceNames: Record<Audience, string>; otherAudience: string; youAsked: string; helpNext: string;
  notCovered: string; notCoveredInvite: string; stale: string; notConfirmed: string; noMatch: string;
  checkinTitle: string; checkinSame: string; checkinDiff: string; checkinNote: string; checkinHint: string; checkinSaved: string; checkinCounted: string; checkinSignIn: string;
  partners: string; partnersNone: string; maker: string;
  weekendTitle: string; weekendIntro: string;
  sampleTitle: string; sampleNote: string; sampleSteps: string[]; startChecklist: string; continueStep: string;
  openMap: string; askTitle: string; askAbout: string; egyptianArt: string; paidPartners: string; alsoHere: string; examples: Record<Audience, string[]>;
  collapseBar: string; expandBar: string; ideas: string; pauseRoad: string;
  feesTitle: string; feeNone: string; costCheckin: string; costCheckinHint: string; costInvalid: string;
};

export const copy: Record<Language, Copy> = {
  en: {
    tagline: 'A little less figuring it out alone.', title: 'Life in Egypt, made simpler.',
    ask: 'What do you need help with?',
    about: 'From residency permits to everyday paperwork, Ma’aya helps you understand where to go and what to prepare.',
    freeNote: 'Guides are free and need no account. AI answers have a small daily limit.', placeholder: 'Tell us what you’re trying to do…', privacy: 'Leave out ID numbers and private details.', go: 'Find my next step',
    ideas: 'Suggestions', pauseRoad: 'Pause the moving picture',
    partners: 'Partners', partnersNone: 'No partners are listed right now.', maker: 'A product of MJOAT',
    weekendTitle: 'Weekend plans', weekendIntro: 'Things to see and do when the paperwork is done.',
    askTitle: 'Ask Ma’aya', askAbout: 'Ask Ma’aya about this', egyptianArt: 'Egyptian art', paidPartners: 'Paid partners', alsoHere: 'Also on Ma’aya',
    examples: {
      egyptian: ['How do I renew my ID card?', 'My son was born, what do I do?', 'Transfer an electricity bill'],
      expat: ['How do I renew my residency?', 'Open a bank account', 'Transfer an electricity bill'],
      tourist: ['Can I extend my visa?', 'How do I get an e-Visa?', 'Where can I change money?'],
    },
    get: 'Get help', share: 'Share my experience', explore: 'Explore experiences', journeys: 'My journeys', categories: 'A few places to start', procedures: 'Everyday procedures', legal: 'Legal & paperwork',
    home: 'Home', people: 'From people, for people', today: 'A clearer next step', action: 'Choose your path', otherType: 'Something else', chooseTopic: 'Pick a topic', showOnMap: 'Show {place} on the map', continue: 'Show me what’s known',
    official: 'Steps', fromSources: 'Steps', whatPeopleSay: 'What people say', completed: 'Done', checklist: 'Your small checklist', clearJourney: 'Clear my journey from this device', shareSteps: 'Share these steps', shareFailed: 'Could not open sharing. Try again.', reminderSet: 'Remind me in 2 days', reminderOn: 'We will remind you on {date}. The reminder does not say which procedure it is.', reminderCancel: 'Cancel the reminder', reminderDenied: 'Notifications are off for Ma’aya. Turn them on in your phone settings to get a reminder.', reminderFailed: 'The reminder could not be set. Try again.',
    shareTitle: 'What happened when you tried it?', review: 'Review my story', shareClosed: 'Sharing stories is not open yet.',
    learnTitle: 'Real people. Real context.', empty: 'No community stories here yet. We won’t fill this with made-up experiences.', finds: 'Good local finds', footer: 'Made for getting through the everyday, together.', demo: 'A first look at Ma’aya', selectType: 'What kind of paperwork?', confirmFirst: 'Tick what is true for you to see the steps.', askElse: 'Ask something else', resultTitle: 'Your next steps', saved: 'Added to My Journeys on this device.', 
    navShare: 'Share', navExplore: 'Explore', aiTag: 'Not an official source', assistant: 'Ma’aya', navAsk: 'Ask',
    shortcuts: ['Everyday procedures', 'Legal & paperwork', 'Home & housing', 'Everyday life'],
    draftTitle: 'Your draft', edit: 'Edit',
    nothingYet: 'Nothing here yet', verifiable: 'What we can tell you', checked: 'Checked', navLabel: 'Main navigation', language: 'Language',
    mainAction: 'Ma’aya home', consent: 'I reviewed this draft and want to submit it for moderation.',
    startsTitle: 'Settling in? Start here', startsTitleVisit: 'Visiting? Start here', moreStarts: 'Show more', fewerStarts: 'Show fewer',
    placesEntry: 'Nearby places', openMap: 'Open map', sampleTitle: 'Example checklist', sampleNote: 'This is only an example. Nothing here is saved.', sampleSteps: ['Choose what you need to do', 'Get the papers on your list ready', 'Tick each step as you finish it'], startChecklist: 'Start a checklist', continueStep: 'Continue',
    starts: {
      egyptian: ['Replace a lost ration card', 'I lost my national ID', 'Renew my car licence', 'Get a new passport', 'Transfer car ownership', 'Register my family for health insurance', 'What can I bring back through customs?', 'Emergency and help numbers', 'Find a school or nursery near me', 'Find a plumber or repair person', 'Pharmacy near me'],
      expat: ['Book a residence permit appointment', 'What can I bring back through customs?', 'Emergency and help numbers', 'Find a school or nursery near me', 'Sort out my residency papers', 'Renew my residence', 'Get my foreign degree recognised', 'Find a plumber or repair person', 'Pharmacy near me'],
      tourist: ['Get an e-Visa for Egypt', 'What can I bring into Egypt?', 'Emergency and help numbers', 'Where can I get cash?', 'Where is the nearest supermarket?', 'Pharmacy near me'],
    },
    audienceTitle: 'Who is this for?',
    audienceLabels: { egyptian: 'I live here, Egyptian', expat: 'I live here, not Egyptian', tourist: 'I am visiting' },
    audienceNames: { egyptian: 'Egyptians', expat: 'foreign residents', tourist: 'tourists' },
    otherAudience: 'What we have on this covers Egyptian citizens only. We have nothing sourced for {audience} on this yet.',
    youAsked: 'You asked', helpNext: 'Next: the steps, then what people say.',
    notCovered: 'We don’t have checked information on this yet, so we won’t guess.',
    notCoveredInvite: 'If you have been through it, your experience would help the next person.',
    stale: 'This was last checked on {date} and is overdue for review, so we are not showing its steps.',
    notConfirmed: 'Not confirmed:',
    noMatch: 'Nothing we have checked matches what you typed yet.',
    checkinTitle: 'How did this step go?', checkinSame: 'Went as listed', checkinDiff: 'Different from the list',
    checkinNote: 'What was different?', checkinHint: 'Say what you were asked for or what happened. No names or numbers.',
    checkinCounted: 'Counted toward what people say once at least 5 different people have checked this step. Only the first answer, your cost and, if you wrote one, a note that stays private.', checkinSignIn: 'Saved on this device. Sign in (the person icon at the top) to add it to what people say.',
    checkinSaved: 'Saved on this device only. Once stories launch, check-ins like this will help show what most people experienced.',
    collapseBar: 'Collapse the side bar', expandBar: 'Expand the side bar',
    feesTitle: 'Fees', feeNone: 'We don’t have a confirmed fee for this, so we are not showing one.',
    costCheckin: 'What did this step cost? (EGP)', costCheckinHint: 'Official fees and normal costs only. Leave it empty if you are not sure.', costInvalid: 'Enter a number above 0.',
  },
  ar: {
    tagline: 'مش لازم تفهم كل حاجة لوحدك.', title: 'حياتك في مصر، أبسط.',
    ask: 'محتاج مساعدة في إيه؟',
    about: 'من تصاريح الإقامة لحد الورق اليومي، معايا بتساعدك تعرف تروح فين وتجهّز إيه.',
    freeNote: 'الدليل مجاني ومن غير حساب. وأسئلة الذكاء الاصطناعي ليها حد يومي صغير.', placeholder: 'احكيلنا بتحاول تعمل إيه…', privacy: 'من غير أرقام هوية أو تفاصيل خاصة.', go: 'اعرف خطوتك الجاية',
    ideas: 'اقتراحات', pauseRoad: 'وقّف الصورة المتحركة',
    partners: 'شركاء', partnersNone: 'مفيش شركاء معروضين دلوقتي.', maker: 'منتج من MJOAT',
    weekendTitle: 'خطط الويك إند', weekendIntro: 'حاجات تشوفها وتعملها بعد ما تخلّص الورق.',
    askTitle: 'اسأل معايا', askAbout: 'اسأل معايا عن ده', egyptianArt: 'فن مصري', paidPartners: 'شركاء مدفوعين', alsoHere: 'كمان في معايا',
    examples: {
      egyptian: ['أجدد البطاقة إزاي؟', 'ابني اتولد، أعمل إيه؟', 'أنقل عداد الكهربا باسمي'],
      expat: ['أجدد الإقامة إزاي؟', 'أفتح حساب في البنك', 'أنقل عداد الكهربا باسمي'],
      tourist: ['ينفع أمد التأشيرة؟', 'أطلع تأشيرة إلكترونية إزاي؟', 'أغير فلوس منين؟'],
    },
    get: 'محتاج مساعدة', share: 'احكيلنا حصل معاك إيه', explore: 'شوف تجارب الناس', journeys: 'مشاويري', categories: 'نبدأ منين؟', procedures: 'إجراءات يومية', legal: 'ورق وحاجات قانونية',
    home: 'الرئيسية', people: 'من الناس للناس', today: 'خطوة أوضح', action: 'اختار طريقك', otherType: 'نوع تاني', chooseTopic: 'اختار الموضوع', showOnMap: 'اعرض {place} على الخريطة', continue: 'ورّيني المتاح',
    official: 'الخطوات', fromSources: 'الخطوات', whatPeopleSay: 'اللي الناس بتقوله', completed: 'تم', checklist: 'قائمة خطواتك', clearJourney: 'امسح مشواري من الجهاز ده', shareSteps: 'شارك الخطوات دي', shareFailed: 'ماقدرناش نفتح المشاركة. جرّب تاني.', reminderSet: 'فكّرني بعد يومين', reminderOn: 'هنفكّرك يوم {date}. التذكير مابيقولش الإجراء إيه.', reminderCancel: 'الغي التذكير', reminderDenied: 'الإشعارات مقفولة لمعايا. افتحها من إعدادات موبايلك عشان توصلك تذكيرات.', reminderFailed: 'ماقدرناش نظبط التذكير. جرّب تاني.',
    shareTitle: 'حصل إيه لما جرّبت؟', review: 'راجع حكايتي', shareClosed: 'مشاركة الحكايات لسه مش مفتوحة.',
    learnTitle: 'ناس حقيقية. تفاصيل تفرق.', empty: 'لسه مافيش حكايات من المجتمع هنا. مش هنخترع تجارب.', finds: 'أماكن حلوة قريبة', footer: 'الحياة أسهل لما نعدّيها سوا.', demo: 'تجربة أولية لمشاوير', selectType: 'نوع الورق إيه؟', confirmFirst: 'علّم على اللي ينطبق عليك علشان تشوف الخطوات.', askElse: 'اسأل عن حاجة تانية', resultTitle: 'خطواتك الجاية', saved: 'اتضافت لمشاويري على جهازك ده.', 
    navShare: 'احكي', navExplore: 'استكشف', aiTag: 'مش مصدر رسمي', assistant: 'معايا', navAsk: 'اسأل',
    shortcuts: ['إجراءات يومية', 'ورق وحاجات قانونية', 'البيت والسكن', 'الحياة اليومية'],
    draftTitle: 'مسودتك', edit: 'عدّل',
    nothingYet: 'لسه مافيش حاجة هنا', verifiable: 'اللي نقدر نقوله', checked: 'تاريخ المراجعة', navLabel: 'القائمة الرئيسية', language: 'اللغة',
    mainAction: 'معايا، الرئيسية', consent: 'راجعت الحكاية وعايز/ة أبعتها للمراجعة.',
    startsTitle: 'لسه منتقل؟ ابدأ من هنا', startsTitleVisit: 'زائر؟ ابدأ من هنا', moreStarts: 'اعرض المزيد', fewerStarts: 'اعرض أقل',
    placesEntry: 'أماكن قريبة', openMap: 'افتح الخريطة', sampleTitle: 'مثال لقائمة خطوات', sampleNote: 'ده مثال بس. مفيش حاجة هنا بتتحفظ.', sampleSteps: ['اختار عايز تخلّص إيه', 'جهّز الورق اللي في القايمة', 'علّم على كل خطوة لما تخلّصها'], startChecklist: 'ابدأ قايمة خطوات', continueStep: 'كمّل',
    starts: {
      egyptian: ['أطلع بدل فاقد لبطاقة التموين', 'بطاقتي الشخصية ضاعت', 'أجدد رخصة العربية', 'أطلع جواز سفر جديد', 'أنقل ملكية العربية', 'أسجّل أسرتي في التأمين الصحي', 'أرجّع إيه من الجمارك؟', 'أرقام الطوارئ والمساعدة', 'مدرسة أو حضانة قريبة', 'ألاقي سباك أو صنايعي', 'صيدلية قريبة'],
      expat: ['أحجز ميعاد لتصريح الإقامة', 'أرجّع إيه من الجمارك؟', 'أرقام الطوارئ والمساعدة', 'مدرسة أو حضانة قريبة', 'أظبّط ورق الإقامة', 'أجدد الإقامة', 'معادلة شهادتي الأجنبية', 'ألاقي سباك أو صنايعي', 'صيدلية قريبة'],
      tourist: ['أطلع تأشيرة إلكترونية لمصر', 'أدخّل إيه مصر؟', 'أرقام الطوارئ والمساعدة', 'أسحب فلوس كاش منين؟', 'فين أقرب سوبر ماركت؟', 'صيدلية قريبة'],
    },
    audienceTitle: 'الأداة دي لمين؟',
    audienceLabels: { egyptian: 'ساكن هنا، مصري/ة', expat: 'ساكن هنا، مش مصري/ة', tourist: 'زائر/ة' },
    audienceNames: { egyptian: 'المصريين', expat: 'المقيمين الأجانب', tourist: 'السياح' },
    otherAudience: 'اللي معانا في الموضوع ده بيغطي المواطنين المصريين بس. معندناش حاجة موثّقة لـ{audience} في الموضوع ده لسه.',
    youAsked: 'سألت', helpNext: 'بعد كده: الخطوات، وبعدين اللي بيقوله الناس.',
    notCovered: 'لسه ماعندناش معلومات متراجعة في الموضوع ده، فمش هنخمّن.',
    notCoveredInvite: 'لو عدّيت بيه، تجربتك هتساعد اللي بعدك.',
    stale: 'آخر مراجعة للموضوع ده كانت في {date} ومتأخرة عن موعدها، فمش هنعرض خطواته.',
    notConfirmed: 'لسه ما أكدتش:',
    noMatch: 'مفيش حاجة متراجعة عندنا بتطابق اللي كتبته لسه.',
    checkinTitle: 'الخطوة دي مشيت إزاي؟', checkinSame: 'زي المكتوب', checkinDiff: 'اختلفت عن المكتوب',
    checkinNote: 'إيه اللي اختلف؟', checkinHint: 'قول طلبوا منك إيه أو حصل إيه. من غير أسماء أو أرقام.',
    checkinCounted: 'بتتحسب في اللي الناس بتقوله لما ٥ ناس مختلفين على الأقل يأكدوا الخطوة دي. إجابتك والتكلفة بس، والملاحظة لو كتبت واحدة بتفضل خاصة.', checkinSignIn: 'اتحفظت على جهازك. سجّل الدخول (أيقونة الشخص فوق) عشان تتضاف لللي الناس بتقوله.',
    checkinSaved: 'اتحفظت على جهازك ده بس. لما الحكايات تبدأ، تقييمات زي دي هتساعد تبيّن اللي حصل مع أغلب الناس.',
    collapseBar: 'صغّر القايمة الجانبية', expandBar: 'كبّر القايمة الجانبية',
    feesTitle: 'الرسوم', feeNone: 'معندناش رسوم متأكدين منها للموضوع ده، فمش هنعرض رقم.',
    costCheckin: 'الخطوة دي كلّفتك كام؟ (جنيه)', costCheckinHint: 'الرسوم الرسمية والمصاريف العادية بس. سيبها فاضية لو مش متأكد.', costInvalid: 'اكتب رقم أكبر من صفر.',
  },
};
