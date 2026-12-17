# Baseline for the pre-launch work (17 December 2026)

Branch `prelaunch`, on top of the live commit `b9c1208` plus the uncommitted improvement work of the same day.
The base of this work is the git tree `e9d62ef89b0ce9943d0ecbec693fc4675e730505` (`refs/prelaunch/m0-base`).

## Changes since the reviewed commit `6adfd65`

One commit, `b9c1208`: the InEgypt free-app card (4 files). Nothing in office reports, journeys, reminders or
consent changed. On top of it, uncommitted: `src/lib` was split into `knowledge`, `ai`, `features`,
`infrastructure` and `shared`, so the paths in the brief have moved. For example `src/lib/journey/storage.ts` is
now `src/features/journey/storage.ts`.

Baseline checks on the base tree: 2540 tests passed, 3 skipped; lint, type check, web build and native build passed.

## What already works

| Area | Today |
|---|---|
| Office reports | Signed-in visit form for 12 fixed Cairo offices; 14-day summary, only for offices 2 different accounts reported; note held for a moderator; report button |
| Guidance with no model | Catalog steps, fees, review dates and sources are built into the site and apps; stale steps are withheld |
| Journey | One saved checklist on the device, with per-step check-ins |
| Reminder | One notification, two days ahead, in the store apps only |
| AI consent | A question reaches a model only after the person agrees; saved progress goes with it |

## Missing

- No office detail screen, and no record of what each office does.
- Reports have no service or paper category, and cannot be withdrawn.
- Nothing says what is happening at an office today.
- No questions that tailor steps; a second checklist replaces the first.
- No expiry reminders.
- No screen showing what is kept on the device, and no separate permission for sharing progress with the AI.

## Pilot services

Checked against the catalog:

| Brief | Catalog service | Audience | Note |
|---|---|---|---|
| Residence renewal | `residence-apply` | expat | Covers getting and renewing |
| Visa extension | `tourist-stay-extension` | tourist | Tourist residence, up to a year on renewal |
| Egyptian passport renewal | `passport-new` (substitute) | egyptian | The catalog has no renewal-only service. `passport-replacement` is for lost or damaged passports. The app must not claim the new-passport papers are the renewal list |

## Rules that differ from the brief

The owner decided on 3 December 2026 that guidance screens show no source links. The brief asks for an authority
link. Links are stored with every claim and shown in the worksheet; the screens show the authority's name and the
checked date only. Turning links on is the owner's decision.
