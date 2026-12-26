# Store listing text

Paste these into Play Console and App Store Connect. `src/test/store-listing.test.ts` checks the length limits and the wording rules.

Before pasting:
- **Accounts.** The text mentions stories, ratings and blocking. They work only in a build made with the Supabase values. If you ship without them, remove the paragraph under "From people".
- **AI summary.** It works only once `ANTHROPIC_API_KEY` is set on the website. If it is not, remove the sentence about the AI summary.
- **Government information.** Both stores look closely at apps about government services. Keep the "not a government app" line and the list of sources in the full description. The app itself links to no source, so Google Play's rule that apps passing on government information show where it comes from is met only by that list. Do not remove it.

## English

### App name (30)

```text
Ma’aya: Egypt step by step
```

### Subtitle, App Store (30)

```text
Paperwork and places in Egypt
```

### Short description, Google Play (80)

```text
Egypt paperwork and nearby places, step by step. Not a government app.
```

### Promotional text, App Store (170)

```text
Know what to do before you go: steps with the date we checked them, and places around you in Greater Cairo. Arabic and English.
```

### Keywords, App Store (100)

```text
egypt,cairo,paperwork,visa,evisa,ration card,notary,license,customs,residence,pharmacy,plumber
```

### Full description (4000)

```text
Ma’aya helps you get everyday things done in Egypt, in Arabic or English.

Ma’aya is not a government app. It is not affiliated with, or endorsed by, any government body.

STEP BY STEP, IN THE APP
• Everyday procedures such as ID and civil records, passports, ration cards, health insurance, vehicles and driving, power of attorney, property papers, military service, landlines, visas, residence and customs.
• You read each one inside the app, with the date we checked it. Our sources are listed below.
• A fee or a time appears only when our source states it. When it does not, we say so.
• A procedure past its review date is hidden until someone checks it again.

ASK IN YOUR OWN WORDS
Type your question in English or Egyptian Arabic. Ma’aya finds the matching passages. If you agree, an AI summary can put them together. The summary can be wrong, is shown apart from the checked steps, and can be reported.

PLACES AROUND YOU
• Pharmacies, schools, clinics, mechanics, plumbers, electricians, kiosks, supermarkets and more.
• A built-in list for Greater Cairo from open map data. We have not checked these listings.
• Your location is used only when you press the button.

FROM PEOPLE
• Stories from people who did it, read by a person before anyone else sees them.
• Ratings and step check-ins, shown only as totals once at least 5 people have given one.
• Report anything, or block the person who posted it.

WORKS WITHOUT A CONNECTION
The guidance and your saved journey stay on your phone. Search for places online, the AI summary and sign-in need a connection.

No tracking. A business that pays to be listed is marked “Paid partner” and kept apart from the guidance. You do not need an account to read.

OFFICIAL SOURCES INCLUDE
• Digital Egypt: https://digital.gov.eg
• Ministry of Communications and Information Technology: https://mcit.gov.eg
• Egyptian Customs Authority: https://customs.gov.eg
• National Telecom Regulatory Authority, Telephony app: https://telephony.gov.eg
• Egypt e-Visa portal: https://visa2egypt.gov.eg
• Ministry of Interior: https://moi.gov.eg
• Ministry of Interior residence services: https://eres.moi.gov.eg
• Ministry of Interior passports, emigration and nationality: https://enationality.moi.gov.eg
• Ministry of Interior civil status sector: https://cso.moi.gov.eg
• Traffic Prosecution and traffic services: https://traffic.moi.gov.eg
• Cairo metro company: https://cairometro.gov.eg
• State Information Service: https://sis.gov.eg
• Public Prosecution: https://ppo.gov.eg
• University admission coordination: https://tansik.digital.gov.eg
• Ministry of Defence: tagned.mod.gov.eg seglat.mod.gov.eg
• Holding Company for Water and Wastewater: https://dsp.hcww.com.eg
• Ministries and Cabinet: mfa.gov.eg moss.gov.eg pod.mohp.gov.eg cabinet.gov.eg petroleum.gov.eg
• Office notices (photos)
• Supreme Council of Universities, equivalence: https://equ.scu.eg
• Ministry of Labour: https://labour.gov.eg
• Social insurance organisation: https://nosi.gov.eg
• Real estate publicity and notarisation sector: https://rern.gov.eg
• Egyptian Tax Authority: https://portal.eta.gov.eg
• Central Bank of Egypt: https://cbe.org.eg
• Egyptian Electricity Holding Company: https://eehc.gov.eg
• Unified electricity services platform: https://eservices.eehc.gov.eg
• Charities: resala.org egyptiancurebank.com myf-egypt.org

OTHER SOURCES
• Telecom Egypt, a company: https://te.eg
• UNHCR, the United Nations refugee agency: https://help.unhcr.org/egypt
• Automobile and Touring Club of Egypt, a club: https://atceegypt.com
• Sada El Balad, news: https://elbalad.news
• Egyptian Center for Women's Rights, an NGO: https://ecwronline.org
• Youm7, news: https://youm7.com
• El Watan, news: https://elwatannews.com
• UN Women Egypt: https://egypt.unwomen.org
• UN Women Arab States: https://arabstates.unwomen.org
• UNICEF Egypt: https://unicef.org/egypt
• UK Government, Egypt travel advice: https://gov.uk/foreign-travel-advice/egypt

Support: support@maayaapp.com
```

