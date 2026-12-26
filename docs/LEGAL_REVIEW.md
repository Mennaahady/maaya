# Brief for the lawyer

Written 1 December 2026. Ma’aya is a bilingual (Egyptian Arabic and English) app that guides people through everyday procedures in Egypt. It shows steps taken from official pages (with publisher and check date), what other people say, an AI summary grounded in those pages only, and a map of nearby places. Users are Egyptians, foreign residents and visitors.

The drafts to review are in `src/features/legal/content.ts` (privacy policy, terms, support, delete-account), shown at `/privacy`, `/terms`, `/support` and `/delete-account`. Store form answers are in `docs/STORE_PRIVACY_ANSWERS.md`. Every page showed a "draft" notice until `LEGAL_IS_DRAFT` in `src/features/legal/config.ts` was set to `false`. That was done on 6 December 2026, after the user reported that the lawyer had signed the texts off, including the “Paid partner” wording. The sign-off itself is not in this repository.

## What the product does with personal data

- **Accounts**: email, sign-in provider id, audience choice. Sign-in by emailed link, Apple or Google. No passwords.
- **What people write**: step check-ins (with a private note and optional cost), stories (optional first name, shown only after a person reads them), place ratings, places added, confirmations, reports. Public views show totals only, and only for groups of 5 or more different people. Published stories carry no account.
- **Location**: only on a button press, used on the device, not sent to us. The map area (about 3 km wide) goes to public OpenStreetMap servers, which also see an internet address.
- **AI summary**: the question goes to our server and on to Anthropic, only after the person agrees. We do not log or store it.
- **Reports of an AI answer** send the question and the answer text to us, with a notice first.
- **Deletion**: one action deletes the account and everything written by it, including published stories. Copies in the database provider's backups go when the backups expire.

Third parties: Supabase (database, sign-in), Vercel (hosting), Anthropic (AI), Google (Maps directions, Google sign-in), Apple (Apple sign-in), OpenStreetMap servers (places, map tiles). No advertising networks or cross-site tracking. The website, not the apps, counts visits with Vercel Web Analytics (no cookies). The only advertising is the paid partner listing (question 14).

## Questions to settle

1. **Which entity runs Ma’aya?** The pages say "{operator}" until it is set (`NEXT_PUBLIC_OPERATOR_NAME`). The support address is also unset (`NEXT_PUBLIC_SUPPORT_EMAIL`).
2. **Egypt's personal data protection law**: does it apply to this app, what must the operator register or license, and who is the controller or processor for each third party above? Is a representative or an officer needed?
3. **Moving data out of Egypt**: Supabase region (EU planned), Vercel, Anthropic and Google all process outside Egypt. What basis, notices and contracts are needed?
4. **Minimum age**: the draft says 16 and over. Confirm, or choose another age.
5. **Stories and liability**: people may describe experiences with named offices. What is the exposure under defamation, insult and cyber-crime rules, for the author and for us as publisher? Are the moderation steps (a person reads every story first, redaction of names and accusations, report and take-down) enough, and what must the terms say?
6. **The moderation promise** in the terms and support page ("a person reads every story before it is shown", "a person reads every report") is an operating commitment. Confirm the wording, and the response time we should state, if any.
7. **Content licence**: the terms give us permission to show a published story until the author deletes their account. Is that right?
8. **Terms**: liability limits, the governing law and the court or forum. The terms leave these blank on purpose.
9. **AI**: is the permission wording enough for Anthropic as a processor, and for the two stores? Do we need a data processing agreement with Anthropic, and what does their retention mean for what we tell people?
10. **Official sources**: is it fine to summarise text from government pages with only a date in the app (the publishers are listed in the store description, with no link from the app), and to call the app independent? Does any page's terms restrict reuse? The sources are listed in `src/knowledge/procedures/catalog.ts`.
11. **Cost reports and ratings from people** shown as ranges: any restriction on publishing prices that offices charge?
12. **Retention**: how long backups may keep deleted data, and how long a reported item or a held story is kept after rejection (today: until the account is deleted).
13. **Trademark**: the name Ma’aya has not been searched in Egypt (classes 9, 35, 42, 45). Separate engagement with a trademark agent. A web check on 6 December 2026 (search engines, Google Play search) found no app or business called Maaya, Ma’aya or معايا, and no Egyptian registry record, but it could not search the Egyptian register or the WIPO database, so it proves nothing. Similar marks exist: MAAYU is registered in the United States in classes 9, 35 and 42, and many apps use Maya.

14. **Partner listing** (added 5 December 2026): Ankhora, private tours, run by a friend of the team, shown to everyone behind a Partners button, with a “Paid partner” flag, a phone number, its logo (copied from its website) and a link to that website. His consent to the logo’s use was confirmed by the user on 6 December 2026. Neither the card nor its screen says he is a friend, that the business is unchecked or that a listing is not a recommendation (those lines were removed on 5 December 2026): only the “Paid partner” flag shows there. The terms say a paid partner pays to be listed, that it is advertising and not a recommendation, and that we do not check or guarantee its service or prices. Store answers: Play “Contains ads” yes, Apple age rating “Advertising” yes.

    **Reported by the user on 5 December 2026:** Ankhora pays for the listing, each partner’s licence was checked, and a lawyer and an accountant confirmed the advertising rules, invoicing and tax for MJOAT. No licence, written advice or invoice terms are in this repository, and the app claims no licence. On 6 December 2026 the user said the licence numbers and the written advice do not need to be kept on file, and that the lawyer’s sign-off covers the card label and the terms wording as they now read.

    **Removed on 19 December 2026 at the user’s request:** Ankhora is not a licensed, certified business, so its listing was taken off (built-in copy and logo file deleted; the database row is switched off by the owner). The Partners screen now lists only what the database lists.

## What we will not claim until this is signed off

That the app complies with any law. The pages describe what the app does and give people their choices; they do not say it is compliant.
