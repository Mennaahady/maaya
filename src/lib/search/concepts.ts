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
  { id: 'lost', en: ['da3', 'da3et', 'day3a', 'dayaa3t', 'etsara2', 'etsara2et', 'etsare2', 'lost', 'lose', 'missing', 'stolen', 'steal', 'theft', 'misplaced', 'cant find my'], ar: ['ضاع', 'ضاعت', 'ضايع', 'ضايعه', 'ضيعت', 'فقد', 'فقدت', 'فاقد', 'مفقود', 'اتسرق', 'اتسرقت', 'سرق', 'سرقه', 'مسروق', 'تايه'] },
  { id: 'damaged', en: ['bayza', 'bazet', 'etkasaret', 'etkasret', 'et2ata3et', 'damaged', 'damage', 'broken', 'torn', 'worn', 'destroyed', 'faded', 'cracked'], ar: ['تالف', 'تالفه', 'باظ', 'باظت', 'بايظ', 'بايظه', 'اتقطع', 'اتقطعت', 'اتكسر', 'اتكسرت', 'اتبلت', 'مهترئ', 'اتلف'] },
  { id: 'renew', en: ['agaded', 'tagdeed', 'gaded', 'renew', 'renewal', 'extend', 'expire', 'expired', 'expiry', 'expiring'], ar: ['جدد', 'اجدد', 'تجديد', 'يجدد', 'ينتهي', 'انتهت', 'انتهى', 'خلصت', 'منتهيه', 'منتهي'] },
  { id: 'car', en: ['3arabeya', '3arabiya', '3arabia', '3arabity', '3arabeyti', 'car', 'vehicle', 'automobile', 'motorcycle', 'motorbike', 'scooter', 'plate', 'plates'], ar: ['عربيه', 'سياره', 'مركبه', 'موتوسيكل', 'دراجه', 'عربيتي', 'سيارتي', 'لوحه', 'لوحات'] },
  { id: 'licence', en: ['rokhsa', 'ro5sa', 'rokhset', 'ro5set', 'rokhsety', 'licence', 'license', 'registration', 'permit'], ar: ['رخصه', 'رخص', 'ترخيص'] },
  { id: 'driving', en: ['sewa2a', 'ewada', '2eyada', 'qyada', 'driving', 'driver', 'drivers', 'drive'], ar: ['قياده', 'سواقه', 'سواق', 'سايق', 'اسوق'] },
  { id: 'idcard', en: ['beta2a', 'bata2a', 'beta2ty', 'betaka', 'ra2am 2awmy', 'id', 'identity', 'national id', 'id card', 'identity card'], ar: ['بطاقه', 'الرقم القومي', 'رقم قومي', 'هويه', 'بطاقتي', 'البطاقه الشخصيه'] },
  { id: 'baby', en: ['baby', 'newborn', 'infant', 'newly born', 'just had a baby', 'new baby'], ar: ['مولود', 'مولوده', 'رضيع', 'رضيعه', 'بيبي', 'عيل جديد', 'طفل جديد', 'ولدت', 'اتولد', 'اتولدت'] },
  { id: 'birth', en: ['register my newborn baby', 'register my newborn', 'register a newborn', 'register newborn', 'shahadet milad', 'milad', 'birth', 'born', 'birth certificate', 'register my baby', 'register a baby', 'register the baby'], ar: ['ميلاد', 'ولاده', 'شهاده ميلاد', 'اسجل المولود', 'اسجل الطفل', 'تسجيل مولود'] },
  { id: 'child', en: ['child', 'children', 'kid', 'kids', 'son', 'daughter', 'sons'], ar: ['طفل', 'اطفال', 'ابني', 'بنتي', 'ابن', 'بنت', 'ولد', 'اولادي', 'ابنائي', 'عيل'] },
  { id: 'police', en: ['police', 'criminal', 'good conduct', 'background check', 'police record', 'police certificate', 'fingerprints'], ar: ['فيش', 'تشبيه', 'جنائي', 'جنائيه', 'صحيفه', 'شرطه', 'حاله جنائيه', 'صحيفه جنائيه', 'خلو سوابق', 'سوابق'] },
  { id: 'fine', en: ['mokhalfa', 'mo5alfa', 'mokhalfat', 'mo5alfat', 'fine', 'fines', 'ticket', 'tickets', 'violation', 'violations', 'penalty', 'speeding'], ar: ['مخالفه', 'مخالفات', 'غرامه', 'غرامات', 'رادار', 'مخالفتي'] },
  { id: 'pay', en: ['pay', 'payment', 'paying', 'paid'], ar: ['هدفع', 'هادفع', 'حدفع', 'هسدد', 'سداد', 'سدد', 'ادفع', 'دفع', 'اسدد', 'تسديد'] },
  { id: 'marriage', en: ['2esimet gawaz', 'kasimet gawaz', '2asimet gawaz', 'marriage', 'married', 'wedding', 'marry', 'marriage certificate', 'marriage document'], ar: ['زواج', 'جواز', 'قسيمه زواج', 'اتجوز', 'اتجوزت', 'وثيقه زواج', 'عقد زواج'] },
  { id: 'divorce', en: ['divorce', 'divorced', 'divorce certificate'], ar: ['طلاق', 'مطلق', 'مطلقه', 'قسيمه طلاق', 'اتطلقت'] },
  { id: 'death', en: ['shahadet wafah', 'wafah', 'death', 'died', 'dead', 'deceased', 'passed away', 'death certificate'], ar: ['وفاه', 'مات', 'ماتت', 'متوفي', 'متوفيه', 'شهاده وفاه', 'توفي'] },
  { id: 'visa', en: ['visa', 'evisa', 'e visa', 'e-visa', 'entry permit', 'tourist visa'], ar: ['تاشيره', 'فيزا', 'تاشيرة', 'تأشيرة'] },
  { id: 'customs', en: ['customs', 'duty', 'duties', 'duty free', 'bring', 'baggage', 'luggage', 'bring into', 'import', 'laptop', 'iphone', 'carry', 'declare'], ar: ['موبايلين', 'تليفونين', 'جمارك', 'جمرك', 'شنطه', 'شنط', 'امتعه', 'ادخل', 'استيراد', 'لابتوب', 'موبايل', 'اعلان'] },
  // Getting a driving licence for the first time.
  { id: 'driving-licence-new', en: ['new driving licence', 'new driving license', 'new driver licence', 'new driver license', 'first driving licence', 'first driving license', 'get a driving licence', 'get a driving license', 'get an egyptian driving licence', 'get an egyptian driving license', 'get my driving licence', 'get my driving license', 'get a driver license', 'get a drivers license', 'issue a driving licence', 'apply for a driving licence', 'apply for a driving license', 'driving test', 'driving exam', 'driving school', 'driving lessons', 'learner permit', 'learner licence'], ar: ['رخصه قياده جديده', 'رخصه جديده', 'اول رخصه', 'اطلع رخصه', 'اطلع رخصه قياده', 'اطلع رخصه سواقه', 'استخرج رخصه قياده', 'اعمل رخصه قياده', 'اعمل رخصه', 'اختبار القياده', 'اختبار قياده', 'امتحان القياده', 'امتحان السواقه', 'مدرسه قياده', 'مدرسه سواقه'] },
  { id: 'driving-licence-renew', en: ['renew driving licence', 'renew driving license', 'renew my driving licence', 'renew my driving license', 'driving licence renewal', 'driving license renewal', 'renew driver license', 'renew my driver license'], ar: ['اجدد رخصه القياده', 'تجديد رخصه القياده', 'اجدد رخصه السواقه', 'تجديد رخصه السواقه'] },
  // Driving in Egypt on a licence from another country, or converting one: no readable official page covers it, so it is never answered with the Egyptian licence.
  { id: 'driving-licence-issue', unserved: true, en: ['foreign driving licence', 'foreign driving license', 'foreign licence', 'foreign license', 'licence from my country', 'license from my country', 'drive in egypt with', 'driving in egypt with', 'drive here with'], ar: ['رخصه اجنبيه', 'رخصه قياده اجنبيه', 'رخصه من بلدي', 'اسوق برخصه', 'اسوق في مصر برخصه'] },
  { id: 'international-permit', en: ['international driving permit', 'international driving licence', 'international driving license', 'international licence', 'international license', 'international permit', 'drive abroad'], ar: ['رخصه دوليه', 'رخصه قياده دوليه', 'الرخصه الدوليه', 'رخصه القياده الدوليه', 'اسوق بره'] },
  // Renewing a national ID card: the catalog only replaces a lost or damaged one.
  { id: 'idcard-renew', en: ['renew my national id', 'renew national id', 'renew my id card', 'renew id card', 'renew my id', 'renew id', 'id renewal', 'id card renewal', 'national id renewal', 'id expired', 'expired id', 'change address on my id', 'change the address on my id', 'update address on id', 'change my id address'], ar: ['اجدد البطاقه', 'تجديد البطاقه', 'اجدد بطاقتي', 'تجديد بطاقه الرقم القومي', 'اجدد بطاقه الرقم القومي', 'البطاقه خلصت', 'البطاقه منتهيه', 'تغيير العنوان في البطاقه', 'تغيير عنوان البطاقه', 'اغير العنوان في البطاقه', 'اغير عنوان البطاقه'] },
  { id: 'medical-111', en: ['form 111', 'medical fitness', 'fitness report', 'medical exam for work', 'medical exam for a job', 'medical exam for a new job', 'work medical exam'], ar: ['نموذج 111', 'استماره 111', 'كشف طبي', 'الكشف الطبي', 'كشف لياقه', 'تقرير لياقه', 'اللياقه الطبيه', 'الكشف الطبي للتعيين'] },
  { id: 'new-job', en: ['new job', 'new jobs', 'new hire', 'new hires', 'new employee', 'new employees', 'starting a job', 'start a job', 'started a job', 'starting work', 'job papers', 'hiring papers', 'papers for work', 'asked me for papers', 'onboarding'], ar: ['شغل جديد', 'وظيفه جديده', 'اتعينت', 'تعيين جديد', 'ورق التعيين', 'مسوغات التعيين', 'استلام العمل', 'استلمت شغل', 'استلمت الشغل', 'ورق الشغل', 'طالبه مني ورق', 'طالبين مني ورق', 'طلبوا مني ورق', 'موظف جديد'] },
  { id: 'work-permit', en: ['work permit', 'work permits', 'work visa', 'working visa', 'permit to work', 'labour permit', 'labor permit', 'work licence', 'work license'], ar: ['تصريح عمل', 'تصريح العمل', 'تصاريح عمل', 'ترخيص عمل', 'ترخيص العمل', 'تراخيص عمل', 'فيزا عمل', 'تاشيره عمل'] },
  // Staying longer on a visit. Its own idea, so a question about getting a visa is not answered with it.
  { id: 'visa-extension', en: ['extend my tourist visa', 'extend tourist visa', 'extend my visa', 'extend the visa', 'extend a visa', 'extend visa', 'visa extension', 'visa is expiring', 'visa expires', 'visa expired', 'renew my visa', 'renew tourist visa', 'stay longer', 'overstay', 'overstayed', 'overstaying', 'return visa', 're-entry visa', 'reentry visa'], ar: ['تمديد التاشيره', 'مد التاشيره', 'امد التاشيره', 'تمديد الفيزا', 'مد الفيزا', 'امد الفيزا', 'اجدد الفيزا', 'تجديد الفيزا', 'اجدد التاشيره', 'تجديد التاشيره', 'التاشيره خلصت', 'الفيزا خلصت', 'تاشيره عوده', 'تمديد الاقامه السياحيه'] },
  { id: 'bank-account', en: ['open a bank account', 'bank account', 'open an account', 'open account'], ar: ['حساب بنكي', 'حساب في البنك', 'افتح حساب', 'فتح حساب'] },
  // Registering a flat or land at the real-estate registry. The catalog only gives a copy of a contract already registered.
  { id: 'property-registration', en: ['register my apartment', 'register the apartment', 'register my flat', 'register my property', 'register property', 'property registration', 'final registration'], ar: ['اسجل الشقه', 'تسجيل الشقه', 'اسجل شقتي', 'تسجيل نهائي', 'تسجيل عقار', 'تسجيل العقار', 'اسجل العقار'] },
  // How much cash or foreign currency a traveller may carry: no readable site on the trusted list states it.
  { id: 'cash-withdrawal', unserved: true, en: ['cash', 'atm', 'cash machine', 'withdraw', 'withdraw cash', 'exchange money'], ar: ['كاش', 'صراف', 'ماكينه صراف', 'اسحب فلوس', 'سحب فلوس'] },
  { id: 'currency', en: ['how much cash', 'how much money', 'cash limit', 'cash limits', 'carry cash', 'bring cash', 'cash at the airport', 'declare cash', 'declare money', 'currency declaration', 'foreign currency'], ar: ['عمله اجنبيه', 'عملات اجنبيه', 'نقد اجنبي', 'فلوس كاش', 'كام دولار', 'الكاش المسموح', 'الافصاح عن النقد'] },
  { id: 'home-internet', en: ['home internet', 'internet at home', 'fixed internet', 'broadband', 'adsl', 'wifi at home', 'home wifi'], ar: ['انترنت ارضي', 'نت ارضي', 'انترنت البيت', 'نت البيت', 'نت في البيت', 'انترنت في البيت', 'واي فاي البيت', 'واي فاي في البيت'] },
  { id: 'telecom', en: ['internet', 'wifi', 'router', 'sim', 'sim card', 'mobile line'], ar: ['انترنت', 'النت', 'نت', 'واي فاي', 'راوتر', 'شريحه', 'خط موبايل'] },
  { id: 'landline', en: ['landline', 'home phone line'], ar: ['تليفون ارضي', 'خط ارضي'] },
  { id: 'water-contract', en: ['water contract', 'close water account'], ar: ['الغي عقد الميه', 'الغاء عقد الميه', 'عقد الميه', 'عقد المياه', 'انهاء تعاقد المياه', 'رفع عداد المياه', 'ارفع عداد المياه', 'الغاء عداد المياه'] },
  { id: 'lease', unserved: true, en: ['lease', 'rent', 'renting', 'tenant', 'landlord'], ar: ['ايجار', 'عقد ايجار', 'مستاجر', 'صاحب الشقه'] },
  { id: 'passport', en: ['basbor', 'baspor', 'gawaz safar', 'gawaz el safar', 'passport', 'passports'], ar: ['جواز سفر', 'جواز السفر', 'جوازات', 'باسبور', 'بسبور'] },
  { id: 'military', unserved: true, en: ['military service', 'conscription', 'army service', 'draft'], ar: ['تجنيد', 'الجيش', 'التجنيد', 'خدمه عسكريه', 'موقف تجنيدي'] },
  { id: 'loan', unserved: true, en: ['loan', 'mortgage', 'credit', 'bank loan'], ar: ['قرض', 'رهن', 'تمويل عقاري', 'سلفه'] },
  { id: 'electricity-meter', en: ['electricity meter', 'electricity connection', 'connect electricity', 'power connection'], ar: ['عداد كهرباء', 'عداد كهربا', 'عداد الكهرباء', 'عداد الكهربا', 'عداد جديد', 'توصيل الكهرباء', 'توصيل الكهربا', 'توصيل التيار'] },
  { id: 'electricity-bill', en: ['electricity bill', 'electric bill', 'pay electricity', 'prepaid meter', 'prepaid card', 'meter reading', 'recharge electricity card'], ar: ['فاتوره الكهرباء', 'فاتوره الكهربا', 'فاتوره كهرباء', 'فاتوره كهربا', 'كارت الكهرباء', 'كارت الكهربا', 'كارت العداد', 'شحن الكهرباء', 'شحن الكهربا', 'قراءه العداد'] },
  { id: 'utilities', unserved: true, en: ['electricity', 'water bill', 'gas bill', 'utility', 'utilities', 'meter'], ar: ['كهرباء', 'كهربا', 'مياه', 'ميه', 'المية', 'غاز', 'عداد', 'فاتورة'] },
  { id: 'tax-card', en: ['tax card', 'tax registration', 'register for tax', 'tax number', 'tax file', 'tax id'], ar: ['بطاقه ضريبيه', 'البطاقه الضريبيه', 'تسجيل ضريبي', 'ملف ضريبي', 'رقم ضريبي'] },
  { id: 'tax', unserved: true, en: ['tax', 'taxes', 'vat'], ar: ['ضريبه', 'ضرايب', 'ضرائب'] },
  // A bare "school" is usually someone looking for one nearby, so only the fee and exam phrases count as their own ideas.
  { id: 'school', unserved: true, en: ['school'], ar: ['مدرسه'] },
  { id: 'school-fees', en: ['school fees', 'school charges'], ar: ['مصاريف المدرسه', 'المصروفات المدرسيه'] },
  { id: 'seat-number', en: ['seat number', 'exam seat number'], ar: ['رقم الجلوس', 'ارقام الجلوس'] },
  { id: 'university', unserved: true, en: ['university', 'college', 'exam', 'diploma', 'degree certificate'], ar: ['جامعه', 'امتحان', 'دبلوم', 'مؤهل', 'شهاده دراسيه'] },
  { id: 'notary', en: ['notary', 'notarise', 'notarize', 'notarised', 'notary office', 'real estate registry'], ar: ['توثيق', 'شهر عقاري', 'مكتب توثيق', 'موثق', 'الشهر العقاري'] },
  { id: 'poa', en: ['power of attorney', 'poa', 'proxy', 'authorise someone', 'authorize someone', 'on my behalf'], ar: ['توكيل', 'توكيلات', 'وكاله', 'وكيل'] },
  { id: 'travel', en: ['travel', 'traveling', 'travelling', 'abroad', 'trip', 'hajj', 'umrah', 'fly', 'permission to travel'], ar: ['سفر', 'اسافر', 'مسافر', 'حج', 'عمره', 'سفريه', 'بره مصر', 'برا مصر', 'للخارج'] },
  { id: 'wife', en: ['wife', 'spouse', 'husband'], ar: ['زوجه', 'مراتي', 'زوجتي', 'جوزي', 'زوجي'] },
  { id: 'ration', en: ['tamwin', 'betaket tamween', 'ration', 'rations', 'subsidy', 'subsidised', 'subsidized', 'bread', 'tamween', 'ration card', 'supply card'], ar: ['تموين', 'التموين', 'بطاقه تموين', 'خبز', 'عيش', 'دعم', 'تمويني'] },
  { id: 'family', en: ['family', 'family member', 'family members', 'household'], ar: ['اسره', 'افراد', 'اسرتي', 'افراد الاسره', 'عيله', 'عايله'] },
  { id: 'add', en: ['add', 'adding', 'include', 'join', 'put on'], ar: ['ضم', 'اضيف', 'اضافه', 'ضيف', 'اضافة', 'اضم', 'ضمه'] },
  { id: 'transfer', en: ['transfer', 'move', 'moving', 'relocate', 'change governorate', 'changed address'], ar: ['نقل', 'انقل', 'اتنقل', 'نقلت', 'غيرت محافظه'] },
  { id: 'insurance', en: ['insurance', 'pension', 'social insurance', 'retirement', 'insured'], ar: ['تامين', 'تامينات', 'معاش', 'التامين', 'التأمينات', 'رقم تاميني', 'تأميني', 'يامن عليا', 'تامن عليا', 'يامنوا عليا', 'امن عليا'] },
  { id: 'residence', en: ['residence', 'residency', 'resident permit', 'residence permit', 'stay permit', 'live in egypt', 'expat'], ar: ['اقامه', 'إقامة', 'تصريح اقامه', 'مقيم'] },
  { id: 'appointment', en: ['appointment', 'book', 'booking', 'reserve', 'reservation', 'slot'], ar: ['ميعاد', 'موعد', 'حجز', 'احجز', 'حجزت'] },
  { id: 'emergency', en: ['es3af', 'is3af', 'nagda', 'matafy', 'emergency', 'ambulance', 'hotline', 'fire', 'urgent', 'help numbers', 'phone number for'], ar: ['طوارئ', 'اسعاف', 'نجده', 'خط ساخن', 'مطافي', 'ارقام', 'رقم الطوارئ'] },
  { id: 'update', en: ['update', 'change', 'correct', 'edit', 'correction'], ar: ['تحديث', 'حدث', 'احدث', 'تغيير', 'غير', 'تصحيح', 'اصحح', 'تعديل'] },
  { id: 'check', en: ['check', 'inquiry', 'inquire', 'lookup', 'look up', 'find out', 'status', 'how many', 'balance'], ar: ['استعلام', 'استعلم', 'اعرف', 'اتأكد', 'كشف', 'رصيد', 'متابعه'] },
  { id: 'certificate', en: ['certificate', 'document', 'paper', 'papers', 'copy'], ar: ['شهاده', 'ورقه', 'ورق', 'اوراق', 'مستخرج', 'صوره', 'نسخه', 'قسيمه'] },
  { id: 'new', en: ['new', 'first time', 'issue', 'get'], ar: ['جديد', 'جديده', 'اول مره', 'استخراج', 'اطلع', 'اطلع جديد', 'اطلعلي', 'اجيب'] },
];
