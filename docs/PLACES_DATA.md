# The place directory

What it is, where it comes from, how to rebuild it, and what it cannot do.

## What people get

Search on the map shows places from three sources, in one list, closest first:

1. **The directory** (this page): about 23,500 places in Greater Cairo, plus about 5,100 in Alexandria, 480 in Hurghada and 170 in Sharm el-Sheikh (the cities were added on 15 December 2026, the home-help kinds on 24 December 2026), built into the site. Instant, works offline in the store apps, no outside server.
2. **OpenStreetMap**, live from the public Overpass servers. Slower and sometimes busy. Fills in outside those four areas and adds what the directory lacks. A place in both is shown once (same kind within 40 m, the directory's entry is kept because it has the phone number).
3. **Places people added** through the app (Supabase), shown as unconfirmed until others confirm them.

Every directory place says it comes from open data, is not checked by us, and shows the business phone number when the listing has one ("call before you go").

## Where the data comes from

The **Overture Maps Places** dataset (Overture Maps Foundation), released under CDLA-Permissive-2.0. It merges several open and donated sources (Meta, Microsoft and others) and gives each place a confidence score. The credit line the licence asks for is shown under the map and in the privacy policy.

Built from release `2026-11-18.0`, on 2 December 2026, and rebuilt from the same release on 15 December (the cities) and 24 December 2026 (the home-help kinds). A rebuild from the same release leaves every earlier place as it was: only rows of the new kinds were added on 24 December. `public/places/index.json` records the release, the date, the licence and the count per kind.

## What is in it (Greater Cairo, release 2026-11-18.0)

Numbers as built on 25 December 2026 (Greater Cairo total 23,509).

| Kind | Places | | Kind | Places |
|---|---|---|---|---|
| Clinics and doctors | 5,830 | | Movers | 72 |
| Hospitals | 2,942 | | Kiosks and corner shops | 224 |
| Schools | 2,146 | | Home cleaning companies | 85 |
| Pharmacies | 1,880 | | Pest control | 78 |
| Banks and ATMs | 1,684 | | Police stations | 88 |
| Car mechanics | 1,563 | | Post offices | 73 |
| Nurseries | 1,355 | | Laundry and dry cleaning | 70 |
| Universities and colleges | 961 | | Plumbers and plumbing shops | 70 |
| Supermarkets and groceries | 923 | | Electricians and electrical work | 59 |
| Government offices | 845 | | Carpenters | 45 |
| Hardware shops | 649 | | Painters and paint shops | 26 |
| AC and appliance repair | 633 | | Fawry | 16 |
| Bakeries | 447 | | Locksmiths | 6 |
| Copy and photo | 412 | | Nanny and housekeeper agencies | 2 |
| Petrol stations | 325 | | | |

## What it cannot do (be honest about this)

- **Tradespeople are thin.** Plumbers, electricians and carpenters mostly work by word of mouth and are not in any open dataset. The 70 "plumbers" are mostly sanitary-ware shops and a few contractors, which is why the label says "plumbers and plumbing shops". The same goes for electricians. Real coverage of tradespeople has to come from people adding and rating them in the app, or from a partnership. Do not describe this as a plumber directory in the store listing.
- **Home help (added 24 December 2026):** cleaning companies, movers, pest control, laundry, painters and locksmiths come from Overture categories (`home_cleaning`, `carpet_cleaning`, `janitorial_service`, `mover`, `pest_control_service`, `dry_cleaning`, `laundry_service`, `painting`, `key_and_locksmith`). Confidence 0.3 or higher, and a phone number is required: a service nobody can call is no help. Two more rules keep out search spam: a name with a phone number written into it (eight digits or more) is dropped, and one phone number is listed once per kind in each area (movers fell from 264 to 72 this way: one number was on 30 rows). Names with a detergent, car, spare-parts, security or stove-repair word are dropped from cleaning (12 rows on 25 December 2026, two of them agencies that moved to the nanny kind), because Overture's cleaning categories also hold those shops. Locksmiths (6) are very thin, and two of the seven rows are loose matches (an engineering consultancy, an automotive services shop). The 26 "painters" are almost all paint shops, hence the label "Painters and paint shops". Alexandria, Hurghada and Sharm el-Sheikh get the same kinds, thinner.
- **Nanny and housekeeper agencies: only 2, both in Greater Cairo.** Overture has no category for them, so the build looks for a nanny, maid or housekeeper word in the name of a listing in the home-service, employment-agency and cleaning categories. A place is kept only when the name also has an agency, office or company word, so that one person's own listing, name and mobile number never appear in a public list. Spellings with ة or ه count, and so does a prefix on the word («ال», «و», «ب», «ل»): the two agencies kept are named «مكتب خدم وشغالات ومربيات ...», and an earlier version missed them because the «و» was attached. Alexandria, Hurghada and Sharm el-Sheikh have none. The label and the "a listing is not a recommendation" note are in place, and a search that finds none says so plainly. `python scripts/build-places.py --self-test` checks the name rules without any network, and the test suite runs it.
- **Home help is search-only.** The add-a-place picker does not offer these kinds, because the shared-places table only accepts the older ones (`user_places_kind_check`). To allow adding them, write a migration that widens that check, run it, and take the kinds out of `DIRECTORY_ONLY_KINDS` in `src/features/places/types.ts`.
- **Kiosks:** the dataset has almost none tagged as kiosks. The 224 here are mostly convenience stores, hence "kiosks and corner shops".
- **Fawry:** only 16 outlets are identifiable. Most are small shops that never list it. OpenStreetMap adds a few more.
- **Accuracy:** the dataset is not checked by us and some categories are loose (some "hospitals" are clinics, a computer company can be listed as hardware). Confidence 0.5 or higher is required, or 0.3 for the thin trade kinds. Places with no name are dropped. Closed places are dropped.
- **Area:** Greater Cairo (Cairo, Giza, 6th of October, New Cairo, Shorouk, Obour, Helwan), Alexandria, Hurghada and Sharm el-Sheikh. Outside them the app says so and shows OpenStreetMap places only.
- **The resort towns are thin.** Hurghada (475 places) and Sharm el-Sheikh (169) have banks, supermarkets and pharmacies but few mechanics, hardware shops or trades, and Sharm has no nurseries or universities in the data. Dahab (34 places) is not included. Alexandria has about a fifth of Cairo's count in every kind, with the same weak spots (plumbers 7, electricians 12, Fawry 2).
- **Not live:** it is a snapshot. Businesses open and close. Rebuild at least every three months.

## No Google ratings

The app showed a Google rating on request until 4 December 2026. [Google Maps Platform Terms](https://cloud.google.com/maps-platform/terms) 3.2.3(e), read that day, do not allow Places content to be used with or near a non-Google map, and this screen shows an OpenStreetMap map. Clause 3.2.3(d)(iii) also bars use in a listings or directory service. The button and its server route are removed, and a test keeps Google Places out. This is a reading of the text, not legal advice. Ratings from people stay.

## Personal data

The directory holds business names, a position and a business phone number as published in the open listing, and nothing else (no email, no owner name, no website). Some small traders list a personal mobile number as the business line. If someone asks for a number to be removed, add the place's id (the part after `dir-`) to a skip list in `scripts/build-places.py` and rebuild, and tell the person it is gone once it is deployed.

## Rebuild

```powershell
pip install duckdb
python scripts/build-places.py 2026-11-18.0
npm test
```

Use a newer release name from `https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/`. The script reads only the rows inside each area's box (about 31,000 candidates for Greater Cairo, a few minutes for all four areas), writes `public/places/index.json` and about 600 tiles in `public/places/tiles/` (about 2.5 MB of text, 3.5 MB on disk), and prints the counts. `npm test` checks every row: known kind, a name, a position inside the tile it sits in, no repeated id, counts that match the index.

To cover another city, add an entry to `AREAS` in the script (an `id` of lower case letters and hyphens, and a box) and rebuild. Its tiles go to `public/places/<id>/tiles/`, its numbers are listed under `areas` in the index, and the loader picks it up with no code change. Tile numbers count from the south-west corner of that city's own box. Keep the boxes apart from each other: a test fails if two overlap. Keep `CELL` in step with `src/features/places/directory.ts` (the loader reads it from the index, so only the script needs changing). The tile counts and sizes above are for Greater Cairo; the whole directory is now about 4.3 MB on disk (the cities add about 0.8 MB).

The kinds are mapped from Overture categories in `CATEGORIES` at the top of the script. Add a category there when real searches miss.

## In the store apps

The tiles are part of the bundled static build (`out/places/`), so the directory works offline in the Android and iOS apps and adds about 3.5 MB to the install.
