# Partners

Partners live in the `partners` table in Supabase. The website serves the listings that are live today at `/partners/list.json`, and the website and the store apps read it from there. **Adding, changing or removing a partner needs no deploy and no app release:** change the row in the Supabase dashboard and it shows within a few minutes. If the database cannot be read, the app shows the copy built into it (`src/features/partners/built-list.json`), which is empty since 19 December 2026: nobody is built in.

The table is made by the migration `supabase/migrations/20261212000000_partners.sql`, run once in the Supabase SQL editor. It also added Ankhora, the partner listed before, and the `partner-logos` storage bucket. Ankhora was taken off on 19 December 2026 (not a licensed, certified business): its row stays in the table with `active` set to `false`, so it never shows. Run `update public.partners set active = false where id = 'ankhora';` in the Supabase SQL editor if the row is still live.

## Before listing a business

- It has agreed to be listed, and to the use of its logo.
- It pays for the listing, or it is a free trial. **A paying business’s card says “Paid partner”.** A free trial listing must set `"pilot": true` in its entry: the card then says “Pilot partner” (شريك تجريبي) and never “Paid”. When the trial ends, either remove the entry or delete `pilot` once the business pays. An entry whose `pilot` is neither `true` nor `false` is dropped.
- Check its licence where the trade needs one, and note the number and the date seen in `docs/LEGAL_REVIEW.md`. The app still claims no licence.
- Invoice it as the accountant advised.
- Write the offer from what the business told us. Claim no licence or quality without proof.

## Add or change one

1. Upload the logo in the dashboard: **Storage → partner-logos → Upload** (`.svg`, `.png`, `.webp` or `.jpg`, up to 500 KB; lower-case letters, digits and hyphens in the name). **A changed logo needs a new file name**, or phones keep showing the old one for a day.
2. Add a row in **Table editor → partners**:

   | Column | Rule |
   |---|---|
   | `id` | unique; lower-case letters, digits, hyphens |
   | `name` | up to 60 characters |
   | `offer_en`, `offer_ar` | both needed, up to 400 characters each |
   | `phone` | digits and spaces, may start with `+` |
   | `website` | starts with `https://` |
   | `logo_path` | `/partners/logos/<file name>` |
   | `logo_width`, `logo_height` | the file's own size in whole numbers, up to 2000 |
   | `pilot` | `true` for a free trial listing, otherwise `false` |
   | `topics` | where the card shows besides the Partners screen, as a list such as `{tours}` or `{translation,notary-appointment}`: a word topic (below) or a service id (for example `notary-appointment`, `egypt-e-visa`). Not a whole catalogue topic such as `visiting`: that one is passports and residence as much as trips, so it matches nothing. Empty: the Partners screen only. |
   | `starts_on`, `ends_on` | the first and last day it shows, Cairo time; empty means no limit. The listing stops by itself after `ends_on`. |
   | `active` | `false` hides it at once without deleting it |
   | `rank` | lower shows first |

   The table refuses a row that breaks a rule, with a message.
3. Open `/partners/list.json` on the website after a minute or two to see the change.

**Waiting to go live.** An entry agreed in principle but not yet signed can go in the table with `active` set to `false`, or with a `starts_on` in the future. `docs/partners-pending/` in the main checkout has one such draft (EgyTranscript, certified translation, topic `translation`): it needs the signed agreement, the logo and its size, the licence number, and their OK on the text.

**Word topics.** A topic found from the words of the question, in English, Arabic or Franco:

- `tours`: tour, sightseeing, day trip, excursion, pyramids, temples, Nile cruise, felucca, safari, snorkelling, things to do, places to visit, جولة, رحلة سياحية or نيلية, مرشد سياحي, مزارات, الأهرامات, معابد, سفاري, gawla, ahramat; also itinerary, trips around Egypt, travel or visit with a place such as Luxor, Aswan, Siwa or Dahab, "what can I do in", "where should I go", best places, hire a driver or guide, سياحة, أماكن سياحية, أزور الأقصر, sia7a. Not "tourist" alone, which is said about visas too, and the wider phrases never match a question that also says visa, residence, permit, passport, renew, licence, embassy, tax, bank or customs (تأشيرة, إقامة, جواز, تجديد).
- `arabic-lessons`: learn or study Arabic, Arabic lessons, classes, course, tutor or school, lessons in Arabic, أتعلم عربي, كورس لغة عربية, دروس عربي, اتعلم اللغة العربية, at3alem 3arabi. Not "Arabic" alone (does the clinic speak Arabic, an Arabic translation) and not عربية, which is a car in Egyptian. Never matches a question that also says visa, residence, permit, passport, renew, licence, embassy, tax, bank or customs.
- `translation`: translate, interpreter, ترجمة, targama.
- `flats`: renting or finding a furnished flat, apartment, room or house, accommodation, a place to live, إيجار شقة, سكن مفروش, sha2a lel egar. A question about something else in a flat (a gas bill) does not count.

No card shows under a question from someone hurt or just robbed.

The list is `WORD_TOPICS` in `src/features/partners/partners.ts`; a new word topic needs a code change.

**Where a card shows.** Under an AI answer when one of the partner's topics is a service the answer comes from, or a word topic of the question, also when we have nothing checked to answer it (a tour is no government service). Under a service's steps when one of its topics is that service. At most one card, flagged "Paid partner" (or "Pilot partner"), apart from the answer: the AI's own words never mention a partner.

## Take one down

Set `active` to `false`, or delete the row. An empty table is fine: the screen then says none are listed. A phone that is offline shows the last list it read, so a removal reaches it the next time it opens the screen online.
