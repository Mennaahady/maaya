# Home Services in the Map Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add seven home-help kinds (cleaning, domestic, pest, mover, laundry, painter, locksmith) to the Ma'aya map search, from the open Overture dataset, for Cairo and Giza (and the other three built areas).

**Architecture:** The existing pipeline stays: `scripts/build-places.py` maps Overture categories to app kinds and writes tiles under `public/places/`; `src/features/places/*` loads them; `places-view.tsx` shows them. New kinds are added to the kind list, labels, search words and OSM filters. They are search-only: the add-a-place picker keeps offering only the old kinds, so no database change is needed.

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` before Next-specific code), TypeScript, vitest, Python 3 + duckdb for the tile build.

**Spec:** `docs/superpowers/specs/2026-12-24-home-services-directory-design.md`

**Execution:** The founder said "Approve, build it": execute inline (superpowers:executing-plans) right after this plan, without waiting for a plan review. The founder has NOT approved any commit, push or deploy: no task commits. Leave all changes uncommitted.

## Global Constraints

- Only businesses and agencies. Never a person's name or number in the new kinds.
- No ratings, rankings, "recommended", partner links, or sources shown in the app.
- Same Overture release `2026-11-18.0`; every row of an existing kind must be unchanged after the rebuild.
- A new service kind is kept only when the listing has a phone number. Confidence floor 0.3 for all seven new kinds.
- `domestic` has no Overture category: kept only when the name has a domestic word (nanny, maid, housekeeper, «مربية», «عمالة منزلية», «جليسة») AND an agency word (agency, office, company, center, «مكتب», «شركة», «مركز», and their plurals), matched as whole words.
- New group `home`: English "Home help", Arabic «خدمات البيت», kinds `cleaning, domestic, pest, mover, laundry`. `painter` and `locksmith` join the existing `repair` group.
- Labels. English: Home cleaning companies; Nanny and housekeeper agencies; Pest control; Movers; Laundry and dry cleaning; Painters; Locksmiths. Arabic: «شركات تنضيف», «مكاتب مربيات وعمالة منزلية», «مكافحة حشرات», «نقل عفش», «مغاسل وكي», «نقاشين», «كوالين ومفاتيح».
- Safety note, shown with `domestic` listings only: "A listing is not a recommendation. Ask to see ID and a written agreement before anyone works in your home." Arabic: «ظهور المكتب هنا مش توصية بيه. اطلب تشوف البطاقة واتفاق مكتوب قبل ما حد يشتغل في بيتك.»
- Search words that are mostly about paperwork are spelled out (never «نقل» alone, never "moving" alone).
- The repo forbids long dashes (the em dash and en dash) in non-comment source text (`src/app/no-dashes.test.ts`). Keep each file's line endings (edit CRLF files with a script that restores CRLF).
- Run tests with `npx vitest run --maxWorkers=4`. Builds use `--webpack`. Never run `npm install` (node_modules is shared). Run everything from the worktree `C:\Personal\mashya\.claude\worktrees\no-monetization`.

## Review Focus

- A person-like name under domestic (for example a babysitter's own name, no agency word) must be dropped. Tested in Task 3.
- A new service row with no phone must be dropped. Tested in Task 3.
- Asking OSM only for kinds with no OSM tag (pest, cleaning, domestic) must send no query and not crash. Tested in Task 2.
- "moving to Egypt" or a residence-permit transfer phrase must not open the movers search. Tested in Task 2.
- The add-a-place picker must never offer a new kind (the server would reject it). Tested in Task 1.

---

### Task 1: Kinds, group, labels, picker

**Files:**
- Modify: `src/features/places/types.ts`, `src/components/places-copy.ts`, `src/components/places-view.tsx` (the add-place `Dropdown`, near `t.addKind`), `src/app/globals.css`
- Test: create `src/features/places/home-help.test.ts`; modify `src/components/places-view.test.tsx`

**Interfaces:**
- Produces: `PlaceKind` includes `'cleaning' | 'domestic' | 'pest' | 'mover' | 'laundry' | 'painter' | 'locksmith'`; `PLACE_GROUPS` has `{ id: 'home', kinds: ['cleaning','domestic','pest','mover','laundry'] }` right after `repair`, and `repair` ends with `'painter','locksmith'`; `export const DIRECTORY_ONLY_KINDS: readonly PlaceKind[]` (the seven new ones); `export const ADDABLE_GROUPS: { id: PlaceGroup; kinds: PlaceKind[] }[]` (every group with its directory-only kinds removed, empty groups dropped). `PlacesCopy.kinds` and `.groups` carry the labels in both languages.

- [ ] **Step 1: Write the failing tests.** In `home-help.test.ts`: `groupOf('mover')` is `'home'`; `groupOf('painter')` and `groupOf('locksmith')` are `'repair'`; the `home` group's kinds equal the five above, in that order; `ADDABLE_GROUPS.flatMap(g => g.kinds)` equals `PLACE_KINDS.filter(k => !DIRECTORY_ONLY_KINDS.includes(k))`; no `home` group in `ADDABLE_GROUPS`. In `places-view.test.tsx`, following the file's existing add-place test for opening the picker: with a backend and a signed-in person, the picker lists no "Movers" and no "Home help", while the search dropdown does list both.
- [ ] **Step 2:** Run `npx vitest run src/features/places/home-help.test.ts src/components/places-view.test.tsx`. Expected: FAIL (new kinds and exports missing).
- [ ] **Step 3:** Add the kinds, group, `DIRECTORY_ONLY_KINDS`, `ADDABLE_GROUPS` in `types.ts`; both languages' `kinds` and `groups.home` in `places-copy.ts`; make the add-place `Dropdown` build its groups from `ADDABLE_GROUPS` instead of `PLACE_GROUPS`; add `.group-home` in `globals.css` next to the other six, for `.chip-dot` and `.place-pin span` (one new colour, distinct from the six existing ones and in the brand's purple, coral and orange family).
- [ ] **Step 4:** Run the same command, then `npm run typecheck`. Expected: PASS, and a type error only where Task 2 (`overpass.ts` `FILTERS`) has not yet been done; if so continue to Task 2 before the typecheck.

### Task 2: Search words and OpenStreetMap

**Files:**
- Modify: `src/features/places/intent.ts`, `src/features/places/overpass.ts`
- Test: `src/features/places/intent.test.ts`, `src/features/places/places.test.ts`

**Interfaces:**
- Consumes: the new kinds and the `home` group from Task 1.
- Produces: `placeIntent` returns the new kinds and `'group:home'`; `buildQuery` returns `''` when none of the chosen kinds has an OSM filter; `classify` returns the new kinds for the tags below.

- [ ] **Step 1: Write the failing tests.** Add to the `cases` list in `intent.test.ts`: 'I need a cleaning company' → `cleaning`; 'looking for a nanny agency' → `domestic`; 'pest control near me' → `pest`; 'best movers in Cairo' → `mover`; 'laundry nearby' → `laundry`; 'I need a painter' → `painter`; 'I am locked out, need a locksmith' → `locksmith`; 'home help near me' → `group:home`; «عايز شركة تنضيف» → `cleaning`; «محتاج مربية» → `domestic`; «مكافحة حشرات» → `pest`; «نقل عفش» → `mover`; «فين مغسلة» → `laundry`; «محتاج نقاش» → `painter`; «كوالين» → `locksmith`; «خدمات البيت» → `group:home`. Add 'moving to Egypt' and 'moving my residence permit' as phrases that return null. Add the same phrases to the second list in that file (the one that proves the ask box opens the map and a paperwork search does not take them). In `places.test.ts`: `classify({ shop: 'laundry' })` and `({ shop: 'dry_cleaning' })` → `laundry`; `({ craft: 'locksmith' })` and `({ shop: 'locksmith' })` → `locksmith`; `({ craft: 'painter' })` → `painter`; `({ office: 'moving_company' })` → `mover`; `buildQuery(box, ['pest'])` is `''`; `buildQuery(box, ['pest', 'laundry'])` contains the laundry filter and no empty filter line.
- [ ] **Step 2:** Run `npx vitest run src/features/places/intent.test.ts src/features/places/places.test.ts`. Expected: FAIL.
- [ ] **Step 3:** In `intent.ts` add one `WORDS` entry per new choice (English and Egyptian Arabic forms that satisfy the test phrases, plus plurals; add `group:home` words «خدمات البيت», «خدمات منزلية», "home help", "home services"). In `overpass.ts` set `FILTERS`: laundry `["shop"~"^(laundry|dry_cleaning)$"]`; locksmith `["craft"="locksmith"]` and `["shop"="locksmith"]`; painter `["craft"="painter"]`; mover `["office"="moving_company"]`; cleaning, domestic, pest `[]`. `buildQuery` returns `''` when no filter line results. Extend `classify` for the tags above, after the existing government-office line.
- [ ] **Step 4:** Run the same command. Expected: PASS. Then `npm run typecheck`. Expected: clean.

### Task 3: Build script, rebuilt tiles, data tests

**Files:**
- Modify: `scripts/build-places.py`; regenerate `public/places/**` (all four areas and `index.json`)
- Test: `src/features/places/directory.test.ts`

**Interfaces:**
- Consumes: kind ids from Task 1.
- Produces: tile rows keep the existing eight-column shape; `index.counts` (and each area's counts) gain the new kinds.

- [ ] **Step 1: Snapshot first.** Before any rebuild, save every current row of the old kinds (all areas) to a scratch file in the scratchpad directory, for the Step 6 comparison.
- [ ] **Step 2: Write the failing tests** in `directory.test.ts`, using the file's existing `files`, `rowsOf`, `index` helpers: each of `cleaning, pest, mover, laundry, painter` has `index.counts[kind] > 0` (Greater Cairo); every row of all seven new kinds, in Greater Cairo and every area, has a non-empty phone; every `domestic` row's names match both word lists (copy the two patterns into the test, as the corner-shop test does) and so would drop a babysitter-only name; the existing "valid rows, no id repeated" tests still hold for the new rows.
- [ ] **Step 3:** Run `npx vitest run src/features/places/directory.test.ts`. Expected: FAIL (no new kinds in the tiles).
- [ ] **Step 4: Implement in `build-places.py`.** `CATEGORIES` gains: `cleaning` ← `home_cleaning, carpet_cleaning, janitorial_service`; `pest` ← `pest_control_service`; `mover` ← `mover`; `laundry` ← `dry_cleaning, laundry_service`; `painter` ← `painting`; `locksmith` ← `key_and_locksmith`. Add all seven kinds to `LOW_CONFIDENCE_KINDS`. Add `PHONE_REQUIRED_KINDS` (the seven) and drop a row of those kinds that has no phone, in the existing row loop. Add `DOMESTIC` and `AGENCY` whole-word patterns (same boundary style as `FAWRY`) and one `CASE` branch in the query, before `m.kind`, giving `'domestic'` for rows whose `taxonomy.primary` is one of `employment_agency, home_service, home_cleaning, janitorial_service, professional_services, b2b_service` and whose names match both patterns. Update the module docstring's list of what is thin.
- [ ] **Step 5:** Run `python scripts/build-places.py 2026-11-18.0` (reads the public Overture bucket, a few minutes; run it in the background if needed). Expected: prints counts per kind, each new kind above zero except possibly `domestic` and `locksmith` (thin; report the real numbers).
- [ ] **Step 6: Prove nothing old moved.** Compare the Step 1 snapshot with the rebuilt tiles: every old-kind row is identical, and the only differences are added rows of the seven new kinds. If any old row changed, stop and find out why.
- [ ] **Step 7:** Run `npx vitest run src/features/places/directory.test.ts`. Expected: PASS.

### Task 4: The safety note on nanny agencies

**Files:**
- Modify: `src/components/places-copy.ts` (new field `domesticNote: string`, both languages), `src/components/places-view.tsx` (list item, below the phone line)
- Test: `src/components/places-view.test.tsx`

**Interfaces:** Consumes `domestic` from Task 1.

- [ ] **Step 1: Write the failing test.** A list that contains a `domestic` place shows the note once for it, in English and in Arabic; a list that contains only a `mover` place shows no note.
- [ ] **Step 2:** Run `npx vitest run src/components/places-view.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Add the field and render `<p className="hint">{t.domesticNote}</p>` for `place.kind === 'domestic'`.
- [ ] **Step 4:** Run the same command. Expected: PASS.

### Task 5: Data notes and full check

**Files:** Modify `docs/PLACES_DATA.md`.

- [ ] **Step 1:** Update `docs/PLACES_DATA.md`: the new kinds and their real counts from `public/places/index.json` in the table, a line saying they were added on 24 December 2026 from the same release, the thin note for nanny agencies and locksmiths, the domestic name rule, the phone rule, "search-only: not offered in add-a-place (the shared-places table's kind check)", and the new total.
- [ ] **Step 2:** Run `npm run lint`, `npm run typecheck`, `npx vitest run --maxWorkers=4`, `npx next build --webpack`, and `NEXT_PUBLIC_API_BASE=https://maayaapp.com MAAYA_WEBPACK=1 npm run build:native`. Expected: all exit 0. Fix any failure at its cause.
- [ ] **Step 3: Look at it.** Preview the worktree (the repo's preview method: temporary `launch.json` swap, `WEB_APP=1`, webpack). At 390 px wide, in English and Arabic: type "movers" (and «نقل عفش») in the ask box and confirm the map opens on movers with listings; open the Home help group in the dropdown; open a nanny-agency result if one is in view and confirm the note; confirm the add-a-place picker lists none of the new kinds. Stop the server, restore `launch.json`, `git checkout -- next-env.d.ts`, reset the viewport, put the pane back on maayaapp.com in English.
- [ ] **Step 4:** Report to the founder: the new counts per kind, what is thin, what changed, and ask before any commit, push or deploy.
