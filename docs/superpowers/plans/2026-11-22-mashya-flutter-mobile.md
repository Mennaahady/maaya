# Mashya Flutter Mobile App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Mashya as a phone-first Flutter app following the full Ahwa handoff design, with only sourced procedural guidance and truthful prototype states.

**Architecture:** Add a Flutter app in `apps/mobile_flutter/` beside the existing Next.js prototype. Use Flutter Material widgets with a custom design system, local in-memory navigation/state, and no network or account integrations. The existing English/Arabic guidance helper and official MCIT reference will be represented in Dart as a tested, source-bounded domain helper.

**Tech Stack:** Flutter/Dart selected by the repository Flutter SDK, Android and iOS project scaffolds, Material 3, `flutter_test`; no third-party runtime packages unless the inspected toolchain or existing project requires them.

**Spec:** `docs/PRD.md`, `docs/UX_SPEC.md`, `docs/USER_JOURNEYS.md`, `docs/COMMUNITY_MODERATION_SPEC.md`, `docs/superpowers/specs/2026-11-22-mashya-brand-refresh-design.md`, and the user-provided `mashya-c-handoff.zip` visual specification.

## Global Constraints

- This is a mobile app; optimize for phone-sized layouts and touch controls.
- Preserve the supplied Mashya logo unchanged; use the handoff's Ahwa color tokens and voice-specific surfaces.
- Keep English LTR and Egyptian Arabic RTL.
- Only show the documented remote general power-of-attorney-for-cases flow for Egyptian citizens; abstain elsewhere.
- Never invent experiences, people, comments, counts, fees, timelines, requirements, or partner offers.
- Do not imply AI is connected, stories are published, moderation exists, or progress is durable.
- No identity-document intake, attachments, government submissions, production hosting, or paid API.

## Review Focus

- Small devices (300–390 logical pixels) show every action and nav label without horizontal overflow.
- Arabic reverses layout direction but leaves the brand lockup, numbers, and source URL readable.
- Ask flow remains source-bounded; other procedure types or non-citizens receive a limitation.
- People, AI, and official-source surfaces remain distinct; no AI or people card is fabricated.
- Share/review and journey state are explicitly local prototype behavior with no false publication or saving claims.

---

### Task 1: Flutter project shell and Ahwa design system

**Files:**
- Create: `apps/mobile_flutter/` Flutter app scaffold (`pubspec.yaml`, `lib/`, `test/`, Android and iOS shells)
- Create: `apps/mobile_flutter/assets/mashya-lockup.webp`
- Create: `apps/mobile_flutter/lib/theme/mashya_theme.dart`
- Create: `apps/mobile_flutter/test/app_shell_test.dart`

**Interfaces:** App root exposes one `MashyaApp`; theme tokens map directly from the handoff; language is `en` or `ar` and drives root `Directionality`.

- [ ] Scaffold Android/iOS Flutter targets after toolchain snapshot.
- [ ] Write failing widget tests for welcome, bottom navigation, language switch, and no account requirement.
- [ ] Implement phone-first app shell, optional welcome, mobile bottom nav, and localizable text.
- [ ] Run focused widget tests and `flutter analyze`.

### Task 2: Home feed and source-bounded Ask/procedure flow

**Files:**
- Create: `apps/mobile_flutter/lib/features/guidance/remote_poa.dart`
- Create: `apps/mobile_flutter/test/remote_poa_test.dart`
- Create: `apps/mobile_flutter/lib/widgets/source_block.dart`
- Create: `apps/mobile_flutter/lib/widgets/community_block.dart`
- Modify: `apps/mobile_flutter/lib/features/home/home_screen.dart`
- Create: `apps/mobile_flutter/lib/features/ask/ask_screen.dart`
- Create: `apps/mobile_flutter/lib/features/procedure/procedure_screen.dart`

**Interfaces:** `getRemotePoaGuidance({required bool citizen, required bool casesPoa})` returns a typed supported/limited result with source title, URL, publication date, and check date.

- [ ] Test supported scope and abstention boundaries.
- [ ] Implement home feed with an honest empty community state and only the supported procedure entry.
- [ ] Implement Ask, procedure details, separate source block, unavailable AI state, and journey save CTA.
- [ ] Verify source and community visual surfaces differ by shape and border as well as labels.

### Task 3: Community screens, journeys, profile, and settings

**Files:**
- Create: `apps/mobile_flutter/lib/features/experience/experience_screen.dart`
- Create: `apps/mobile_flutter/lib/features/share/share_screen.dart`
- Create: `apps/mobile_flutter/lib/features/journeys/journeys_screen.dart`
- Create: `apps/mobile_flutter/lib/features/profile/profile_screen.dart`
- Create: `apps/mobile_flutter/test/community_screens_test.dart`

**Interfaces:** screen selection is local state; share drafts and checklist progress remain in memory and visibly demo-only; profile type is optional and never gates browse.

- [ ] Test empty experience feed/detail, explicit share review, no publication claim, optional profile, and transient journey progress.
- [ ] Implement Experience detail empty state and structured Share/Review screens without invented stories.
- [ ] Implement source-backed local journey checklist and optional profile/language settings.
- [ ] Ensure AI surface and paid-partner card are absent unless live integrations/data exist; show honest unavailable partner state.

### Task 4: Accessibility, visual validation, and handoff

**Files:** Modify `README.md`, `docs/IMPLEMENTATION_STATUS.md`, and add/update mobile docs as required.

- [ ] Run `dart format`, `flutter analyze`, widget tests, and an Android debug build if the SDK/target is available.
- [ ] Inspect phone-width English and Arabic screens; check touch targets, RTL, keyboard/focus, and safe areas.
- [ ] Record unavailable tools/device limitations and prototype boundaries accurately.
- [ ] Keep the Next.js prototype intact as a reference; do not deploy or collect user information.

