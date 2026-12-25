import type { Localized } from '@/knowledge/procedures/types';

/**
 * The legal texts. DRAFTS: written from what the code actually does so that nothing is promised that the
 * app does not do, and to be reviewed and rewritten by a lawyer before launch. Every claim here has a
 * matching check in legal.test.ts so the text cannot drift from the code unnoticed.
 *
 * `{operator}` and `{email}` are filled from the legal config. `{email}` becomes a visible "not set yet"
 * note until a real address is configured.
 */
/** Fill {operator} and {email}. A missing email shows as a plain note, never an invented address. */
export function fillText(text: Localized, language: 'en' | 'ar', config: { operator: string; supportEmail: string | null }): string {
  const email = config.supportEmail ?? (language === 'ar' ? 'عنوان الدعم (لسه مش متحدد)' : 'the support address (not set yet)');
  return text[language].replaceAll('{operator}', config.operator).replaceAll('{email}', email);
}

export type LegalSection = { id: string; heading: Localized; paragraphs?: Localized[]; items?: Localized[] };
export type LegalDocument = { id: 'privacy' | 'terms' | 'support' | 'delete-account'; title: Localized; intro: Localized; sections: LegalSection[] };

const p = (en: string, ar: string): Localized => ({ en, ar });

export const privacy: LegalDocument = {
  id: 'privacy',
  title: p('Privacy policy', 'سياسة الخصوصية'),
  intro: p(
    'This explains what Ma’aya keeps about you, what leaves your phone, who receives it, and how to delete it. {operator} runs Ma’aya.',
    'دي بتشرح إيه اللي بيتحفظ عنك في معايا، وإيه اللي بيخرج من موبايلك، ومين بيستلمه، وإزاي تمسحه. {operator} هو اللي بيشغّل معايا.',
  ),
  sections: [
    {
      id: 'no-account',
      heading: p('Without an account', 'من غير حساب'),
      paragraphs: [
        p('You can read the guidance, use the map and ask the AI summary without an account. Nothing you type in the guidance is saved on our servers.', 'تقدر تقرا الإرشادات وتستخدم الخريطة وتسأل الملخص بالذكاء الاصطناعي من غير حساب. مفيش حاجة بتكتبها في الإرشادات بتتحفظ على سيرفراتنا.'),
        p('You can keep several checklists, with your answers to the few questions that fit each one to you. You can also type an expiry date for a passport, a residence permit, a visa, a national ID card, a licence or another paper, to be reminded before it. We ask for the kind of paper and the date only: no document number or photo. All of this stays on your device and is not sent to us. “What Ma’aya remembers” shows it, and you can correct it or forget it there. A phone reminder is scheduled by your phone itself, and only if you allow notifications.', 'تقدر تحتفظ بأكتر من قايمة خطوات، ومعاها إجاباتك على الأسئلة القليلة اللي بتظبّط كل قايمة عليك. وتقدر كمان تكتب تاريخ انتهاء جواز السفر أو الإقامة أو التأشيرة أو بطاقة الرقم القومي أو رخصة أو ورقة تانية عشان نفكّرك قبله. بنطلب نوع الورقة والتاريخ بس: من غير رقم المستند ولا صورته. كل ده بيفضل على جهازك ومابيتبعتش لينا. «معايا فاكرة إيه» بيعرضه، ومن هناك تقدر تصحّحه أو تخلّيه ينساه. وتذكير الموبايل بيتظبط على موبايلك نفسه، ولو سمحت بالإشعارات بس.'),
        p('Your journey (the steps you ticked and your check-ins), the audience you picked, and your answer about the AI summary are saved on your own device only. Deleting the app removes them.', 'مشوارك (الخطوات اللي علّمتها وتأكيداتك) والفئة اللي اخترتها وإجابتك عن الملخص بالذكاء الاصطناعي بتتحفظ على جهازك إنت بس. لو مسحت التطبيق بتتمسح.'),
      ],
    },
    {
      id: 'account-data',
      heading: p('What we keep when you have an account', 'اللي بنحتفظ بيه لما يبقى عندك حساب'),
      items: [
        p('Your name as your sign-in provider gives it, your email address, and the provider (email link, Apple or Google). We never see a password: there are none. The person who runs Ma’aya can see who has an account.', 'اسمك زي ما وسيلة الدخول بتبعته، وإيميلك، ووسيلة الدخول (لينك على الإيميل أو Apple أو Google). مابنشوفش أي كلمة سر لأن مفيش كلمات سر. واللي بيشغّل معايا يقدر يشوف مين عنده حساب.'),
        p('The audience you chose (live here and Egyptian, live here and not Egyptian, or visiting).', 'الفئة اللي اخترتها (ساكن هنا ومصري، ساكن هنا ومش مصري، أو زائر).'),
        p('Step check-ins: whether a step went as listed, what you paid if you said, and a note if you wrote one. The note is private: it is never shown to anyone.', 'تأكيدات الخطوات: هل الخطوة مشيت زي المكتوب، وكام دفعت لو قلت، وملاحظة لو كتبت واحدة. الملاحظة خاصة: مابتظهرش لحد أبدًا.'),
        p('Office visits you report: the office, the day, the service, how long you waited, how it ended, the kind of extra paper you were asked for, and a note if you wrote one. And “Right now” reports: the office, how long the wait is, and the time. You can take back a visit report.', 'زيارات المكاتب اللي بتبلّغ عنها: المكتب، واليوم، والخدمة، واستنيت قد إيه، وخلصت إزاي، ونوع الورقة الزيادة اللي اتطلبت منك، وملاحظة لو كتبت واحدة. وتقارير «دلوقتي»: المكتب، والانتظار قد إيه، والوقت. وتقدر تسحب تقرير الزيارة.'),
        p('Stories you send: what you wrote, the place and month, what it cost, and a first name only if you choose to show one.', 'الحكايات اللي بتبعتها: اللي كتبته، والمكان والشهر، وكلّفت كام، والاسم الأول لو اخترت تظهره بس.'),
        p('Place ratings, places you add, confirmations of other people’s places, and reports you make.', 'تقييمات الأماكن، والأماكن اللي بتضيفها، وتأكيداتك لأماكن غيرك، والبلاغات اللي بتعملها.'),
        p('Who you blocked, with the line that was on your screen when you did. Only you see your list, and the person is not told.', 'اللي حجبتهم، ومعاه السطر اللي كان قدامك ساعتها. قايمتك ماحدش بيشوفها غيرك، والشخص مابيتقالوش.'),
        p('If you buy Plus: which pass, the amount, the date and when your Plus ends. If you buy it in the iPhone or Android app, we also keep the store’s transaction number and the product, tied to your account, and your account number goes to the store with the purchase so we can match it to you. A payment record is kept after you delete your account, without your account attached, because it is a record of a sale.', 'لو اشتريت Plus: أنهي باقة، والمبلغ، والتاريخ، وإمتى Plus بتاعك بيخلص. ولو اشتريته من تطبيق آيفون أو أندرويد، بنحتفظ كمان برقم العملية عند المتجر والمنتج، مربوطين بحسابك، ورقم حسابك بيتبعت للمتجر مع الشراء عشان نعرف إنه بتاعك. سجل الدفع بيفضل بعد ما تمسح حسابك، من غير ما يبقى مربوط بحسابك، لأنه سجل بيع.'),
        p('If a person publishes a story you shared: the extra AI questions you have earned, and a record of which story paid out and when, without what it says. The balance is deleted with your account, and removed if your account is banned for abuse.', 'لو شخص نشر حكاية شاركتها: أسئلة الذكاء الاصطناعي الزيادة اللي كسبتها، وسجل بأنهي حكاية اتدفع عنها وإمتى، من غير اللي مكتوب فيها. الرصيد بيتمسح مع حسابك، وبيتشال لو حسابك اتوقف بسبب إساءة.'),
      ],
    },
    {
      id: 'what-others-see',
      heading: p('What other people see', 'اللي الناس التانية بتشوفه'),
      items: [
        p('A story is read by a person before anyone else can see it. If it is published, it is shown without your account or email. Your first name is shown only if you chose that.', 'الحكاية بيقراها شخص قبل ما حد تاني يشوفها. لو اتنشرت بتظهر من غير حسابك أو إيميلك. اسمك الأول بيظهر لو اخترت كده بس.'),
        p('Check-ins and ratings are shown only as totals, and only once at least 5 different people have given one for the same step or place. Individual answers are not shown with names. Totals count only accounts with a confirmed email address that are at least 2 days old, and content reported by several of those accounts is hidden until a person has reviewed it.', 'التأكيدات والتقييمات بتظهر كإجمالي بس، ولما ٥ ناس مختلفين على الأقل يكونوا قدّموا واحد لنفس الخطوة أو المكان. الإجابات الفردية مابتظهرش بأسماء. الإجمالي بيحسب الحسابات اللي إيميلها متأكد ومر عليها يومين على الأقل بس، والمحتوى اللي أكتر من حساب منهم يبلّغ عنه بيتخفي لحد ما شخص يراجعه.'),
        p('A place you add is shown to signed-in people as unconfirmed, and to everyone once 3 other people confirm it or a moderator approves it. It does not show who added it.', 'المكان اللي بتضيفه بيظهر للناس المسجلة كغير مأكّد، ولكل الناس لما ٣ ناس تانيين يأكدوه أو مشرف يوافق عليه. مابيظهرش مين ضافه.'),
        p('Office information from visitors is shown without names. The service and the kind of paper are shown only when at least 2 different people said the same thing, and the wait right now only when at least 2 different people reported it in the last hour. A note is shown only after a moderator publishes it.', 'معلومات المكاتب اللي من الزوار بتظهر من غير أسماء. الخدمة ونوع الورقة بيظهروا لما شخصين مختلفين على الأقل يقولوا نفس الحاجة بس، والانتظار دلوقتي لما شخصين مختلفين على الأقل يبلّغوا عنه في آخر ساعة. والملاحظة بتظهر بعد ما المشرف ينشرها بس.'),
        p('A moderator can read anything held for review, and any report, to decide what to do. Moderators are people we choose.', 'المشرف ممكن يقرا أي حاجة مستنية المراجعة وأي بلاغ عشان يقرر. المشرفين ناس بنختارهم إحنا.'),
      ],
    },
    {
      id: 'location',
      heading: p('Your location and the map', 'موقعك والخريطة'),
      paragraphs: [
        p('The app asks for your location only when you press “Use my location”. It is used on your device to centre the map and is not sent to us or saved.', 'التطبيق بيطلب موقعك لما تدوس «استخدم موقعي» بس. بيتستخدم على جهازك عشان يوسّط الخريطة ومابيتبعتش لينا ومابيتحفظش.'),
        p('When you press “Find places here”, the area of the map (a box about 3 km wide at most, not your exact position) is sent to a public OpenStreetMap data server (overpass-api.de, and overpass.private.coffee if the first is busy). Those servers see your internet address. The map pictures themselves load from tile.openstreetmap.org, which also sees your internet address and the area you view. Their own rules apply to what they keep.', 'لما تدوس «دوّر هنا»، منطقة الخريطة (مربع عرضه حوالي ٣ كم على الأكتر، مش مكانك بالظبط) بتتبعت لسيرفر بيانات OpenStreetMap عام (overpass-api.de، وoverpass.private.coffee لو الأول مشغول). السيرفرات دي بتشوف عنوان الإنترنت بتاعك. وصور الخريطة نفسها بتتحمّل من tile.openstreetmap.org، اللي بيشوف عنوانك والمنطقة اللي بتشوفها. وقواعدهم هم اللي بتحكم اللي بيحتفظوا بيه.'),
        p('The place directory for Greater Cairo, Alexandria, Hurghada and Sharm el-Sheikh (schools, clinics, pharmacies, mechanics and more) is part of the app, built from the Overture Maps open data set. Looking at it sends nothing about you. It shows business names and the business phone number from the open listing, and it is not checked by us. If a number should not be there, write to us and we will take it out.', 'دليل الأماكن للقاهرة الكبرى والإسكندرية والغردقة وشرم الشيخ (مدارس وعيادات وصيدليات وميكانيكية وغيرها) جزء من التطبيق، ومتبني من بيانات Overture Maps المفتوحة. فتحه مابيبعتش حاجة عنك. بيعرض أسماء الأنشطة ورقم تليفون النشاط من القايمة المفتوحة، وإحنا مش مراجعينه. لو في رقم مش المفروض يبقى هناك، اكتبلنا ونشيله.'),
        p('“Directions” opens Google Maps with the place’s position. From that point Google’s rules apply.', '«الاتجاهات» بتفتح Google Maps بمكان المكان. من اللحظة دي قواعد Google هي اللي بتنطبق.'),
      ],
    },
    {
      id: 'ai',
      heading: p('The AI summary', 'الملخص بالذكاء الاصطناعي'),
      paragraphs: [
        p('The AI summary is off until you agree. Once you have agreed, a question you type on the start page is answered straight away, and a question you type in the Ask Ma’aya box is sent when you press “Ask”. A question that only asks for a place (“find me a plumber”) opens the map instead and is not sent. Otherwise your question is sent to our server and from there to Anthropic, which provides the AI model. We add only the checked information that matches your question. The steps you have ticked go with a question only if you give a separate yes to that, and you can take it back. Do not put ID numbers, phone numbers or emails in your question: the app blocks questions that look like they contain them.', 'الملخص بالذكاء الاصطناعي مقفول لحد ما توافق. بعد ما توافق، السؤال اللي بتكتبه في الصفحة الرئيسية بيتجاوب عليه على طول، والسؤال اللي بتكتبه في صندوق «اسأل معايا» بيتبعت لما تدوس «اسأل». والسؤال اللي بيدوّر على مكان بس (زي «عايز سباك») بيفتح الخريطة ومابيتبعتش. غير كده سؤالك بيتبعت لسيرفرنا ومنه لـAnthropic، اللي بتقدّم نموذج الذكاء الاصطناعي. بنضيف بس المعلومات المتراجعة اللي تناسب سؤالك. والخطوات اللي علّمتها بتتبعت مع السؤال لو إديت موافقة منفصلة على ده بس، وتقدر ترجّعها. ماتكتبش أرقام بطاقة أو موبايل أو إيميل في سؤالك: التطبيق بيمنع الأسئلة اللي شكلها فيها حاجة منهم.'),
        p('We do not log or store your question or the answer. Anthropic handles what it receives under its own terms and privacy policy, which we do not control. You can take your agreement back at any time in the Ask Ma’aya box.', 'مابنسجّلش ولا بنخزّن سؤالك ولا الإجابة. Anthropic بتتعامل مع اللي بيوصلها حسب شروطها وسياسة الخصوصية بتاعتها، واللي مش في إيدينا. تقدر ترجّع موافقتك في أي وقت من صندوق «اسأل معايا».'),
        p('The summary is not an official source and can be wrong. If you see a bad answer, use “Report” under it. A report of an AI answer sends your question and that answer with it, so a person can see what went wrong, and you are told this before you send.', 'الملخص مش مصدر رسمي وممكن يكون غلط. لو شفت إجابة وحشة استخدم «بلّغ» تحتها. البلاغ عن إجابة ذكاء اصطناعي بيبعت سؤالك والإجابة معاه عشان شخص يشوف إيه اللي غلط، وبنقولك كده قبل ما تبعت.'),
        p('To stop abuse, our servers keep a scrambled form of your internet address (it cannot be turned back into the address) for up to a day, to count how often the AI summary is used. It is not linked to your account.', 'عشان نمنع الإساءة، سيرفراتنا بتحتفظ بصيغة مشفّرة من عنوان الإنترنت بتاعك (مينفعش تتحوّل تاني للعنوان) لمدة يوم على الأكتر، عشان نعدّ استخدام الملخص بالذكاء الاصطناعي. مش مربوطة بحسابك.'),
        p('You get a few free AI questions each day in the Android and iPhone apps. To count them, our servers keep how many you have used today: against your account if you are signed in. If you are not, against a scrambled form of a random code the app keeps on your device, and a much larger count against the scrambled form of your internet address, so that people who share one address do not use up each other’s questions. The code says nothing about you, and clearing the app’s storage makes a new one. Plus, if you buy it, lifts that limit. On maayaapp.com the one free full answer a day is counted the same way, by the scrambled code and internet address, also when you are signed in. A follow-up you type before buying Plus is kept on your device for up to a day, so it can be sent once Plus starts; it is not sent to us until then. The question and the answer are still not stored.', 'ليك كام سؤال ذكاء اصطناعي مجاني كل يوم في تطبيقات أندرويد وآيفون. عشان نعدّهم، السيرفرات بتحتفظ بعدد اللي استخدمته النهارده: على حسابك لو مسجّل دخول. ولو مش مسجّل، على الشكل المشفّر لكود عشوائي التطبيق بيحتفظ بيه على جهازك، وعدد أكبر بكتير على الشكل المشفّر لعنوان الإنترنت بتاعك، عشان الناس اللي بيشاركوا نفس العنوان ما يخلّصوش أسئلة بعض. الكود ده مابيقولش حاجة عنك، ولو مسحت بيانات التطبيق بيتعمل كود جديد. و Plus، لو اشتريته، بيشيل الحد ده. على maayaapp.com الإجابة الكاملة المجانية بتتعد بنفس الطريقة، بالكود وعنوان الإنترنت المشفّرين، حتى لو مسجّل دخول. وسؤال المتابعة اللي بتكتبه قبل ما تشترك بيفضل على جهازك لمدة يوم بالكتير، عشان يتبعت أول ما Plus يبدأ؛ ومابيوصلناش غير ساعتها. السؤال والإجابة لسه مابيتحفظوش.'),
      ],
    },
    {
      id: 'processors',
      heading: p('Who handles data for us', 'مين بيتعامل مع البيانات بالنيابة عننا'),
      items: [
        p('Supabase: our database and sign-in. It holds your account and what you share.', 'Supabase: قاعدة البيانات والدخول بتاعتنا. بتحتفظ بحسابك واللي بتشاركه.'),
        p('Brevo: sends the sign-in email. It gets your email address, only if you sign in with email.', 'Brevo: بتبعت إيميل الدخول. بيوصلها إيميلك، لو دخلت بالإيميل بس.'),
        p('Vercel: hosts these web pages and the small server behind the AI summary. On our website, not in the phone apps, it also counts visits for us: the page or app screen you opened, a few named taps counted as a total (for example that a card was shown, or that a sign-in was started or failed, with nothing you typed and not which service), the site you came from, your rough location (country and city), your kind of device and browser, and the time. It uses no cookies, it is not linked to your account, and the code it uses to tell visitors apart is thrown away after 24 hours.', 'Vercel: بتستضيف صفحات الويب دي والسيرفر الصغير اللي ورا الملخص بالذكاء الاصطناعي. وعلى موقعنا بس، مش في تطبيقات الموبايل، بتعدّ لنا الزيارات: الصفحة أو الشاشة اللي فتحتها في التطبيق، وكام ضغطة بأسماء ثابتة بتتعدّ كإجمالي (مثلًا إن كارت ظهر، أو إن تسجيل دخول بدأ أو فشل، من غير أي حاجة كتبتها ومن غير ما نعرف أنهي خدمة)، والموقع اللي جيت منه، ومكانك بالتقريب (البلد والمدينة)، ونوع جهازك والمتصفح، والوقت. مابتستخدمش ملفات كوكيز، ومش مربوطة بحسابك، والكود اللي بتفرّق بيه بين الزوار بيترمي بعد ٢٤ ساعة.'),
        p('Anthropic: the AI model, only when you use the AI summary and have agreed.', 'Anthropic: نموذج الذكاء الاصطناعي، لما تستخدم الملخص وتكون وافقت بس.'),
        p('Kashier: takes the card payment for Plus, only if you buy it. You type your card on Kashier’s own page. Ma’aya never sees or keeps your card number. Kashier handles it under its own terms and privacy policy, which we do not control.', 'Kashier: بتاخد دفع الكارت لـ Plus، لو اشتريته بس. بتكتب الكارت في صفحة Kashier نفسها. معايا مابيشوفش ولا بيحتفظ برقم كارتك. Kashier بتتعامل معاه حسب شروطها وسياسة خصوصيتها، واللي مش في إيدينا.'),
        p('Apple and Google Play: take the payment when you buy Plus inside the iPhone or Android app. They keep your payment details and we never see them. They tell our server that a purchase was made, and if it is refunded. They handle it under their own terms and privacy policies, which we do not control.', 'Apple و Google Play: بياخدوا الدفع لما تشتري Plus من جوه تطبيق آيفون أو أندرويد. هما اللي بيحتفظوا ببيانات الدفع ومابنشوفهاش. بيبلّغوا السيرفر بتاعنا إن الشراء حصل، وإنه اترد لو اترد. بيتعاملوا معاه حسب شروطهم وسياسات خصوصيتهم، واللي مش في إيدينا.'),
        p('Google: only if you press “Directions”, sign in with Google, or buy Plus in the Android app.', 'Google: لو دست «الاتجاهات» أو دخلت بحساب Google أو اشتريت Plus من تطبيق أندرويد بس.'),
        p('Apple: only if you sign in with Apple or buy Plus in the iPhone app.', 'Apple: لو دخلت بحساب Apple أو اشتريت Plus من تطبيق آيفون بس.'),
        p('OpenStreetMap servers: for the map and nearby places, as described above.', 'سيرفرات OpenStreetMap: للخريطة والأماكن القريبة زي ما اتشرح فوق.'),
        p('We do not sell your data, and there are no advertising networks or tracking tools that follow you across other apps or websites. A business that pays to be listed is marked “Paid partner”, on the Partners screen and on a card under an answer about its line of business. Opening the Partners screen or the help screen asks our own website for the current list and any new logo, and our host sees your internet address as with any web page. Showing a listing sends that business nothing about you. If you press its logo, its own website opens and sees your visit, under its own privacy rules. If you call it, it sees your call, as with any phone call.', 'مابنبيعش بياناتك، ومفيش شبكات إعلانات ولا أدوات تتبّع بتمشي وراك في تطبيقات أو مواقع تانية. النشاط اللي بيدفع عشان يتعرض مكتوب عليه «شراكة مدفوعة»، في صفحة الشركاء وفي كارت تحت إجابة عن مجال شغله. فتح صفحة الشركاء أو صفحة المساعدة بيطلب من موقعنا القايمة الحالية وأي شعار جديد، والمستضيف بيشوف عنوان الإنترنت بتاعك زي أي صفحة ويب. وعرض النشاط مابيبعتلوش أي حاجة عنك. ولو دست على شعاره هيفتح موقعه وهيشوف زيارتك، بقواعد الخصوصية بتاعته. ولو اتصلت بيه هيشوف مكالمتك زي أي مكالمة.'),
      ],
    },
    {
      id: 'keeping-deleting',
      heading: p('How long we keep it, and deleting it', 'بنحتفظ بيها لحد إمتى، وإزاي تمسحها'),
      paragraphs: [
        p('We keep your account and what you shared until you delete your account. In the app, open the person icon at the top, then “Delete my account”. This deletes your account and everything you wrote with it, including stories already published. It cannot be undone. Copies in our database provider’s backups are removed when those backups expire.', 'بنحتفظ بحسابك واللي شاركته لحد ما تمسح حسابك. من التطبيق، افتح أيقونة الشخص فوق وبعدين «امسح حسابي». ده بيمسح حسابك وكل اللي كتبته بيه، حتى الحكايات اللي اتنشرت. مفيش رجوع. النسخ اللي في النسخ الاحتياطية عند مزوّد قاعدة البيانات بتتشال لما النسخ دي تنتهي.'),
        p('If you cannot sign in, write to {email} from the address on the account and ask us to delete it. See the delete-account page.', 'لو مش قادر تدخل، اكتب لـ{email} من العنوان اللي على الحساب واطلب نمسحه. شوف صفحة مسح الحساب.'),
        p('A story that a moderator rejected, or content removed after a report, is deleted with the rest when you delete your account.', 'الحكاية اللي المشرف رفضها، أو المحتوى اللي اتشال بعد بلاغ، بيتمسح مع الباقي لما تمسح حسابك.'),
      ],
    },
    {
      id: 'your-rights',
      heading: p('Your choices', 'اختياراتك'),
      items: [
        p('See, correct or delete what we hold about you: write to {email}, or delete your account in the app.', 'تشوف أو تصحّح أو تمسح اللي عندنا عنك: اكتب لـ{email}، أو امسح حسابك من التطبيق.'),
        p('Stop sharing your location: do not press “Use my location”, or turn location off for the app in your phone settings.', 'توقف عن مشاركة موقعك: ماتدوسش «استخدم موقعي»، أو اقفل الموقع للتطبيق من إعدادات موبايلك.'),
        p('Stop the AI summary: do not agree, or take your agreement back in the Ask Ma’aya box.', 'توقف الملخص بالذكاء الاصطناعي: ماتوافقش، أو رجّع موافقتك من صندوق «اسأل معايا».'),
      ],
    },
    {
      id: 'children',
      heading: p('Children', 'الأطفال'),
      paragraphs: [p('Ma’aya is for people aged 16 and over. Do not create an account if you are younger.', 'معايا لمن هم ١٦ سنة فأكتر. ماتعملش حساب لو أصغر من كده.')],
    },
    {
      id: 'changes',
      heading: p('Changes and contact', 'التغييرات والتواصل'),
      paragraphs: [
        p('If we change this policy in a way that matters, we will say so in the app before it applies. Questions: {email}.', 'لو غيّرنا السياسة دي بشكل مهم هنقول في التطبيق قبل ما تنطبق. أي سؤال: {email}.'),
      ],
    },
  ],
};

