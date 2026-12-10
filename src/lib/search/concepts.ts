/**
 * Groups of words that mean the same thing to someone asking for help, in English and in Egyptian Arabic.
 * "stolen", "lost" and «ضاعت» are one idea; so are «عربية», "car" and "vehicle". The search compares ideas, not
 * spellings, so it finds the right service however the person says it.
 *
 * These are search aids, not claims: nothing here is ever shown as guidance. A phrase of several words must
 * appear in that order. Add a group when real questions miss.
 */
export type Concept = { id: string; en: string[]; ar: string[]; /** Something people ask for that the catalog does not cover. A question about it is never answered with a neighbouring service. */ unserved?: boolean };

export const CONCEPTS: Concept[] = [
  { id: 'lost', en: ['lost', 'lose', 'missing', 'stolen', 'steal', 'theft', 'misplaced', 'cant find my'], ar: ['ضاع', 'ضاعت', 'ضايع', 'ضايعه', 'ضيعت', 'فقد', 'فقدت', 'فاقد', 'مفقود', 'اتسرق', 'اتسرقت', 'سرق', 'سرقه', 'مسروق', 'تايه'] },
  { id: 'damaged', en: ['damaged', 'damage', 'broken', 'torn', 'worn', 'destroyed', 'faded', 'cracked'], ar: ['تالف', 'تالفه', 'باظ', 'باظت', 'بايظ', 'بايظه', 'اتقطع', 'اتقطعت', 'اتكسر', 'اتكسرت', 'اتبلت', 'مهترئ', 'اتلف'] },
  { id: 'renew', en: ['renew', 'renewal', 'extend', 'expire', 'expired', 'expiry', 'expiring'], ar: ['جدد', 'اجدد', 'تجديد', 'يجدد', 'ينتهي', 'انتهت', 'انتهى', 'خلصت', 'منتهيه', 'منتهي'] },
  { id: 'car', en: ['car', 'vehicle', 'automobile', 'motorcycle', 'motorbike', 'scooter', 'plate', 'plates'], ar: ['عربيه', 'سياره', 'مركبه', 'موتوسيكل', 'دراجه', 'عربيتي', 'سيارتي', 'لوحه', 'لوحات'] },
  { id: 'licence', en: ['licence', 'license', 'registration', 'permit'], ar: ['رخصه', 'رخص', 'ترخيص'] },
  { id: 'driving', en: ['driving', 'driver', 'drivers', 'drive'], ar: ['قياده', 'سواقه', 'سواق', 'سايق', 'اسوق'] },
  { id: 'idcard', en: ['id', 'identity', 'national id', 'id card', 'identity card'], ar: ['بطاقه', 'الرقم القومي', 'رقم قومي', 'هويه', 'بطاقتي', 'البطاقه الشخصيه'] },
  { id: 'baby', en: ['baby', 'newborn', 'infant', 'newly born', 'just had a baby', 'new baby'], ar: ['مولود', 'مولوده', 'رضيع', 'رضيعه', 'بيبي', 'عيل جديد', 'طفل جديد', 'ولدت', 'اتولد', 'اتولدت'] },
  { id: 'birth', en: ['birth', 'born', 'birth certificate', 'register my baby', 'register a baby', 'register the baby'], ar: ['ميلاد', 'ولاده', 'شهاده ميلاد', 'اسجل المولود', 'اسجل الطفل', 'تسجيل مولود'] },
  { id: 'child', en: ['child', 'children', 'kid', 'kids', 'son', 'daughter', 'sons'], ar: ['طفل', 'اطفال', 'ابني', 'بنتي', 'ابن', 'بنت', 'ولد', 'اولادي', 'ابنائي', 'عيل'] },
  { id: 'police', en: ['police', 'criminal', 'good conduct', 'background check', 'police record', 'police certificate', 'fingerprints'], ar: ['فيش', 'تشبيه', 'جنائي', 'جنائيه', 'صحيفه', 'شرطه', 'حاله جنائيه', 'صحيفه جنائيه', 'خلو سوابق', 'سوابق'] },
  { id: 'fine', en: ['fine', 'fines', 'ticket', 'tickets', 'violation', 'violations', 'penalty', 'speeding'], ar: ['مخالفه', 'مخالفات', 'غرامه', 'غرامات', 'رادار', 'مخالفتي'] },
  { id: 'pay', en: ['pay', 'payment', 'paying', 'paid'], ar: ['سداد', 'سدد', 'ادفع', 'دفع', 'اسدد', 'تسديد'] },
  { id: 'marriage', en: ['marriage', 'married', 'wedding', 'marry', 'marriage certificate', 'marriage document'], ar: ['زواج', 'جواز', 'قسيمه زواج', 'اتجوز', 'اتجوزت', 'وثيقه زواج', 'عقد زواج'] },
  { id: 'divorce', en: ['divorce', 'divorced', 'divorce certificate'], ar: ['طلاق', 'مطلق', 'مطلقه', 'قسيمه طلاق', 'اتطلقت'] },
  { id: 'death', en: ['death', 'died', 'dead', 'deceased', 'passed away', 'death certificate'], ar: ['وفاه', 'مات', 'ماتت', 'متوفي', 'متوفيه', 'شهاده وفاه', 'توفي'] },
  { id: 'visa', en: ['visa', 'evisa', 'e visa', 'e-visa', 'entry permit', 'tourist visa'], ar: ['تاشيره', 'فيزا', 'تاشيرة', 'تأشيرة'] },
  { id: 'customs', en: ['customs', 'duty', 'duties', 'duty free', 'bring', 'baggage', 'luggage', 'bring into', 'import', 'laptop', 'iphone', 'carry', 'declare'], ar: ['جمارك', 'جمرك', 'شنطه', 'شنط', 'امتعه', 'ادخل', 'استيراد', 'لابتوب', 'موبايل', 'اعلان'] },
  // Getting a driving licence for the first time: the catalog only replaces a lost or damaged one and pays its fines.
  { id: 'driving-licence-new', unserved: true, en: ['new driving licence', 'new driving license', 'new driver licence', 'new driver license', 'first driving licence', 'first driving license', 'get a driving licence', 'get a driving license', 'get an egyptian driving licence', 'get an egyptian driving license', 'get my driving licence', 'get my driving license', 'get a driver license', 'get a drivers license', 'issue a driving licence', 'apply for a driving licence', 'apply for a driving license', 'driving test', 'driving exam', 'driving school', 'driving lessons', 'learner permit', 'learner licence'], ar: ['رخصه قياده جديده', 'رخصه جديده', 'اول رخصه', 'اطلع رخصه', 'اطلع رخصه قياده', 'اطلع رخصه سواقه', 'استخرج رخصه قياده', 'اعمل رخصه قياده', 'اعمل رخصه', 'اختبار القياده', 'اختبار قياده', 'امتحان القياده', 'امتحان السواقه', 'مدرسه قياده', 'مدرسه سواقه'] },
  { id: 'telecom', unserved: true, en: ['internet', 'wifi', 'router', 'sim', 'sim card', 'mobile line'], ar: ['انترنت', 'النت', 'واي فاي', 'راوتر', 'شريحه', 'خط موبايل'] },
  { id: 'landline', en: ['landline', 'home phone line'], ar: ['تليفون ارضي', 'خط ارضي'] },
  { id: 'water-contract', en: ['water contract', 'close water account'], ar: ['انهاء تعاقد المياه', 'رفع عداد المياه', 'ارفع عداد المياه', 'الغاء عداد المياه'] },
  { id: 'lease', unserved: true, en: ['lease', 'rent', 'renting', 'tenant', 'landlord'], ar: ['ايجار', 'عقد ايجار', 'مستاجر', 'صاحب الشقه'] },
  { id: 'passport', en: ['passport', 'passports'], ar: ['جواز سفر', 'جواز السفر', 'جوازات', 'باسبور', 'بسبور'] },
  { id: 'military', unserved: true, en: ['military service', 'conscription', 'army service', 'draft'], ar: ['تجنيد', 'الجيش', 'التجنيد', 'خدمه عسكريه', 'موقف تجنيدي'] },
  { id: 'loan', unserved: true, en: ['loan', 'mortgage', 'credit', 'bank loan'], ar: ['قرض', 'رهن', 'تمويل عقاري', 'سلفه'] },
  { id: 'utilities', unserved: true, en: ['electricity', 'electric bill', 'water bill', 'gas bill', 'utility', 'utilities', 'meter'], ar: ['كهرباء', 'كهربا', 'مياه', 'ميه', 'المية', 'غاز', 'عداد', 'فاتورة'] },
  { id: 'tax', unserved: true, en: ['tax', 'taxes', 'vat', 'tax card'], ar: ['ضريبه', 'ضرايب', 'ضرائب', 'بطاقه ضريبيه'] },
  // A bare "school" is usually someone looking for one nearby, so only the fee and exam phrases count as their own ideas.
  { id: 'school', unserved: true, en: ['school'], ar: ['مدرسه'] },
  { id: 'school-fees', en: ['school fees', 'school charges'], ar: ['مصاريف المدرسه', 'المصروفات المدرسيه'] },
  { id: 'seat-number', en: ['seat number', 'exam seat number'], ar: ['رقم الجلوس', 'ارقام الجلوس'] },
  { id: 'university', unserved: true, en: ['university', 'college', 'exam', 'diploma', 'degree certificate'], ar: ['جامعه', 'امتحان', 'دبلوم', 'مؤهل', 'شهاده دراسيه'] },
  { id: 'notary', en: ['notary', 'notarise', 'notarize', 'notarised', 'notary office', 'real estate registry'], ar: ['توثيق', 'شهر عقاري', 'مكتب توثيق', 'موثق', 'الشهر العقاري'] },
  { id: 'poa', en: ['power of attorney', 'poa', 'proxy', 'authorise someone', 'authorize someone', 'on my behalf'], ar: ['توكيل', 'توكيلات', 'وكاله', 'وكيل'] },
  { id: 'travel', en: ['travel', 'traveling', 'travelling', 'abroad', 'trip', 'hajj', 'umrah', 'fly', 'permission to travel'], ar: ['سفر', 'اسافر', 'مسافر', 'حج', 'عمره', 'سفريه', 'بره مصر', 'برا مصر', 'للخارج'] },
  { id: 'wife', en: ['wife', 'spouse', 'husband'], ar: ['زوجه', 'مراتي', 'زوجتي', 'جوزي', 'زوجي'] },
  { id: 'ration', en: ['ration', 'rations', 'subsidy', 'subsidised', 'subsidized', 'bread', 'tamween', 'ration card', 'supply card'], ar: ['تموين', 'التموين', 'بطاقه تموين', 'خبز', 'عيش', 'دعم', 'تمويني'] },
  { id: 'family', en: ['family', 'family member', 'family members', 'household'], ar: ['اسره', 'افراد', 'اسرتي', 'افراد الاسره', 'عيله', 'عايله'] },
  { id: 'add', en: ['add', 'adding', 'include', 'join', 'put on'], ar: ['ضم', 'اضيف', 'اضافه', 'ضيف', 'اضافة', 'اضم', 'ضمه'] },
  { id: 'transfer', en: ['transfer', 'move', 'moving', 'relocate', 'change governorate', 'changed address'], ar: ['نقل', 'انقل', 'اتنقل', 'نقلت', 'غيرت محافظه'] },
  { id: 'insurance', en: ['insurance', 'pension', 'social insurance', 'retirement', 'insured'], ar: ['تامين', 'تامينات', 'معاش', 'التامين', 'التأمينات', 'رقم تاميني', 'تأميني'] },
  { id: 'residence', en: ['residence', 'residency', 'resident permit', 'residence permit', 'stay permit', 'live in egypt', 'expat'], ar: ['اقامه', 'إقامة', 'تصريح اقامه', 'مقيم'] },
  { id: 'appointment', en: ['appointment', 'book', 'booking', 'reserve', 'reservation', 'slot'], ar: ['ميعاد', 'موعد', 'حجز', 'احجز', 'حجزت'] },
  { id: 'emergency', en: ['emergency', 'ambulance', 'hotline', 'fire', 'urgent', 'help numbers', 'phone number for'], ar: ['طوارئ', 'اسعاف', 'نجده', 'خط ساخن', 'مطافي', 'ارقام', 'رقم الطوارئ'] },
  { id: 'update', en: ['update', 'change', 'correct', 'edit', 'correction'], ar: ['تحديث', 'حدث', 'احدث', 'تغيير', 'غير', 'تصحيح', 'اصحح', 'تعديل'] },
  { id: 'check', en: ['check', 'inquiry', 'inquire', 'lookup', 'look up', 'find out', 'status', 'how many', 'balance'], ar: ['استعلام', 'استعلم', 'اعرف', 'اتأكد', 'كشف', 'رصيد', 'متابعه'] },
  { id: 'certificate', en: ['certificate', 'document', 'paper', 'papers', 'copy'], ar: ['شهاده', 'ورقه', 'ورق', 'اوراق', 'مستخرج', 'صوره', 'نسخه', 'قسيمه'] },
  { id: 'new', en: ['new', 'first time', 'issue', 'get'], ar: ['جديد', 'جديده', 'اول مره', 'استخراج', 'اطلع', 'اطلع جديد', 'اطلعلي'] },
];
