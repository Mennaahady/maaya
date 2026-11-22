# Mashya Core Experience Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Turn Mashya’s existing shell into a logo-led, bilingual prototype of Get Help, Share Your Experience, and Learn From Others, with one accurately bounded official-source workflow.

**Architecture:** Keep the existing Next.js client home and message catalog. Add isolated pure domain helpers for source-bounded guidance and prototype interaction state; do not introduce auth, model APIs, database-backed claims, or paid partners in this slice. Use the supplied logo unchanged and distinguish demo-only behavior in the UI.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, existing Vitest/Testing Library, CSS.

**Spec:** `docs/PRD.md`, `docs/UX_SPEC.md`, `docs/MVP_SCOPE.md`, `docs/USER_JOURNEYS.md`, `docs/COMMUNITY_MODERATION_SPEC.md`, `docs/superpowers/specs/2026-11-22-mashya-brand-refresh-design.md`.

## Global Constraints

- No AI provider, authentication, database persistence, real user reports, partner offers, or deployment is configured.
- Never claim prototype data was saved, sent, published, or verified by Mashya.
- Use the Egyptian citizen remote general power-of-attorney-for-cases workflow only, supported by the linked MCIT source; abstain for other POA types and non-citizens.
- Do not invent exact fees, durations, documents, office details, or eligibility beyond the cited source.
- No identity-document intake, government submissions, or attachments.
- Preserve English LTR and Arabic RTL; user profile remains optional.

## Review Focus

- Arabic/English switching changes all visible interface copy and document direction.
- Unsupported procedure type or non-citizen context receives an honest source limitation.
- No experience or partner fixture appears as real activity.
- Keyboard users can operate dialogs, forms, navigation, and checklist controls with visible focus.
- Narrow mobile screens do not overflow horizontally or hide the primary actions.

---

### Task 1: Bilingual product shell and logo-led visual system

**Files:**
- Create: `public/mashya-logo.png`
- Create: `src/components/home-screen.test.tsx`
- Modify: `src/components/home-screen.tsx`
- Modify: `src/lib/i18n/messages.ts`
- Modify: `src/app/globals.css`

**Interfaces:** Preserve `HomeScreen()` and `Language` (`'en' | 'ar'`). Add translated labels for the four primary actions and user-facing states.

- [x] Add tests for brand, four actions, language switch, and direction.
- [x] Run focused test and confirm the new expectations fail.
- [x] Implement layout, copy, and unchanged supplied logo asset.
- [x] Run focused test, lint, and typecheck.

### Task 2: Source-bounded Get Help workflow

**Files:**
- Create: `src/lib/guidance/remote-poa.ts`
- Create: `src/lib/guidance/remote-poa.test.ts`
- Modify: `src/components/home-screen.tsx`
- Modify: `src/lib/i18n/messages.ts`

**Interfaces:** `getRemotePoaGuidance(input: { citizen: boolean; poaType: 'cases' | 'other' }): GuidanceResult`; result includes source URL/title/date and either supported steps or a limitation.

- [x] Test the in-scope case and abstention boundaries.
- [x] Run tests and confirm they fail before implementation.
- [x] Implement the source-linked result and accessible help panel.
- [x] Run focused tests and confirm unsupported contexts never receive the case workflow.

### Task 3: Community and journey prototype states

**Files:**
- Modify: `src/components/home-screen.tsx`
- Test: `src/components/home-screen.test.tsx`
- Modify: `src/components/home-screen.tsx`
- Modify: `src/lib/i18n/messages.ts`
- Modify: `src/app/globals.css`

**Interfaces:** Local component state only. Checklist can be interacted with for demonstration; contribution submit only shows pending-moderation prototype copy; Learn From Others shows a genuine empty state; partner surface says no approved offers yet.

- [x] Test empty, moderation, and no-offer disclosures.
- [x] Run tests and confirm they fail before implementation.
- [x] Add keyboard-operable panels with explicit prototype/privacy disclosures.
- [x] Run tests, lint, typecheck, and production build.

### Task 4: Integration review and handoff

**Files:** Modify `docs/IMPLEMENTATION_STATUS.md`, `README.md`.

- [x] Record which prototype screens work and which integrations remain absent.
- [x] Run all requested verification commands.
- [x] Inspect desktop and mobile preview in English and Arabic; fix material layout or direction defects.
- [x] Keep no deployment, payment, provider key, or real user data in the handoff.
