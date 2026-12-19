# Reading the Digital Egypt pages again

The 36 procedures in `src/knowledge/procedures/digital-egypt.ts` come from one page each on the Digital Egypt portal (digital.gov.eg). 26 were first read on 1 December 2026 and 10 on 3 December 2026. The pages are drawn by script, so a plain download shows nothing: they have to be read in a browser.

## Read again on 6 December 2026

All 36 pages, and the three more portal pages in `src/knowledge/procedures/catalog.ts` (replace and activate a ration card, the emergency numbers box), were opened in a browser and compared with the steps. They are now dated 6 December 2026, review by 5 January 2027.

- The comparison was a script plus a person’s reading: each page still exists and is not marked coming soon; every required document in the app is on the page; the number of terms, and every number in them (72 hours, three working days, 2030 CC, age 21, April 1962, law 2 of 2018), match. The terms of the 7 pages flagged by the script and of 29 more were read in full against the steps.
- One page differs from the app’s record: “Pay vehicle fines, get a clearance certificate or appeal” (`vehicle-fines-pay`) was recorded with no terms. On 6 December it showed the same three delivery terms as the driving-licence fines page and a box to accept them. The procedure now says so.
- The terms of a few pages are longer than the app’s steps (the citizen data form lists 11 terms, the app keeps the ones that affect what a person does). That was already so.
- **Not yet read again, and still due:** by **31 December 2026** the e-visa portal (visa2egypt.gov.eg), the two customs pages (customs.gov.eg) and the residence explore page (eres.moi.gov.eg); by **2 January 2027** the MCIT news page, `ministries.ts` and `other-sites.ts`. A procedure past its review date is hidden, and the pages are inside the app, so a changed date reaches people only in a new app release.

## Lost documents, read on 7 December 2026

A tester said a lost passport, ID or driving licence must be reported at a police station. For Egyptians the ministry says otherwise, and the app had missed it:

- Passport lost in Egypt: report it at the passports section; a police station report is not asked for (the “lost passport” section of moi.gov.eg/passports/home/getpassport/1).
- Driving and vehicle licence applied for online: agreeing to the replacement takes the place of the police report (the lost-licence terms on traffic.moi.gov.eg). Lost number plates are reported to the police or traffic.
- National ID: no readable official page says either way, so the app says nothing about a report.
- Foreigners: nothing in the app covers a lost foreign passport or licence. No approved source was read.

## What the portal has

The portal lists about 190 services in 60 groups (ration card, civil status, vehicles and licences, notary, commercial register, social insurance, courts, electricity, health insurance, agriculture and more). Only the everyday personal ones are in the app so far. The rest (commercial register, agriculture licences, court services, charity and mosque services) are left out on purpose: they are for businesses or specialists, and every one added is one more page to re-read every month.

On 3 December the three electricity services were marked coming soon and the property tax group listed nothing. The Egypt Post services (shipment tracking, postcode) were not read.

## Pages outside the portal

`src/knowledge/procedures/ministries.ts` was read on 3 December 2026 (review by 2 January 2027). Open each source address in a browser and compare it with the steps and fees:

- Passports: documents and fees pages on moi.gov.eg. The fee page shows no date.
- Travel permits and residence: moi.gov.eg. The pages for each residence type did not load.
- Vehicle transfer and first licence: traffic.moi.gov.eg. The documents are held in the page as a list.
- University preferences: the user guide on tansik.digital.gov.eg.

`src/knowledge/procedures/other-sites.ts` was read on the same day, after these five sites were approved:

- Military travel permit and study deferment: tagned.mod.gov.eg (footer 2018).
- New landline and its fees: te.eg, the English page. Other Telecom Egypt documents show different amounts.
- Ending a water contract: hcww.com.eg.
- Degree equivalence and its fees: equ.scu.eg, the home page and the guidance page. They differ on handing documents in at the council.
- Refugee registration: help.unhcr.org/egypt, the English page.

## Looked for and not added

