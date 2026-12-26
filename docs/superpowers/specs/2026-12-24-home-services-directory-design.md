# Home services in the map search: design

Date: 24 December 2026. Status: waiting for the founder's approval. Nothing is built.

## Why

People new to Cairo and Giza (and many who live there) need a cleaner, a mover, a pest control company, a laundry, a locksmith or a nanny agency, and do not know where to start. The map search already finds plumbers, electricians, carpenters and AC repair. This adds the rest of the home-help kinds, as plain assistance: no partners, no payment, no recommendation. The founder's words: "without partnership, without anything, just as an assistance for people".

## Goals

- A person can search "cleaning company", "movers", "pest control", "laundry", "locksmith", "painter" or "nanny agency" (English and Egyptian Arabic) and get nearby listings, closest first, with the business phone number when the listing has one.
- Same honesty as the rest of the directory: open data, not checked by us, "call before you go".
- Works offline in the store apps, like the rest of the directory.

## Non-goals and anti-goals

- No individuals. Only businesses and agencies. A nanny's or housekeeper's own name and mobile number never go in a public list, even if the open data has one.
- No ratings, reviews, rankings or "recommended". A listing is not an endorsement.
- No partner links, no sources shown in the app, no payment.
- Not a hand-checked list of named agencies (the founder chose map search first; that can come later).
- Not a "how to hire a nanny safely" guide (separate piece of work, only if asked).
- People cannot add places of the new kinds from the app (see "Database", below).

## Approaches

1. **Map search first (chosen).** New kinds in the existing directory, from the same open dataset (Overture Maps), built by the same script. Free, offline, the same pipeline. Thin for nannies.
2. Hand-checked list of 30 to 60 named agencies. Better for nannies, more work, goes stale, needs the founder's OK on each source site. Not now.

## What the open data holds (Overture release 2026-11-18.0, Greater Cairo box, which includes Giza)

Counts of listings the dataset is at least 30% sure exist, with a phone number:

| New kind | Overture categories | With phone |
|---|---|---|
| Home cleaning companies | home_cleaning, carpet_cleaning, janitorial_service | about 108 |
| Pest control | pest_control_service | about 98 |
| Movers | mover | about 264 |
| Laundry and dry cleaning | dry_cleaning, laundry_service | about 71 |
| Painters | painting | about 26 |
| Locksmiths | key_and_locksmith | about 6 |
| Nanny and housekeeper agencies | by name only (see below) | fewer than 11 |

Plumbers (61), electricians (59), carpenters (45) and AC repair stay as they are.

## Design

**New group "Home help"** (Arabic «خدمات البيت») with the kinds cleaning, domestic, pest, mover, laundry. Painters and locksmiths join the existing "Home repair" group.

**Build script** (`scripts/build-places.py`): add the categories above to `CATEGORIES`, and the new kinds to the low-confidence set (floor 0.3, like the trades). My calls:

- A new service kind is kept only when the listing has a phone number: a cleaner you cannot call is no help.
- Same release `2026-11-18.0`, so every existing row stays as it is and only new rows are added. A test proves the old kinds are unchanged.
- The domestic kind has no Overture category. A row is kept only when its name has a domestic word (nanny, maid, housekeeper, «مربية», «عمالة منزلية», «جليسة») and an agency word (agency, office, company, center, «مكتب», «شركة», «مركز»). A name with only the first part could be a person, so it is dropped. Expect fewer than 11 listings.
- Rows in the generic `home_service` category are used only when their name matches a kind's words, never guessed.
- The script builds every area, so Alexandria, Hurghada and Sharm el-Sheikh get the new kinds too, from the same data.

**App code:**

- `src/features/places/types.ts`: the new kinds and group.
- `src/components/places-copy.ts`: labels in English and Arabic. Proposed wording (the founder reviews the Arabic): Home cleaning companies «شركات تنضيف»; Nanny and housekeeper agencies «مكاتب مربيات وعمالة منزلية»; Pest control «مكافحة حشرات»; Movers «نقل عفش»; Laundry and dry cleaning «مغاسل وكي»; Painters «نقاشين»; Locksmiths «كوالين ومفاتيح»; group Home help «خدمات البيت».
- `src/features/places/intent.ts`: search words for each kind and for the group, in English and Egyptian Arabic. Words that are mostly about paperwork are spelled out (for example «نقل عفش», never «نقل» alone).
- `src/features/places/overpass.ts` (the live OpenStreetMap lookup): tags where OSM really has them (laundry, locksmith, painter, moving company). Kinds with no OSM tag (cleaning, pest, domestic) are skipped there, and a test proves an empty list does not break the query.
- A one-line safety note shown with the domestic agencies only: "A listing is not a recommendation. Ask to see ID and a written agreement before anyone works in your home." This is my addition; the founder can strike it.

**Database:** the shared-places table has a check on the allowed kinds (`user_places_kind_check`). The add-a-place picker will offer only the old kinds, so the new kinds are search-only and no migration is needed. Extending the check later is a migration the founder runs.

**Docs:** `docs/PLACES_DATA.md` gets the new numbers and the same "thin" honesty (nannies especially).

## Checks

Tests first for: the parse of new kinds, search words in both languages, the domestic name rule (an individual-looking name is dropped, an agency name is kept), old-kind rows unchanged after the rebuild, labels present in both languages, an empty OSM filter. Then lint, types, all tests, web build, native build, and a look at the map search in the browser at phone width in English and Arabic.

## Cost and ship

The new rows add roughly 70 KB to the 4.4 MB directory. The web gets them on the next deploy. The store apps carry the tiles, so they get them with their next build (iPhone build 13 in Apple's review is not touched). Nothing is committed, pushed or deployed without the founder's approval.

## Left to the builder

Exact Overture category spellings in the rebuilt release, the exact word lists, and the exact safety-note placement in the existing list item.