## العربية

### اسم التطبيق (30)

```text
معايا: خطوة بخطوة في مصر
```

### العنوان الفرعي، App Store (30)

```text
ورق وأماكن في مصر
```

### الوصف المختصر، Google Play (80)

```text
ورقك وأماكن قريبة منك في مصر، خطوة بخطوة. مش تطبيق حكومي.
```

### النص الترويجي، App Store (170)

```text
اعرف تعمل إيه قبل ما تنزل: خطوات بتاريخ مراجعتنا ليها، وأماكن حواليك في القاهرة الكبرى. بالعربي والإنجليزي.
```

### الكلمات المفتاحية، App Store (100)

```text
مصر,القاهرة,ورق,تأشيرة,فيزا,تموين,توكيل,رخصة,مرور,جمارك,إقامة,صيدلية,سباك,كهربائي
```

### الوصف الكامل (4000)

```text
معايا بيساعدك تخلّص مشاويرك اليومية في مصر، بالعربي أو الإنجليزي.

معايا مش تطبيق حكومي. مش تابع لأي جهة حكومية ولا معتمد منها.

خطوة بخطوة جوه التطبيق
• إجراءات يومية زي البطاقة والأوراق المدنية، وجواز السفر، والتموين، والتأمين الصحي، والسيارات والرخص، والتوكيلات، وأوراق العقارات، والتجنيد، والتليفون الأرضي، والتأشيرات، والإقامة، والجمارك.
• بتقرا كل إجراء جوه التطبيق، بتاريخ مراجعتنا ليه. ومصادرنا مكتوبة تحت.
• الرسوم أو المدة بتظهر لما مصدرنا يقولها بس. ولو ما قالتش بنقول كده.
• الإجراء اللي تاريخ مراجعته خلص بيتخبّى لحد ما حد يراجعه تاني.

اسأل بطريقتك
اكتب سؤالك بالعامية المصرية أو بالإنجليزي. معايا بيلاقي الفقرات المناسبة. ولو وافقت، ملخص بالذكاء الاصطناعي يجمعها. الملخص ممكن يغلط، وبيظهر منفصل عن الخطوات المتراجعة، وتقدر تبلّغ عنه.

أماكن حواليك
• صيدليات ومدارس وعيادات وميكانيكية وسباكين وكهربائية وأكشاك وسوبر ماركت وغيرها.
• قايمة جاهزة للقاهرة الكبرى من بيانات خرايط مفتوحة. إحنا ما راجعناهاش.
• موقعك بيُستخدم لما تدوس الزرار بس.

من الناس
• حكايات من ناس عملوها، وشخص بيقراها قبل ما حد تاني يشوفها.
• تقييمات وتأكيدات خطوات، بتظهر كإجمالي بس لما ٥ ناس على الأقل يشاركوا.
• بلّغ عن أي حاجة، أو احجب اللي نشرها.

شغال من غير نت
الإرشادات ومشوارك المحفوظ بيفضلوا على موبايلك. البحث عن الأماكن أونلاين والملخص وتسجيل الدخول محتاجين نت.

مفيش تتبع. والنشاط اللي بيدفع عشان يتعرض مكتوب عليه «شراكة مدفوعة» ومنفصل عن الخطوات. ومش محتاج حساب عشان تقرا.

من المصادر الرسمية
• مصر الرقمية: https://digital.gov.eg
• وزارة الاتصالات وتكنولوجيا المعلومات: https://mcit.gov.eg
• مصلحة الجمارك المصرية: https://www.customs.gov.eg
• رئاسة مجلس الوزراء: https://cabinet.gov.eg
• الجهاز القومي لتنظيم الاتصالات، تطبيق تليفوني: https://www.telephony.gov.eg
• بوابة التأشيرة الإلكترونية: https://visa2egypt.gov.eg
• وزارة الداخلية: https://moi.gov.eg
• خدمات الإقامة بوزارة الداخلية: https://eres.moi.gov.eg
• الجوازات والهجرة والجنسية بوزارة الداخلية: https://enationality.moi.gov.eg
• قطاع الأحوال المدنية بوزارة الداخلية: https://cso.moi.gov.eg
• خدمات المرور: https://traffic.moi.gov.eg
• شركة تشغيل مترو الأنفاق: https://cairometro.gov.eg
• الهيئة العامة للاستعلامات: https://sis.gov.eg
• النيابة العامة: https://www.ppo.gov.eg
• مكتب التنسيق: https://tansik.digital.gov.eg
• وزارة الدفاع: https://tagned.mod.gov.eg https://seglat.mod.gov.eg
• القابضة لمياه الشرب والصرف الصحي: https://dsp.hcww.com.eg
• وزارات: https://mfa.gov.eg https://moss.gov.eg https://pod.mohp.gov.eg https://petroleum.gov.eg
• لوحات المكاتب (صور)
• المجلس الأعلى للجامعات، المعادلات: https://equ.scu.eg
• وزارة العمل: https://www.labour.gov.eg
• الهيئة القومية للتأمين الاجتماعي: https://www.nosi.gov.eg
• قطاع الشهر العقاري والتوثيق: https://rern.gov.eg
• مصلحة الضرائب المصرية: https://portal.eta.gov.eg
• البنك المركزي المصري: https://www.cbe.org.eg
• الشركة القابضة لكهرباء مصر: https://eehc.gov.eg
• المنصة الموحدة لخدمات الكهرباء: https://eservices.eehc.gov.eg
• مؤسسات أهلية: resala.org egyptiancurebank.com myf-egypt.org

مصادر تانية
• المصرية للاتصالات، شركة: https://te.eg
• المفوضية السامية للأمم المتحدة لشؤون اللاجئين: https://help.unhcr.org/egypt
• نادي السيارات والرحلات المصري، نادي: https://atceegypt.com
• صدى البلد، موقع إخباري: https://www.elbalad.news
• المركز المصري لحقوق المرأة، منظمة أهلية: https://ecwronline.org
• اليوم السابع، موقع إخباري: https://www.youm7.com
• الوطن، موقع إخباري: https://www.elwatannews.com
• هيئة الأمم المتحدة للمرأة في مصر: https://egypt.unwomen.org
• هيئة الأمم المتحدة للمرأة، الدول العربية: https://arabstates.unwomen.org
• يونيسف مصر: https://www.unicef.org/egypt
• الحكومة البريطانية، نصايح السفر لمصر: https://www.gov.uk/foreign-travel-advice/egypt

الدعم: support@maayaapp.com
```