- No readable official page: national ID renewal, first issue and data change (the Civil Status site asks for sign-in), new water meter, gas, rental contract registration, Takaful and Karama conditions, state-funded treatment. (Driving licences, home internet and work permits for foreigners were found on 10 December 2026, below.)
- Documents for residence (tourist residence and the one-year types), looked for on 11 December 2026 after a user asked. Not found on a readable trusted page:
  - moi.gov.eg/passports/accommodation (the Passports, Emigration and Nationality administration, Abbasiya): each residence type has a page, `/index/2` to `/index/10`, but its text is drawn by script, so read it in a browser (a plain download shows only the general instructions). Tourist residence (`/index/6`) is one line: up to a year on renewal, for tourism, a visit or treatment. Non-tourist temporary residence (`/index/5`) names one document, the enrolment certificate for students, and three more groups who qualify; these were added to "Kinds of residence" on 11 December 2026. No page lists the documents for tourist residence or the fees.
  - digital.gov.eg: none of its 192 services is about residence for foreigners.
  - No Internet Archive copy of the egypt.gov.eg service page (ID 945). Facebook post search finds only law offices, not the ministry.
  - emoves.moi.gov.eg asks for sign-in. The Cairo passport sections page (`/Passports/Home/CairoGovernmentDepartments`) is empty.
  - eres.moi.gov.eg: explains booking an appointment only.
  - moi.gov.eg/home/directoryservices: no residence service.
  - visa2egypt.gov.eg: e-Visa only.
  - egypt.gov.eg has a foreigners section with a service "طلب الترخيص بالإقامة للأجانب" (ID 945), but its certificate had expired that day, so it could not be read. It is not on the trusted list.
  - Law-firm articles (Mondaq, Sadany Khalifa, November 2022) list a passport with two copies, a lease certified at the real estate registry, a recent electricity bill and, for some nationalities, an embassy letter. They are not official and may be out of date, so none of this was added.
- Adding a site to `src/knowledge/sources/allowlist.ts` is a person's decision.

## Find which pages changed

`npm run sources:check` opens every official page the steps cite (63 on 9 December 2026), in a headless browser, and compares its text with the copy saved in `data/source-snapshots.json`. Read only the pages it reports as changed, not all of them.

