# Partners

The Partners screen shows the list in `public/partners/list.json`. The website serves that file, and the apps read it from the website each time someone opens the screen. **Adding, changing or removing a partner needs a website deploy, not a new app version.** This works in app versions that include the loader (5 December 2026 onwards).

## Before listing a business

- It has agreed to be listed, and to the use of its logo.
- It pays for the listing. **Every card says “Paid partner”**, so a free or trial listing would make the label untrue: give it its own label in the app first.
- Check its licence where the trade needs one, and note the number and the date seen in `docs/LEGAL_REVIEW.md`. The app still claims no licence.
- Invoice it as the accountant advised.
- Write the offer from what the business told us. Claim no licence or quality without proof.

## Add or change one

1. Put the logo in `public/partners/` (`.svg`, `.png`, `.webp` or `.jpg`; lower-case letters, digits and hyphens in the name). **A changed logo needs a new file name**, or phones keep showing the copy built into them.
2. Add the entry to `public/partners/list.json`:

   | Field | Rule |
   |---|---|
   | `id` | unique; lower-case letters, digits, hyphens |
   | `name` | up to 60 characters |
   | `offer.en`, `offer.ar` | both needed, up to 400 characters each |
   | `phone` | digits and spaces, may start with `+` |
   | `website` | starts with `https://` |
   | `logo.src` | `/partners/<file name>` |
   | `logo.width`, `logo.height` | the file's own size in whole numbers, up to 2000 |

3. Run `npm test`. It fails if an entry would be dropped or a logo is missing.
4. Commit, and deploy the website.

## Take one down

Remove its entry and deploy. An empty `partners` list is fine: the screen then says none are listed. A phone that is offline shows the last list it read, so a removal reaches it the next time it opens the screen online.
