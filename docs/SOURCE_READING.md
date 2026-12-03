# Reading the Digital Egypt pages again

The 36 procedures in `src/lib/procedures/digital-egypt.ts` come from one page each on the Digital Egypt portal (digital.gov.eg). 26 were read on 1 December 2026 (review by 31 December 2026) and 10 on 3 December 2026 (review by 2 January 2027). The pages are drawn by script, so a plain download shows nothing: they have to be read in a browser.

## What the portal has

The portal lists about 190 services in 60 groups (ration card, civil status, vehicles and licences, notary, commercial register, social insurance, courts, electricity, health insurance, agriculture and more). Only the everyday personal ones are in the app so far. The rest (commercial register, agriculture licences, court services, charity and mosque services) are left out on purpose: they are for businesses or specialists, and every one added is one more page to re-read every month.

On 3 December the three electricity services were marked coming soon and the property tax group listed nothing. The Egypt Post services (shipment tracking, postcode) were not read.

## Pages outside the portal

`src/lib/procedures/ministries.ts` was read on 3 December 2026 (review by 2 January 2027). Open each source address in a browser and compare it with the steps and fees:

- Passports: documents and fees pages on moi.gov.eg. The fee page shows no date.
- Travel permits and residence: moi.gov.eg. The pages for each residence type did not load.
- Vehicle transfer and first licence: traffic.moi.gov.eg. The documents are held in the page as a list.
- University preferences: the user guide on tansik.digital.gov.eg.

`src/lib/procedures/other-sites.ts` was read on the same day, after these five sites were approved:

- Military travel permit and study deferment: tagned.mod.gov.eg (footer 2018).
- New landline and its fees: te.eg, the English page. Other Telecom Egypt documents show different amounts.
- Ending a water contract: hcww.com.eg.
- Degree equivalence and its fees: equ.scu.eg, the home page and the guidance page. They differ on handing documents in at the council.
- Refugee registration: help.unhcr.org/egypt, the English page.

## Looked for and not added

- No readable official page: national ID renewal, first issue and data change (the Civil Status site asks for sign-in), driving licence renewal and first licence, new water meter, gas, internet, rental contract registration, Takaful and Karama conditions, state-funded treatment, work permits for foreigners.
- Adding a site to `src/lib/sources/allowlist.ts` is a person's decision.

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
