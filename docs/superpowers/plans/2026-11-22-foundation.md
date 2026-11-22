# Mashya Foundation Implementation Plan

> **For agentic workers:** Required implementation workflow: superpowers:executing-plans.

**Goal:** Establish a minimal maintainable foundation for the approved bilingual, people-powered everyday-life guide.

**Architecture:** Next.js/React/TypeScript responsive application with modular server-side seams and PostgreSQL migration baseline. No model API calls, sensitive-data collection, official submissions, paid services, or deployment in this phase.

**Tech Stack:** Node.js 24 LTS, npm, Next.js 16, TypeScript, PostgreSQL SQL migrations, provider-neutral session boundary.

**Spec:** `docs/PRODUCT_VISION.md`, `docs/PRD.md`, `docs/MVP_SCOPE.md`, `docs/TECHNICAL_ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/UX_SPEC.md`, `docs/RISKS_AND_ASSUMPTIONS.md`.

## Global Constraints

- Pilot question cluster and city remain open; the shell is everyday-life and community-first.
- Arabic RTL and English LTR are required.
- No national ID, passport, health, bank, or identity document intake.
- No government submission, affiliation claims, unrestricted model browsing, paid services, or production deployment.
- Keep community experience, supporting reference, and AI summary distinctions visible.

## Review Focus

- Arabic mixed with English URLs/numbers uses the correct direction and remains legible.
- Small screens do not require horizontal scrolling for primary content.
- Anonymous sessions cannot view admin screens.
- Secrets remain server-side and absent from client bundles.
- The UI does not solicit identity numbers or file uploads.

---

### Task 1: Application shell

**Files:** `package.json`, lockfile, `tsconfig.json`, Next config, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`, `.env.example`, `README.md`, UI tests.

**Interfaces:** Run via `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`.

- [ ] Write a failing home-screen test for title, language selector, and problem description entry.
- [ ] Run it and observe the missing shell failure.
- [ ] Implement a semantic, accessible, mobile-first Next app shell with no sensitive intake.
- [ ] Run focused tests, lint, typecheck and production build.

### Task 2: RTL/LTR behavior and shell translations

**Files:** `src/lib/i18n/messages.ts`, `src/lib/i18n/direction.ts`, app layout/CSS, unit and UI tests.

**Interfaces:** `getDirection(language: "ar" | "en"): "rtl" | "ltr"`.

- [ ] Test Arabic RTL, English LTR, and language-specific shell labels; observe failure.
- [ ] Implement dictionary, explicit document `lang`/`dir`, and restrained design tokens.
- [ ] Run tests, lint, typecheck; manually inspect RTL/mobile/keyboard use.

### Task 3: Database migration boundary

**Files:** `db/migrations/0001_initial.sql`, `db/README.md`, `src/lib/db/connection.ts`, schema invariant tests, `.env.example`.

**Interfaces:** Versioned SQL migration metadata only; full product entities deferred until vertical-slice validation.

- [ ] Test migration versioning, foreign-key enforcement, and absence of identity-document fields; observe failure.
- [ ] Add repeatable migration metadata SQL and a server-only PostgreSQL connection seam.
- [ ] Run static migration checks; run apply/repeat checks if local PostgreSQL is available and record limitations otherwise.

### Task 4: Provider-neutral authorization seam

**Files:** `src/lib/auth/types.ts`, `src/lib/auth/server.ts`, protected `/admin` route, auth tests.

**Interfaces:** `requireRole(role)` fails closed for unauthenticated sessions; no provider is selected in this phase.

- [ ] Test anonymous, regular-user, moderator, and admin access; observe failure.
- [ ] Implement server-only role guard and protected placeholder route.
- [ ] Run tests and confirm public home remains accessible.

### Task 5: Quality and handoff

**Files:** package scripts, README, `docs/FOUNDATION_CHECKLIST.md`.

- [ ] Test server-only secret access and absence of sensitive-document intake.
- [ ] Add test, lint, typecheck, and build commands; CI only if hosting is selected.
- [ ] Run all verification and record results; manually check responsive RTL/LTR and keyboard flow.

## Plan self-review

Covers the approved foundation only. Authentication vendor, hosting, real user tables, AI retrieval, moderation workflows, uploads, and external integrations remain deferred. The `executing-plans` helper scripts require WSL, which is unavailable in this desktop environment; maintain the task ledger manually and preserve RED/GREEN evidence in test runs.