export const terms: LegalDocument = {
  id: 'terms',
  title: p('Terms of use', 'شروط الاستخدام'),
  intro: p('By using Ma’aya you agree to these terms. {operator} runs Ma’aya.', 'باستخدامك معايا بتوافق على الشروط دي. {operator} هو اللي بيشغّل معايا.'),
  sections: [
    {
      id: 'what-it-is',
      heading: p('What Ma’aya is, and is not', 'معايا إيه، ومش إيه'),
      items: [
        p('Ma’aya is an independent guide. It is not run by, or connected to, any government body.', 'معايا دليل مستقل. مش بتديره أي جهة حكومية ومش مرتبطة بأي جهة.'),
        p('The steps are our reading of what government offices, companies and organisations have published. Each shows the date we last checked it. The publishers we read are listed in the app’s store description. Rules change. Confirm with the office or provider before you act.', 'الخطوات هي قراءتنا للي نشرته جهات حكومية وشركات ومنظمات. كل واحدة بتبيّن تاريخ آخر مراجعة. الجهات اللي بنقرا منها مكتوبة في وصف التطبيق على المتجر. القواعد بتتغيّر. اتأكد من الجهة أو مقدّم الخدمة قبل ما تتصرف.'),
        p('What people say, the stories, and the AI summary are not official and can be wrong or out of date. They are not legal, medical or financial advice.', 'اللي الناس بتقوله والحكايات والملخص بالذكاء الاصطناعي مش رسميين وممكن يكونوا غلط أو قديمين. مش نصيحة قانونية ولا طبية ولا مالية.'),
        p('Ma’aya never submits anything to a government body for you.', 'معايا مابتقدّمش أي حاجة لأي جهة حكومية بالنيابة عنك.'),
      ],
    },
    {
      id: 'your-content',
      heading: p('What you share', 'اللي بتشاركه'),
      items: [
        p('You are responsible for what you write. Write only what happened to you. Do not include ID numbers, phone numbers, emails, or the names of private people.', 'إنت مسؤول عن اللي بتكتبه. اكتب اللي حصل معاك بس. ماتحطش أرقام بطاقة أو موبايل أو إيميلات أو أسماء أشخاص عاديين.'),
        p('Do not accuse anyone of a crime or misconduct, post adverts or spam, or share anything that is abusive, hateful or false.', 'ماتتهمش حد بجريمة أو سوء سلوك، وماتنشرش إعلانات أو سبام، وماتشاركش أي حاجة فيها إساءة أو كراهية أو كذب.'),
        p('When a story is published you give us permission to show it in Ma’aya, in the way described in the privacy policy, until you delete it by deleting your account. You keep ownership of it.', 'لما الحكاية تتنشر بتديلنا إذن إننا نعرضها في معايا بالشكل المكتوب في سياسة الخصوصية، لحد ما تمسحها بمسح حسابك. ملكيتها تفضل ليك.'),
      ],
    },
    {
      id: 'moderation',
      heading: p('How we moderate', 'إزاي بنراجع'),
      items: [
        p('A person reads every story before it is shown. We may refuse a story, ask you to change it, or remove it later.', 'شخص بيقرا كل حكاية قبل ما تتعرض. ممكن نرفض حكاية أو نطلب منك تعدّلها أو نشيلها بعدين.'),
        p('Anyone signed in can report a story, a place or an AI answer with “Report”. A person reads every report. Content that breaks these terms is removed.', 'أي حد مسجّل دخول يقدر يبلّغ عن حكاية أو مكان أو إجابة ذكاء اصطناعي بـ«بلّغ». شخص بيقرا كل بلاغ. المحتوى اللي بيخالف الشروط بيتشال.'),
        p('You can also block whoever wrote a story or added a place, with “Block this person”. You stop seeing it and they are not told. Blocking anonymous writing hides that person’s anonymous writing only, so nobody can use it to find out who wrote it. Undo it on the account screen.', 'تقدر كمان تحجب اللي كتب حكاية أو ضاف مكان بـ«احجب الشخص ده». مش هتشوفه تاني ومش هيتقال له. حجب كتابة مجهولة بيخبّي كتابة الشخص المجهولة بس، عشان ماحدش يستخدمه يعرف مين اللي كتب. وترجع في كلامك من شاشة الحساب.'),
        p('We may stop an account from adding anything, or close it, if it keeps breaking these terms. A person decides this, and you can still delete your own account.', 'ممكن نمنع حساب من إضافة أي حاجة، أو نقفله، لو بيخالف الشروط باستمرار. شخص هو اللي بيقرر ده، وتقدر تمسح حسابك إنت.'),
      ],
    },
    {
      id: 'using-it',
      heading: p('Using the app', 'استخدام التطبيق'),
      items: [
        p('Places on the map come from OpenStreetMap, which anyone can edit, and from people. We do not check them. Hours and details change.', 'الأماكن على الخريطة جاية من OpenStreetMap، اللي أي حد يقدر يعدّل فيها، ومن الناس. مابنراجعهاش. المواعيد والتفاصيل بتتغيّر.'),
        p('A listing marked “Paid partner” is another business that pays to be listed. It is advertising, not a recommendation: we do not check or guarantee its service or prices. What you agree with it, and anything you pay it, is between you and that business.', 'أي حاجة مكتوب عليها «شراكة مدفوعة» هي نشاط تاني بيدفع عشان يتعرض. ده إعلان مش ترشيح: مابنفحصش خدمته ولا أسعاره ومابنضمنهاش. اللي تتفق معاه عليه، وأي فلوس تدفعها له، بينك وبينه.'),
        p('Do not try to break, overload or copy the service, or use it to collect other people’s data.', 'ماتحاولش تكسر الخدمة أو تحمّل عليها أو تنسخها أو تستخدمها عشان تجمع بيانات حد تاني.'),
        p('You can delete your account at any time. We may change or stop Ma’aya, and we will tell you in the app before a change that matters.', 'تقدر تمسح حسابك في أي وقت. ممكن نغيّر معايا أو نوقفها، وهنقولك في التطبيق قبل أي تغيير مهم.'),
      ],
    },
    {
      id: 'plus',
      heading: p('Ma’aya Plus', 'معايا Plus'),
      items: [
        p('Since 12 December 2026, on maayaapp.com the first step of each service is free, and the other steps, the fees and unlimited AI questions come with Plus. One full AI answer a day is free there too; a follow-up or a further question needs Plus or a story credit. In the Android and iPhone apps all steps stay free for now, with free AI questions each day; Plus there gives unlimited AI questions. Emergency numbers, violence at home and harassment help are free everywhere.', 'من ١٢ ديسمبر ٢٠٢٦، على maayaapp.com أول خطوة في كل خدمة مجانية، وباقي الخطوات والرسوم وأسئلة الذكاء الاصطناعي من غير حد مع Plus. وكمان فيه إجابة كاملة واحدة من الذكاء الاصطناعي مجانية كل يوم هناك؛ سؤال المتابعة أو السؤال اللي بعده محتاج Plus أو رصيد من حكاية. في تطبيقات أندرويد وآيفون كل الخطوات مجانية حاليًا، ومعاها أسئلة ذكاء اصطناعي مجانية كل يوم؛ و Plus هناك بيدّيك أسئلة ذكاء اصطناعي من غير حد. أرقام الطوارئ والمساعدة في العنف الأسري والتحرش مجانية في كل مكان.'),
        p('Plus is a pass you pay for once, in Egyptian pounds, by card on Kashier’s page: 1 month for 60 EGP or 12 months for 600 EGP. A card from another country is charged in pounds and your bank converts it. It does not renew by itself and we do not keep your card. Buying again adds time to what you have left.', 'Plus باقة بتدفعها مرة واحدة، بالجنيه المصري، بالكارت في صفحة Kashier: شهر بـ ٦٠ جنيه أو ١٢ شهر بـ ٦٠٠ جنيه. الكارت من بلد تانية بيتخصم بالجنيه وبنكك هو اللي بيحوّله. مابتتجدّدش لوحدها ومابنحتفظش بكارتك. لو اشتريت تاني، الوقت بيتضاف على اللي فاضل.'),
        p('In the Android and iPhone apps, the same two passes are bought through Google Play or the App Store, at the price the store shows you, and the store takes the payment. They do not renew by itself either, and buying again adds time to what you have left. A pass bought on the website or in either app counts for the same account.', 'في تطبيقات أندرويد وآيفون، نفس الباقتين بتتشتروا من Google Play أو App Store، بالسعر اللي المتجر بيورهولك، والمتجر هو اللي بياخد الدفع. وبرضه مابتتجدّدش لوحدها، ولو اشتريت تاني الوقت بيتضاف على اللي فاضل. والباقة اللي بتشتريها من الموقع أو من أي تطبيق بتتحسب لنفس الحساب.'),
        p('Plus starts when Kashier confirms your payment, usually within a minute. To ask for a refund or if a payment went through and Plus did not start, write to {email}. A refunded pass ends the time it gave.', 'Plus بيبدأ لما Kashier تأكّد الدفع، عادةً في أقل من دقيقة. لو عايز استرداد، أو الدفع تم وPlus ماشتغلش، اكتب لـ{email}. الباقة المستردة بتخلّص الوقت اللي كانت مدّته.'),
        p('A pass bought in an app is refunded by Apple or Google under their own rules, and we cannot refund it ourselves. If the store refunds it, the time it gave ends. If you paid in an app and Plus did not start, tap Restore purchases on your account screen, or write to {email}.', 'الباقة اللي اتشترت من تطبيق، الاسترداد بتاعها بيتم من Apple أو Google حسب قواعدهم، ومنقدرش نردّها إحنا. ولو المتجر ردّها، الوقت اللي كانت مدّته بيخلص. ولو دفعت من التطبيق و Plus ماشتغلش، دوس استرجع مشترياتي في شاشة حسابك، أو اكتب لـ{email}.'),
        p('We sometimes give a code for a few free days of Plus. A code works on maayaapp.com, once for each account, while places last, and we record which account used it. It is not money and cannot be exchanged.', 'ساعات بندّي كود لكام يوم Plus ببلاش. الكود بيشتغل على maayaapp.com، مرة واحدة لكل حساب، طول ما فيه أماكن، وبنسجّل أنهي حساب استخدمه. مش فلوس ومايتبدلش.'),
        p('Plus works for the account you bought it with. It cannot be moved to another account. If you delete your account, you lose what is left of it.', 'Plus بيشتغل على الحساب اللي اشتريته بيه ومايتنقلش لحساب تاني. لو مسحت حسابك، اللي فاضل منه بيضيع.'),
      ],
    },
    {
      id: 'extra-questions',
      heading: p('Extra AI questions from stories', 'أسئلة ذكاء اصطناعي زيادة من الحكايات'),
      items: [
        p('A person at Ma’aya decides which stories are published. When one of yours is published, you earn extra free AI questions. There is a limit on how many you can keep and on how many stories earn them each week, and each story earns them once. Where you have a free question of the day, they are used after it.', 'شخص من معايا هو اللي بيقرر أنهي حكايات تتنشر. لما حكاية من حكاياتك تتنشر، بتكسب أسئلة ذكاء اصطناعي مجانية زيادة. فيه حد للي تقدر تحتفظ بيه وللعدد اللي بيتكسب من الحكايات كل أسبوع، والحكاية الواحدة بتكسب مرة واحدة. لو ليك سؤال مجاني في اليوم، بتتستخدم بعده.'),
        p('On maayaapp.com an extra question gives you one full answer.', 'على maayaapp.com السؤال الزيادة بيديك إجابة كاملة واحدة.'),
        p('Extra questions have no cash value. They cannot be moved to another account or sold, and they may be removed if they were earned through abuse. We may change how many a story earns.', 'الأسئلة الزيادة مالهاش قيمة نقدية. مايتنقلوش لحساب تاني ولا يتباعوا، وممكن يتشالوا لو اتكسبوا بإساءة. ممكن نغيّر عدد اللي بتكسبه الحكاية.'),
      ],
    },
    {
      id: 'liability',
      heading: p('Responsibility and law', 'المسؤولية والقانون'),
      paragraphs: [
        p('Ma’aya is provided as it is. We do our best to keep the information right, but we cannot promise they are complete or current, and we are not responsible for decisions you make from them. The limits of our responsibility and the law that applies will be set out here after legal review.', 'معايا بتتقدّم زي ما هي. بنحاول نخلي المعلومات صح، لكن مانقدرش نضمن إنها كاملة أو حديثة، ومش مسؤولين عن قرارات بتاخدها منها. حدود مسؤوليتنا والقانون المنطبق هيتكتبوا هنا بعد المراجعة القانونية.'),
        p('Questions about these terms: {email}.', 'أي سؤال عن الشروط دي: {email}.'),
      ],
    },
  ],
};

