import { L, procedure, steps } from './ministries';
import type { Fee, Localized, Procedure, Source } from './types';

/**
 * The Cairo metro company's own site, read in a browser on 2026-12-12. The prices are posted there as images with
 * no publication date. The English is a translation of the Arabic. Not found there: the smart card fee, what a
 * foreigner needs for a subscription, and how long it takes.
 */
const READ = { publishedDate: null, checkedAt: '2026-12-12', reviewBy: '2027-01-11', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

const company = L('Egyptian Company for Metro Management and Operation', 'الشركة المصرية لإدارة وتشغيل مترو الأنفاق');
const page = (id: string, path: string, title: Localized, scope: Localized): Source =>
  ({ id: `${id}-${READ.checkedAt}`, title, publisher: company, url: `https://cairometro.gov.eg/ar/bookings/${path}`, scope, ...READ });

const prices = page('metro-prices', '4',
  L('Cairo metro: ticket and subscription prices', 'مترو القاهرة: أسعار التذاكر والاشتراكات'),
  L('The ticket prices for the three metro lines and the subscription prices. No date is shown with them, so check at the station. They do not establish the fee for the card itself.', 'أسعار تذاكر خطوط المترو التلاتة وأسعار الاشتراكات. منشورة من غير تاريخ، فاتأكد في المحطة. المعلومات دي مش بتحدد رسوم الكارت نفسه.'));
const method = page('metro-method', '2',
  L('Cairo metro: how to get a subscription card', 'مترو القاهرة: طريقة استخراج الكارت الذكي'),
  L('The steps and documents for a subscription card. It does not establish what a foreigner needs or how long it takes.', 'خطوات ومستندات استخراج كارت الاشتراك. المعلومات دي مش بتحدد المطلوب من الأجانب ولا المدة.'));
const zones = page('metro-zones', '5',
  L('Cairo metro: subscription zones', 'مترو القاهرة: مناطق الاشتراكات'),
  L('How the stations are split into zones and how zones are counted for a subscription.', 'تقسيم المحطات على مناطق وطريقة حساب عدد المناطق للاشتراك.'));
const offices = page('metro-offices', '1',
  L('Cairo metro: subscription offices', 'مترو القاهرة: مكاتب الاشتراكات'),
  L('The stations with offices for quarterly and yearly subscriptions. It does not establish the opening hours.', 'المحطات اللي فيها مكاتب الاشتراك الربع سنوي والسنوي. المعلومات دي مش بتحدد مواعيد العمل.'));

const fee = (id: string, en: string, ar: string, amountEgp: number): Fee => ({ id, label: L(en, ar), amountEgp, sourceId: prices.id });

export const metroTickets = procedure({
  id: 'metro-tickets',
  category: 'transport',
  title: L('Metro fares and prices', 'أسعار تذاكر المترو'),
  keywords: {
    en: ['metro price', 'metro prices', 'metro fare', 'metro fares', 'how much is the metro', 'metro cost'],
    ar: ['تذكرة المترو', 'تذاكر المترو', 'سعر المترو', 'أسعار المترو', 'تذكرة مترو الأنفاق', 'المترو بكام', 'تذكرة المترو بكام'],
  },
  audiences: ['egyptian', 'expat', 'tourist'],
  sources: [prices],
  steps: steps(prices, [
    ['stations', 'On the three metro lines, the price of a single ticket depends on how many stations you travel: up to 9, up to 16, up to 23, or up to 39.', 'في خطوط المترو التلاتة، سعر التذكرة حسب عدد المحطات: لحد 9، أو 16، أو 23، أو 39 محطة.'],
    ['reduced', 'People over 60, and injured people and families of martyrs, pay less. People with disabilities and war veterans pay 5 pounds for any distance.', 'كبار السن فوق 60 سنة ومصابي وأسر الشهداء بيدفعوا أقل. وذوي الاحتياجات الخاصة والمحاربين القدماء بيدفعوا 5 جنيه لأي مسافة.'],
    ['regular', 'If you travel often, a subscription card can cost less. See “Get a metro subscription card”.', 'لو بتركب كتير، كارت الاشتراك ممكن يوفرلك. شوف «استخراج اشتراك المترو».'],
  ]),
  fees: [
    fee('single-9', 'Up to 9 stations', 'لحد 9 محطات', 10),
    fee('single-16', 'Up to 16 stations', 'لحد 16 محطة', 12),
    fee('single-23', 'Up to 23 stations', 'لحد 23 محطة', 15),
    fee('single-39', 'Up to 39 stations', 'لحد 39 محطة', 20),
    fee('senior-9', 'Over 60, up to 9 stations', 'فوق 60 سنة، لحد 9 محطات', 5),
    fee('senior-16', 'Over 60, up to 16 stations', 'فوق 60 سنة، لحد 16 محطة', 6),
    fee('senior-23', 'Over 60, up to 23 stations', 'فوق 60 سنة، لحد 23 محطة', 8),
    fee('senior-39', 'Over 60, up to 39 stations', 'فوق 60 سنة، لحد 39 محطة', 10),
    fee('disability', 'People with disabilities and war veterans, any distance', 'ذوي الاحتياجات الخاصة والمحاربين القدماء، أي مسافة', 5),
  ],
  notEstablished: [L('The date these prices started', 'تاريخ بداية الأسعار دي'), L('Fares on the monorail, the light rail and the rapid bus', 'أسعار المونوريل والقطار الكهربائي الخفيف والأتوبيس الترددي')],
});

export const metroSubscription = procedure({
  id: 'metro-subscription',
  category: 'transport',
  title: L('Get a metro subscription card', 'استخراج اشتراك المترو'),
  keywords: {
    en: ['metro subscription', 'metro card', 'metro pass', 'metro smart card', 'student metro subscription', 'student metro card', 'senior metro card'],
    ar: ['اشتراك المترو', 'اشتراك مترو', 'اشتراك مترو الأنفاق', 'كارت المترو', 'اشتراك المترو للطلبة', 'اشتراك المترو لكبار السن'],
  },
  audiences: ['egyptian', 'expat'],
  sources: [method, prices, zones, offices],
  steps: [
    ...steps(method, [
      ['office', 'Go to a subscription office at a metro station.', 'روح مكتب اشتراكات في محطة مترو.'],
      ['form', 'Buy the form for your category, fill in your details, including your start and end stations, and put two 4x6 photos on it.', 'اشتري الاستمارة المناسبة لفئتك واملاها بالبيانات، ومنها محطة القيام والوصول، وحط عليها صورتين 4×6.'],
      ['stamp', 'If you apply as army, police or a person with a disability, have the form stamped by your authority.', 'لو بتقدم على إنك جيش أو شرطة أو من ذوي الاحتياجات الخاصة، اختم الاستمارة من الجهة التابع لها.'],
      ['documents', 'Hand the form in with a copy of your national ID card, or of your computerised birth certificate if you are under 16, and a copy of your authority’s card if you have one.', 'سلم الاستمارة ومعاها صورة بطاقة الرقم القومي، أو صورة شهادة الميلاد الكمبيوتر لو أقل من 16 سنة، وصورة الكارنيه لو ليك.'],
      ['public', 'A regular subscription for the public needs no stamp.', 'اشتراك الجمهور العادي مش محتاج ختم.'],
      ['student-form', 'Students: buy the student form with two 4x6 photos. One photo is stamped half on the photo and half on the form, the other on its back, and student affairs certifies the form with the state emblem stamp.', 'الطلبة: اشتري استمارة الطلبة وحط صورتين 4×6. صورة تتختم نصها على الصورة ونصها على الاستمارة، والتانية من ورا، وشئون الطلاب تعتمد الاستمارة بختم شعار الجمهورية.'],
      ['student-documents', 'Students: attach your national ID card or birth certificate copy and a copy of a fee receipt or student card, and write your or your guardian’s mobile number on the form. The subscription covers only home to where you study.', 'الطلبة: ارفق صورة البطاقة أو شهادة الميلاد وصورة إيصال المصاريف أو الكارنيه، واكتب رقم موبايلك أو موبايل ولي أمرك على الاستمارة. الاشتراك من محل الإقامة لمقر الدراسة بس.'],
      ['own-use', 'Only the card holder may use it. Using someone else’s card can get you fined.', 'الكارت لصاحبه بس. استخدام كارت حد تاني ممكن يعرضك لغرامة.'],
    ]),
    ...steps(zones, [
      ['zones', 'The price depends on how many zones your trip passes through, from your start station to your end station. A trip inside one zone costs the least.', 'السعر حسب عدد المناطق اللي رحلتك بتعدي عليها من محطة الركوب لمحطة الوصول. الرحلة جوه منطقة واحدة هي الأرخص.'],
    ]),
    ...steps(prices, [
      ['own-prices', 'Army, police, injured people, families of martyrs and war veterans have their own subscription prices, not listed here. Ask at the office.', 'الجيش والشرطة والمصابين وأسر الشهداء والمحاربين القدماء ليهم أسعار اشتراك خاصة مش مكتوبة هنا. اسأل في المكتب.'],
    ]),
    ...steps(offices, [
      ['quarterly-offices', 'Quarterly subscription offices: Helwan, Ain Helwan, Helwan University, Maadi, Dar El Salam, El Zahraa, El Shohadaa, Hadayek El Zaitoun, Ain Shams, Ezbet El Nakhl, Old El Marg, New El Marg, Faculty of Agriculture, El Mezallat, Rod El Farag, Masarra, Ataba, Dokki, Cairo University, Giza, El Mounib, Abbassia, Heliopolis and Adly Mansour.', 'مكاتب الاشتراك الربع سنوي: حلوان وعين حلوان وجامعة حلوان والمعادي ودار السلام والزهراء والشهداء وحدائق الزيتون وعين شمس وعزبة النخل والمرج القديمة والمرج الجديدة وكلية الزراعة والمظلات وروض الفرج ومسرة والعتبة والدقي وجامعة القاهرة والجيزة والمنيب والعباسية وهليوبوليس وعدلي منصور.'],
      ['yearly-offices', 'Yearly subscription offices: Helwan, Maadi, Ain Shams, Faculty of Agriculture, Rod El Farag, El Shohadaa, Ataba, Cairo University, Heliopolis and Adly Mansour.', 'مكاتب الاشتراك السنوي: حلوان والمعادي وعين شمس وكلية الزراعة وروض الفرج والشهداء والعتبة وجامعة القاهرة وهليوبوليس وعدلي منصور.'],
    ]),
  ],
  fees: [
    fee('month-1', 'Monthly, 1 zone', 'شهري، منطقة', 390),
    fee('month-2', 'Monthly, 2 zones', 'شهري، منطقتين', 440),
    fee('month-3', 'Monthly, 3 zones', 'شهري، 3 مناطق', 510),
    fee('month-4', 'Monthly, 4 zones', 'شهري، 4 مناطق', 600),
    fee('month-senior-1', 'Monthly, over 60, 1 zone', 'شهري، فوق 60 سنة، منطقة', 275),
    fee('month-senior-2', 'Monthly, over 60, 2 zones', 'شهري، فوق 60 سنة، منطقتين', 350),
    fee('month-senior-3', 'Monthly, over 60, 3 zones', 'شهري، فوق 60 سنة، 3 مناطق', 415),
    fee('month-senior-4', 'Monthly, over 60, 4 zones', 'شهري، فوق 60 سنة، 4 مناطق', 470),
    fee('quarter-1', 'Quarterly, 1 zone', 'ربع سنوي، منطقة', 1045),
    fee('quarter-2', 'Quarterly, 2 zones', 'ربع سنوي، منطقتين', 1190),
    fee('quarter-3', 'Quarterly, 3 zones', 'ربع سنوي، 3 مناطق', 1250),
    fee('quarter-4', 'Quarterly, 4 zones', 'ربع سنوي، 4 مناطق', 1670),
    fee('quarter-senior-1', 'Quarterly, over 60, 1 zone', 'ربع سنوي، فوق 60 سنة، منطقة', 825),
    fee('quarter-senior-2', 'Quarterly, over 60, 2 zones', 'ربع سنوي، فوق 60 سنة، منطقتين', 1040),
    fee('quarter-senior-3', 'Quarterly, over 60, 3 zones', 'ربع سنوي، فوق 60 سنة، 3 مناطق', 1125),
    fee('quarter-senior-4', 'Quarterly, over 60, 4 zones', 'ربع سنوي، فوق 60 سنة، 4 مناطق', 1270),
    fee('quarter-student-1', 'Quarterly, students and people with disabilities, 1 zone', 'ربع سنوي، الطلبة وذوي الاحتياجات الخاصة، منطقة', 150),
    fee('quarter-student-2', 'Quarterly, students and people with disabilities, 2 zones', 'ربع سنوي، الطلبة وذوي الاحتياجات الخاصة، منطقتين', 200),
    fee('quarter-student-3', 'Quarterly, students and people with disabilities, 3 zones', 'ربع سنوي، الطلبة وذوي الاحتياجات الخاصة، 3 مناطق', 250),
    fee('quarter-student-4', 'Quarterly, students and people with disabilities, 4 zones', 'ربع سنوي، الطلبة وذوي الاحتياجات الخاصة، 4 مناطق', 300),
    fee('year-2-lines', 'Yearly, two lines', 'سنوي، خطين', 5100),
    fee('year-3-lines', 'Yearly, three lines', 'سنوي، 3 خطوط', 6400),
  ],
  notEstablished: [
    L('The fee for the card itself', 'رسوم الكارت نفسه'),
    L('What a foreigner needs, since no passport is named', 'المطلوب من الأجانب، لأن جواز السفر مش مذكور'),
    L('How long it takes', 'المدة'),
    L('A monthly student price', 'سعر اشتراك شهري للطلبة'),
  ],
});

export const transportProcedures: Procedure[] = [metroTickets, metroSubscription];
