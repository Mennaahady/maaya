# The place directory

What it is, where it comes from, how to rebuild it, and what it cannot do.

## What people get

Search on the map shows places from three sources, in one list, closest first:

1. **The directory** (this page): 23,000 places in Greater Cairo, plus about 5,000 in Alexandria, 475 in Hurghada and 170 in Sharm el-Sheikh (added 15 December 2026), built into the site. Instant, works offline in the store apps, no outside server.
2. **OpenStreetMap**, live from the public Overpass servers. Slower and sometimes busy. Fills in outside those four areas and adds what the directory lacks. A place in both is shown once (same kind within 40 m, the directory's entry is kept because it has the phone number).
3. **Places people added** through the app (Supabase), shown as unconfirmed until others confirm them.

Every directory place says it comes from open data, is not checked by us, and shows the business phone number when the listing has one ("call before you go").

## Where the data comes from

The **Overture Maps Places** dataset (Overture Maps Foundation), released under CDLA-Permissive-2.0. It merges several open and donated sources (Meta, Microsoft and others) and gives each place a confidence score. The credit line the licence asks for is shown under the map and in the privacy policy.

Built from release `2026-11-18.0`, on 2 December 2026. `public/places/index.json` records the release, the date, the licence and the count per kind.

## What is in it (Greater Cairo, release 2026-11-18.0)

| Kind | Places | | Kind | Places |
|---|---|---|---|---|
| Clinics and doctors | 5,830 | | Government offices | 774 |
| Hospitals | 2,942 | | Hardware shops | 649 |
| Schools | 2,146 | | AC and appliance repair | 633 |
| Pharmacies | 1,880 | | Bakeries | 447 |
| Banks and ATMs | 1,684 | | Copy and photo | 412 |
| Car mechanics | 1,563 | | Petrol stations | 325 |
| Nurseries | 1,355 | | Kiosks and corner shops | 194 |
| Universities and colleges | 961 | | Police stations | 88 |
| Supermarkets and groceries | 928 | | Post offices | 73 |
| | | | Plumbers and plumbing shops | 70 |
| | | | Electricians and electrical work | 59 |
| | | | Carpenters | 45 |
| | | | Fawry | 16 |

## What it cannot do (be honest about this)

- **Tradespeople are thin.** Plumbers, electricians and carpenters mostly work by word of mouth and are not in any open dataset. The 70 "plumbers" are mostly sanitary-ware shops and a few contractors, which is why the label says "plumbers and plumbing shops". The same goes for electricians. Real coverage of tradespeople has to come from people adding and rating them in the app, or from a partnership. Do not describe this as a plumber directory in the store listing.
- **Kiosks:** the dataset has almost none tagged as kiosks. The 194 here are mostly convenience stores, hence "kiosks and corner shops".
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

Use a newer release name from `https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/`. The script reads only the Greater Cairo rows (about 30,000 candidates, under a minute), writes `public/places/index.json` and about 600 tiles in `public/places/tiles/` (about 2.5 MB of text, 3.5 MB on disk), and prints the counts. `npm test` checks every row: known kind, a name, a position inside the tile it sits in, no repeated id, counts that match the index.

To cover another city, add an entry to `AREAS` in the script (an `id` of lower case letters and hyphens, and a box) and rebuild. Its tiles go to `public/places/<id>/tiles/`, its numbers are listed under `areas` in the index, and the loader picks it up with no code change. Tile numbers count from the south-west corner of that city's own box. Keep the boxes apart from each other: a test fails if two overlap. Keep `CELL` in step with `src/features/places/directory.ts` (the loader reads it from the index, so only the script needs changing). The tile counts and sizes above are for Greater Cairo; the whole directory is now about 4.3 MB on disk (the cities add about 0.8 MB).

The kinds are mapped from Overture categories in `CATEGORIES` at the top of the script. Add a category there when real searches miss.

## In the store apps

The tiles are part of the bundled static build (`out/places/`), so the directory works offline in the Android and iOS apps and adds about 3.5 MB to the install.