export const support: LegalDocument = {
  id: 'support',
  title: p('Support', 'الدعم'),
  intro: p('Something wrong, or a question? Here is how to reach a person.', 'في حاجة غلط أو عندك سؤال؟ ده طريقك لشخص.'),
  sections: [
    {
      id: 'contact',
      heading: p('Contact', 'تواصل معانا'),
      paragraphs: [p('Write to {email}. Say what you were doing and which language and phone you use. Do not send ID numbers.', 'اكتب لـ{email}. قول كنت بتعمل إيه وبتستخدم أنهي لغة وأنهي موبايل. ماتبعتش أرقام بطاقة.')],
    },
    {
      id: 'report',
      heading: p('Report something in the app', 'بلّغ عن حاجة من التطبيق'),
      items: [
        p('Under a story, a place or an AI answer, press “Report”, pick a reason and send. You need to be signed in. A person reads every report.', 'تحت الحكاية أو المكان أو إجابة الذكاء الاصطناعي دوس «بلّغ»، اختار السبب وابعت. لازم تكون مسجّل دخول. شخص بيقرا كل بلاغ.'),
        p('A place on the map from the built-in directory or OpenStreetMap can be reported the same way, for wrong details or a phone number that should not be there. If you cannot sign in, write to us with the code shown beside it. A person checks it, and a directory listing we agree about is removed at the next update.', 'أي مكان على الخريطة من الدليل أو من OpenStreetMap ممكن تبلّغ عنه بنفس الطريقة، لو البيانات غلط أو فيه رقم مش المفروض يبقى هناك. لو مش قادر تسجّل دخول اكتبلنا بالكود اللي جنبه. شخص بيراجعه، ولو اتفقنا بنشيله من الدليل في أول تحديث.'),
        p('To stop seeing what someone posts, press “Block this person” under their story or place. Your blocked list is on the account screen, where you can undo it.', 'عشان ماتشوفش تاني اللي حد بينشره دوس «احجب الشخص ده» تحت حكايته أو مكانه. قايمة الحجب في شاشة الحساب ومنها ترجع في كلامك.'),
        p('If a story shows your private details, report it with the reason “It shows private information”, or write to us.', 'لو حكاية فيها بياناتك الخاصة بلّغ عنها بسبب «فيه معلومات خاصة»، أو اكتبلنا.'),
      ],
    },
    {
      id: 'sources',
      heading: p('Information is wrong or out of date', 'معلومة غلط أو قديمة'),
      paragraphs: [p('Each procedure shows the date we last checked it. If something has changed, tell us which procedure and what changed. We recheck regularly and hide steps whose check date has expired.', 'كل إجراء بيبيّن تاريخ آخر مراجعة. لو حاجة اتغيّرت قولنا أنهي إجراء وإيه اللي اتغيّر. بنراجع بانتظام وبنخبّي الخطوات اللي تاريخ مراجعتها خلص.')],
    },
    {
      id: 'delete',
      heading: p('Delete your account', 'امسح حسابك'),
      paragraphs: [p('In the app: person icon at the top, then “Delete my account”. Or see the delete-account page.', 'من التطبيق: أيقونة الشخص فوق وبعدين «امسح حسابي». أو شوف صفحة مسح الحساب.')],
    },
  ],
};