- Run it on your own computer. The portal's bot protection may block cloud machines. The first time on a new computer, run `npx playwright install chromium`.
- `CHANGED` pages are listed with the lines removed (`-`) and added (`+`). Open the page, decide if a step, fee or document in the app is now wrong, fix it, set `checkedAt` and `reviewBy` yourself, then run `npm run sources:check -- --accept` to save the new text as the reference.
- A page it could not read (timeout, or an empty page where the portal's script did not run) is listed by name. That is never a pass: read that page by hand.
- `--only text` checks just the pages whose address contains that text.
- It never changes a procedure, a check date or a review-by day. It also cannot say what a change means: a changed menu or a new sentence shows up the same as a new fee.
- The first saved copy (9 December 2026) is marked `baseline`: it is what the pages said that day, not a person's reading. A change against a baseline is flagged as such.
- It reads the text of the page, including answers folded away in an accordion, and reads each page twice, keeping the lines both visits show, so a menu that loads on one visit and not the next is not reported.
- Pages behind a bot check (UNHCR's help site) come back as `blocked by a bot check` and are listed as not read. Those five pages have to be read by a person in a browser: the checker will always list them, and exits with an error for that reason.
- Lines that move on their own (a bare number, a clock, a visitor counter) and the list of similar services at the end of a portal page are left out, so they do not raise false alarms. Two full runs in a row on 9 December gave 63 unchanged.

## UNHCR Egypt, read on 9 December 2026

Five pages of `help.unhcr.org/egypt` were read in the Browser pane of a working session, with the collapsed answers included: registration, information for Sudanese nationals and its three tool pages, and residence permit in Egypt. Two services were added from them in `src/knowledge/procedures/other-sites.ts` (`sudanese-unhcr-appointment`, `asylum-residence-permit`), reviewed by **8 January 2027**. None of the pages shows a date, and UNHCR changes them often (the residence page announces appointment rescheduling from 31 October 2026).

- The online appointment tool is only for Sudanese nationals in Egypt who arrived after April 2024, are 18 or older, and want a first registration. The app says so, and tells everyone else to use the Infoline or an office.
- UNHCR's own pages disagree, and the app states neither side: the Infoline number (0231330000 and 0227390400), whether an appointment can be cancelled once issued, whether the residence permit is issued only at Abbasiya or also at branch offices, and what the fee of "EGP 155 – EGP 85" means.
- Not covered: the Ministry of Interior's own rules for asylum-based residence. No current official page was read. A search summary says the Ministry extended asylum-based permits from six months to one year in April 2025, from UNHCR news. It was not read and is not in the app.
- Re-read these five pages by 8 January 2027 (UNHCR may change a number or a date without notice).

## Gaps from the 91-question test, read on 10 December 2026

Ten services were added in `src/knowledge/procedures/more-topics.ts`, reviewed by **9 January 2027**, all from sites already on the trusted list. None of the pages shows a date.

- Driving licence, new and renewal (`driving-licence-new`, `driving-licence-renew`, Egyptians and expats): the traffic portal's questions and answers (traffic.moi.gov.eg/Arabic/Pages/FAQ.aspx), which quote the traffic law and its regulations. Footer 2019. No fee amounts.
- Tourist residence to stay longer (`tourist-stay-extension`, tourists) and the residence types (`residence-types`, expats): the residence menu of moi.gov.eg/passports/accommodation/index/1. Each section opens from the menu on the same address, so `npm run sources:check` sees only the general instructions: read the sections by hand.
- Work permit for a foreigner (`foreigner-work-permit`, expats): the Ministry of Labour's employers' page on employment, tab "ترخيص عمل الأجانب", with the yearly fees of decree 146 of 2019 (the first three years and the exemption fee are in the app).
- Commercial register (`commercial-register-individual`, `commercial-register-renew`, `trade-name-reservation`, Egyptians): four Digital Egypt pages (طلب-قيد-أفراد, طلب-قيد-أفراد-بنظام-البيومتري, طلب-تجديد-سجل-تجاري, طلب-حجز-اسم-تجاري).
- Mobile line and home internet (`mobile-line-new` for all audiences, `home-internet-new` for Egyptians and expats): Telecom Egypt's questions and answers on mobile lines, eKYC and home internet. They cover WE only.
- Not found on a readable trusted site, so not added: national ID renewal or address change (cso.moi.gov.eg asks for sign-in), driving on a foreign or international licence, how much cash a traveller may carry (not on the customs passenger pages), final property registration at the real estate registry (the portal only issues copies and certificates), the electricity bill (portal services still "coming soon"), a bank account for a foreigner, and the tax card. The search treats national ID renewal, foreign licences, cash and bank accounts as unserved ideas (`src/features/search/concepts.ts`), so they get "not covered" instead of a neighbouring service.

## Five sites added to the trusted list, read on 10 December 2026

The founder added five sites to `src/knowledge/sources/allowlist.ts` on 10 December 2026 for topics no trusted site covered. Each source was read the same day; the services are in `src/knowledge/procedures/added-sites.ts` (review by 9 January 2027).

- rern.gov.eg (real estate publicity and notarisation, Ministry of Justice): form 2 (registering a deal on an already registered title) and form 1 (ownership by possession). The pages are drawn by script, so read them in a browser; `sources:check` sees only the empty shell. Fee paid up front: 3,900 pounds, settled later.
- portal.eta.gov.eg (Tax Authority): the services guide, second edition, August 2025, a 257-page PDF. The tax card is section 1/1 (printed pages 11 to 13); the simpler registration for a tax number only is section 1/2. Read with `pdftotext -enc UTF-8`.
- cbe.org.eg (Central Bank): the executive regulations of the anti-money-laundering law as amended in 2023, a PDF, article 14 (cash in and out of Egypt). The site's firewall refuses some automated readers; a browser user agent works.
- eehc.gov.eg (Electricity Holding Company): the documents for a new connection. Bill payment is only a payment window with no written steps, and the prepaid card steps are only in a picture that names a company's app, so neither was added.
- atceegypt.com (Automobile and Touring Club of Egypt, a club, not a ministry): the international driving permit. It says nothing about driving in Egypt on a foreign licence.

Added later the same day, in the same file:
- cso.moi.gov.eg (civil status sector, under the already trusted moi.gov.eg): the front page and the questions page (`/questions`) now open without sign-in; only the e-services need it. National ID validity and renewal, changing a detail, when a new photo is needed, online payment and delivery. The text is drawn by script, so read it in a browser. It lists no documents or fees for renewal.
- cbe.org.eg: the anti-money-laundering unit's customer due diligence procedures for banks, September 2026 edition (42-page PDF), table 2 and section 4: the ID documents for Egyptians and foreigners, visa details, proof of address or work. The site's firewall refuses automated downloads; do not get round it. The founder downloaded the PDF in a browser and it was read with `pdftotext -enc UTF-8`.

- eehc.gov.eg and eservices.eehc.gov.eg (Electricity Holding Company): the questions page (meter readings, why bills rise, meter kinds, 121) and the unified platform's recharge and payment services group (drawn by script; read in a browser). Service `electricity-bill`.
- nosi.gov.eg (already trusted), four service pages: insuring a private sector worker, a worker joining a private employer, the worker's own notice on joining, and a foreign worker joining. Service `new-job-insurance`: Form 1 within two weeks by the employer, the papers that go with it (including Form 111 medical fitness and Forms 3, 4 and 5), the worker's own notice within three months, and foreign workers within three months. A new search idea `new-job` makes "new hire", «اتعينت», «ورق التعيين» and similar bring up the criminal record certificate, the work registration certificate, Form 6 and this service together. The word "Egypt" is now ignored in English searches: every service is in Egypt, and a title that named it was outranking the customs services for "can I bring a laptop into Egypt".

- elbalad.news (Sada El Balad, a news site, added by the founder on 10 December 2026): "Form 111 online: the price and where to buy it", 29 September 2026. Service `medical-form-111`: 50 pounds for the blank form, where it is sold, the employer's stamp, booking on 19806 or 105, and what to bring. Chosen because the Health Insurance Organization's site (hio.gov.eg, certificate for a different address) and the government services portal (egypt.gov.eg, expired certificate) could not be opened securely, and it matched what the founder knows. The exam's own cost is not established: news sites disagree.

## Violence at home and sexual harassment, read on 11 December 2026

The National Council for Women's site (ncw.gov.eg) has an expired certificate, so its complaints office is described from UN Women. The founder added unwomen.org, sis.gov.eg and unicef.org on 11 December 2026 and declined unfpa.org.

- moi.gov.eg, public service numbers: 122 emergency police, 108 information technology crimes.
- egypt.unwomen.org, "In the words of Nancy Mohamed" (10 December 2024): the Women's Complaints Office, 15115, WhatsApp 01007525600, the council's website and branches, legal and psychological support, referral to the Public Prosecution, the Ministry of Interior or the Ministry of Justice, volunteer lawyers, and why reporting early matters.
- arabstates.unwomen.org, mapping of laws and services (March 2022): Penal Code articles 306 bis (a) and (b) and their June 2021 amendment.
- sis.gov.eg, Studies in Human Rights issue 13 (April 2024): Law 177 of 2020 on the victim's confidentiality, when the harassment penalty doubles, and the units for violence against women.
- unicef.org/egypt, bullying: the Child Helpline 16000.

Services `domestic-violence-help` and `harassment-help`, for all three audiences, each starting with 122.

Added later on 11 December 2026, from trusted hosts only:
- egypt.unwomen.org, "Beyond the provision of emergency safe accommodation" (22 December 2021): what the Ministry of Social Solidarity's shelters offer, and that since 2020 foreign women, trafficking survivors and women with disabilities may stay at least six months with their children.
- sis.gov.eg, news of 25 October 2025: the ministry said 13 shelters serve survivors of domestic violence.
- unwomen.org, Egypt's Beijing+25 progress report (2014 to March 2019): public hospitals' care for women who faced violence, including forensic evidence after sexual assault; harassment cases hosted in the women's centres since Resolution 245 of 2014; anti-harassment units in public universities.
- moss.gov.eg's shelter service page now returns "not found", and its hotline list does not say clearly which line is for women, so no ministry number is given.

Police report steps, added later on 11 December 2026:
- No official page gives them. The founder asked for the steps most of the web agrees on, and added ppo.gov.eg to the trusted list.
- Read: Sada El Balad 3432521 (20 August 2018, a women's rights organisation's 8 steps), 3693366 (9 February 2019) and 7202588 (2 December 2026); Youm7 5748455 (2 May 2022, the same 8 steps); El Watan 8184001 (2 December 2025, the Ministry of Youth and Sports legal bulletin); Al-Ahram 5918684 (9 January 2026, the same steps as Sada El Balad 2019).
- Used, because three or more of them give it: go to the police station (for the area where it happened) with proof of identity; say what happened and sign your statement; witnesses and evidence; take the report number; the report goes to the Public Prosecution, which hears the victim, the witnesses and the accused. Cited from the Sada El Balad reports only, since that host was already trusted.
- Left out, because only one report gives it or it is unsafe advice: trying to catch the harasser, the station's daily log and record numbers, administrative versus misdemeanour numbers, and matching the statement to a medical report.
- ppo.gov.eg citizen services: the Public Prosecution takes complaints online after signing in with a Digital Egypt identity.

What a foreign woman brings, added later on 11 December 2026:
- No Egyptian official page says. The founder added gov.uk: the UK government's Egypt travel advice (safety and security) says police check ID and ask for your passport and visa (or a copy), that crimes are reported to the tourist police on 126, and that a crime not reported before leaving Egypt is hard to prosecute later.
- The Ministry of Interior's list of public numbers does not include 126.

Hours of 15115, added later on 11 December 2026:
- ncw.gov.eg still fails its certificate check. Read: Sada El Balad 5058739 (25 November 2021), El Watan 7727919 (10 December 2024) and 8233449 (26 February 2026), Masrawy (11 September 2024, quoting the council): all say every day from 9 a.m. to 9 p.m. Ahram Online 465675 (2022) says 24 hours a day. A UNODC interview with the office's head gives no hours.
- Used: 9 a.m. to 9 p.m. every day, as most agree, cited from Sada El Balad (trusted). The step adds: outside those hours, call 122 if in danger.

Not established: how to apply for a shelter and where they are, which hospital to go to and how to get a written medical report, today's penalties, and whether the 15115 hours change on holidays.

## Opening hours, read on 11 December 2026

The founder asked for the hours of every place a service sends people to. Rule: an official page where there is one; otherwise what most news reports agree on, credited to a trusted news site. The founder added youm7.com and elwatannews.com. Hours live in `src/knowledge/procedures/hours.ts`, one entry per place.

Traffic units (driving-licence-new, driving-licence-renew, vehicle-first-licence, vehicle-licence-lost, vehicle-licence-renew, vehicle-ownership-transfer):
- No official page gives hours (traffic.moi.gov.eg has none).
- Read: Youm7 6555931 (25 April 2024): 8 a.m. to 4 p.m.; Al-Eqaria 213186 (10 July 2024): 8 to 3 and an evening shift 4 to 8, Saturday to Thursday, some units 10 to 10; El Watan 6362536 (28 November 2022): morning and evening shifts, closed Friday and public holidays, citing the Ministry of Interior; Masr Times 596182 (26 September 2025): 9 to 5, Saturday to Thursday; Sada El Balad 6490461 (21 February 2025): Ramadan 9 to 2, Saturday to Thursday.
- Used: closed on Friday and public holidays, a morning shift and often an evening one, times differ by unit (El Watan); Ramadan 2025 9 to 2 (Sada El Balad). The times themselves disagree, so none is given.
- Not a traffic unit, so left alone: the online services (fines, data check, lost driving licence) and the car sale contract and power of attorney, which go to a notary office.

Passports, emigration and nationality administration (passport-new, passport-replacement, residence-apply, residence-permit-appointment, residence-types, tourist-stay-extension, asylum-residence-permit):
- Official: enationality.moi.gov.eg/home/branches gives the administration's working hours in Abbasiya: Saturday to Thursday, 8 a.m. to 2:30 p.m.; closed Friday and public holidays. It serves citizens and foreigners. It does not give each branch's hours.
- News reports (El Watan 6751045, Youm7 2017 and 2024) speak of evening shifts at some offices (Abbasiya, Nasr City, Giza, Alexandria) and of Ramadan hours; they are older and disagree, so they are not used. The step says a branch may keep other hours.
- sudanese-unhcr-appointment goes to UNHCR, not the passports administration, and already gives UNHCR's hours.

Notary offices (notary-appointment, pension-poa, travel-declaration-son, travel-declaration-wife, vehicle-sale-contract, vehicle-sale-poa):
- No official page found. Read: El Watan 7155019 (18 February 2024): Saturday to Thursday, morning 9 to 2, evening 5 to 9 at some offices; Youm7 6963905 (24 April 2025): morning 9 to 4:30, an evening shift, and some documentation branches on Friday 1 to 9; Masr Times 458407 (16 November 2024): every day but Friday, 9 to 4; Matn News 315533 (29 November 2026): Saturday to Thursday, 9 to 4, evening 5 to 9 at some offices; Youm7 7364935 (3 April 2026): notary offices were left out of the Sunday remote-work rule.
- Used: Saturday to Thursday from 9 a.m., the morning end differs (2 to 4:30), some offices open 5 to 9 p.m., closed Friday (El Watan). Friday branches come from one report only, so are not used. registered-contract-copy is online and is left alone.

Social insurance offices (new-job-insurance, social-insurance-end-notice):
- No official page found on nosi.gov.eg. Read: El Watan 7138198 (10 February 2024): 8 a.m. to 3 p.m., closed Friday and Saturday; Al-Dostor 5203065 (4 September 2025): Sunday to Thursday 8 to 3, some busy offices until 4; El Mogaz 797722 (17 October 2024): 8 to 3, requests taken until noon; an El Watan report quoted in search says 8 to 2.
- Used: Sunday to Thursday, 8 a.m. to 3 p.m., closed Friday, Saturday and public holidays (El Watan).

Labour offices (employment-registration, foreigner-work-permit):
- No official page found. Read: Sada El Balad 6698379 (15 September 2025): Sunday to Thursday, 9 a.m. to 2 p.m., closed Friday and Saturday; the same hours in Al-Mawq3, Shof News and Zaaed News (2024 to 2025).
- Used: as Sada El Balad gives them.

Phone and internet shops (mobile-line-new, home-internet-new):
- The telecom regulator's winter instruction, read in El Watan 8386387 (29 October 2026) and Sada El Balad 7166002 (3 November 2026): Saturday to Wednesday 9 a.m. to 10 p.m., Thursday 9 a.m. to 11 p.m., Friday 2 to 11 p.m.; shops in malls, clubs and universities keep those places' hours. The regulator's own page was not found. Summer hours differ (Youm7, April 2026) and must be updated when summer time starts.

Bank branches (bank-account-open):
- El Watan 8251574 (24 March 2026): the Central Bank says branches receive the public 8:30 a.m. to 3 p.m.; Youm7 7433614 (31 May 2026) gives the same hours. El Watan 8255506 (30 March 2026): National Bank of Egypt and Banque Misr receive customers Sunday to Thursday (8 to 4 on their sites). Youm7 (July 2025) says some branches stay open until 5 p.m. Ramadan hours differ.
- Used: 8:30 to 3, and Sunday to Thursday for those two banks only.

Universal health insurance offices (health-insurance-family):
- The authority's own notice (uhia.gov.eg, 24 March 2026; host not on the allowlist), and the same notice in El Watan 8249320 and Youm7 7347556 (19 March 2026): after the Eid holiday the offices went back to a morning and an evening shift, 8 a.m. to 8 p.m.; some units close at 6 or 3. Youm7 7365058 (3 April 2026): offices serve fully on Sundays, 8 a.m. to 3 p.m., during the Sunday remote-work rule. Working days are not given.
- Used: 8 a.m. to 8 p.m., some units earlier (El Watan).

Left without hours, no regular hours found: the old health insurance offices (only holiday notices; hio.gov.eg failed its certificate check; medical-form-111), the degree equivalence office (degree-equivalence), electricity customer centres (hours differ by company and season; electricity-bill is online anyway), the university military liaison office (military-study-deferment). Online services are left alone: commercial-register-individual, trade-name-reservation, registered-contract-copy, the fines, data and lost-licence services.

Still not covered: driving in Egypt on a foreign or international licence (the traffic portal's "international driving licence" page shows "no data to show"; only expat guides answer, and they disagree on 3 or 6 months), and each bank's account types and fees. The search keeps these as unserved ideas in `src/features/search/concepts.ts`.

## Read the pages

1. Open `https://digital.gov.eg/categories` in a browser and wait for the list.
2. Open the developer console and paste this. It opens every service page in a hidden frame and keeps the text:

```js
const tabs = [...document.querySelectorAll('button')].filter(b => !['تسجيل الدخول', 'المزيد'].includes(b.textContent.trim()));
const links = new Map();
for (const b of tabs) {
  b.click(); await new Promise(r => setTimeout(r, 500));
  for (const a of document.querySelectorAll('a[href*="/categories/terms/"]')) {
    const soon = /تأتيكم قريبا/.test(a.parentElement?.textContent || '');
    if (!soon) links.set(decodeURIComponent(a.getAttribute('href')), true);
  }
}
window.pages = {};
const todo = [...links.keys()]; let i = 0;
async function worker() {
  while (i < todo.length) {
    const href = todo[i++];
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-9999px;width:900px;height:900px';
    f.src = href; document.body.appendChild(f);
    for (let k = 0; k < 20; k++) {
      await new Promise(r => setTimeout(r, 500));
      const t = f.contentDocument?.body?.innerText || '';
      if (t.includes('وصف الخدمة')) { window.pages[href] = t; break; }
    }
    f.remove();
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
console.log(Object.keys(window.pages).length, 'pages');
```

3. Read one page: `copy(window.pages['/categories/terms/تجديد-رخصة-مركبة'])`. The part that matters is between "وصف الخدمة" (description) and "خدمات مشابهة" (similar services).

## Compare

For each procedure: the description, the terms (شروط و أحكام الخدمة) and the documents (المستندات المطلوبة) must still match the steps. A page that now states a fee, a time or a document list changes the procedure: add it as a fee or step, and take it out of `notEstablished`. A page that has gone, or a service marked "تأتيكم قريبا" (coming soon), means the procedure comes out.

Pages that read as copied from another service (the ration inquiry's document list, the vehicle sale contract's mention of motorcycles) are noted in the procedure. If the portal fixes them, update it.

Then set `CHECKED` and `REVIEW_BY` at the top of the file and follow the steps in `docs/OPERATIONS.md`.

## Phones brought from abroad, read on 11 December 2026

A Facebook comment said someone tried for weeks to register a phone and pay its tax and found no way. The app had only the customs allowance. `src/knowledge/procedures/phones.ts` adds the service from two sources:

- The joint notice of the Customs Authority and the telecom regulator, 20 January 2026 (customs.gov.eg/Home/NewsDetail/161): the one-phone exemption for passengers ended at noon on 21 January 2026; Egyptians abroad and tourists stay exempt for 90 days; payment in the Telephony app, by bank or e-wallet, within 90 days of first use; no charge on phones exempted before; registration at customs cancelled.
- The questions on the Telephony app site (telephony.gov.eg), added to the trusted list on 11 December 2026: the steps in the app (enter the IMEI, the fee shows, pay by card or e-wallet, or take a payment code and pay cash at an approved collection company), tourists on a foreign SIM pay nothing, a stopped phone works again as soon as it is paid, the hotline and WhatsApp numbers. The notice lists the last WhatsApp number as 01501592162 and the site as 01501592166: the app gives the site's.
- Left out: the fee. News reports give 36.8%, 37.5% and 38.5% of the phone's value; no official page read states it, and the app shows the amount for each phone. Instalments: the notice says they will come; news says they started in April 2026 through consumer finance companies, which no official page read confirms.
- Review by 10 January 2027.

## Sources re-checked, 17 December 2026

- 206 sources renewed (`renewals.ts`). Government pages with no price: due 14 February, 28 February or 14 March 2027. News, prices and everyone else: due 10, 13 or 16 January. Each page was the same as its saved copy with its numbers found on it, or read again against every claim that cites it.
- Claims cut back to what their page says: notary morning hours, traffic-unit hours (and Ramadan), the foreigners' marriage office address, the marriage-document papers, the guardian in an Egyptian marriage, khula, survivors' pension, owners' proof of residence, gas instalments, visa extension, school admission for non-Egyptians, state-funded treatment, the credit report, dual nationals and military service, the 15115 hours, one charity phone number, and the electricity company's 121.
- Not renewed: the two Central Bank PDFs (the site refuses automated reading; download and read them by hand), the disability exam page (expired certificate), and the two office notices that exist only as photographs.
- The checker does not see everything. On `moi.gov.eg`, residence sections load on a click and nationality sections have their own addresses (`.../nationality/index2/1` to `7`). The Cairo Metro prices are pictures of tables. Open these by hand when they are due.