## Other fields

| Field | Value |
|---|---|
| Category | Google Play: Tools. App Store: Utilities (secondary: Travel). Not "News" and nothing that suggests a government body |
| Privacy policy URL | `https://maayaapp.com/privacy` |
| Support URL | `https://maayaapp.com/support` |
| Account deletion URL (Play) | `https://maayaapp.com/delete-account` |
| Marketing URL | `https://maayaapp.com` |
| Contact email | `support@maayaapp.com` |
| Developer name | `MJOAT` |
| Contains ads | Yes: the Paid partner listing behind the Partners button, and a card flagged Paid partner under an answer or a service's steps when the business's topic fits. Google’s help page, read 5 December 2026, counts native ads, and says the label is not meant to cover paid product placement. A paid listing card is closest to a native ad, so declare it |
| App Store age rating: Advertising | Yes. Apple’s definition, read 5 December 2026, is paid promotion of products or services in the app, native formats included. Apple lists it from the 4+ rating up |

## Notes for the reviewer

```text
Ma’aya is an independent guide, not a government app. Every procedure shows the date it was checked. The sources are listed in the app description.

No account is needed to read. To try the community features, sign in with the review account given below.
Reporting: "Report" under a story, a place or an AI answer.
Blocking: "Block this person" under a story or an added place. Undo it on the account screen (person icon, "Blocked people").
Moderation: a person reads every story before it is shown, and every report.
Account deletion: person icon, "Delete my account".
Location: approximate only, asked when "Use my location" is pressed.
AI: permission is asked before a question is sent.
```

Add the review account's sign-in details in the store's own field, not in this file. Sign-in is by email link or Apple or Google, so give the reviewer an account they can open.

## Pictures

`store/screenshots/` holds phone screenshots (Google Play at 1080×1920, App Store 6.9" at 1320×2868), in English and Arabic, and `store/feature-graphic.jpg` (1024×500) for Google Play. They were taken from the static app build in desktop Chrome at phone size, **not on a phone**, so the status bar is absent and fonts may differ slightly. Replace them with device screenshots when you have a phone build you are happy with. Make them again with:

```powershell
node scripts/store-screenshots.mjs
```