export const deleteAccount: LegalDocument = {
  id: 'delete-account',
  title: p('Delete your Ma’aya account', 'امسح حسابك في معايا'),
  intro: p('You can delete your account and everything you wrote at any time.', 'تقدر تمسح حسابك وكل اللي كتبته في أي وقت.'),
  sections: [
    {
      id: 'in-app',
      heading: p('In the app', 'من التطبيق'),
      items: [
        p('Open Ma’aya and sign in.', 'افتح معايا وسجّل الدخول.'),
        p('Press the person icon at the top, then “Delete my account…”.', 'دوس أيقونة الشخص فوق وبعدين «امسح حسابي…».'),
        p('Press “Yes, delete everything”. Your account is deleted straight away and you are signed out.', 'دوس «أيوه، امسح كل حاجة». حسابك بيتمسح فورًا وبتخرج.'),
      ],
    },
    {
      id: 'what-goes',
      heading: p('What is deleted', 'إيه اللي بيتمسح'),
      items: [
        p('Your account, your email and your profile.', 'حسابك وإيميلك وملفك.'),
        p('Your check-ins, ratings, confirmations, places you added, reports, and blocked list.', 'تأكيداتك وتقييماتك وتأكيداتك لأماكن غيرك والأماكن اللي ضفتها وبلاغاتك وقايمة الحجب.'),
        p('Your stories, including stories already published and stories still waiting for review.', 'حكاياتك، حتى اللي اتنشرت واللي لسه مستنية المراجعة.'),
        p('Your balance of extra AI questions, and the record of which stories paid out.', 'رصيدك من أسئلة الذكاء الاصطناعي الزيادة، وسجل الحكايات اللي اتدفع عنها.'),
        p('Copies in our database provider’s backups are removed when those backups expire. Deleting cannot be undone.', 'النسخ في النسخ الاحتياطية عند مزوّد قاعدة البيانات بتتشال لما النسخ دي تنتهي. المسح مالوش رجوع.'),
      ],
    },
    {
      id: 'by-email',
      heading: p('If you cannot sign in', 'لو مش قادر تدخل'),
      paragraphs: [p('Write to {email} from the email address on the account, with the subject “Delete my account”. We will delete it and tell you when it is done.', 'اكتب لـ{email} من الإيميل اللي على الحساب، والموضوع «امسح حسابي». هنمسحه ونقولك لما يخلص.')],
    },
    {
      id: 'on-device',
      heading: p('Data on your phone', 'البيانات على موبايلك'),
      paragraphs: [p('Your journey, audience choice and AI answer are kept on your device. Deleting your account clears them in the app. Deleting the app removes the rest.', 'مشوارك واختيار الفئة وإجابة الذكاء الاصطناعي متحفوظين على جهازك. مسح الحساب بيمسحهم من التطبيق. ومسح التطبيق بيشيل الباقي.')],
    },
  ],
};

export const LEGAL_DOCUMENTS: LegalDocument[] = [privacy, terms, support, deleteAccount];
