# Meshwarmate

A playful, people-powered bilingual guide to everyday life in Egypt. This local concept preview includes an explicitly source-bounded Get Help flow and prototype-only community and journey surfaces.

## Requirements

- Node.js 24 LTS (Next.js requires Node.js 20.9 or newer).
- npm.
- PostgreSQL only for upcoming data-backed features; no external database is needed to view the current shell.

## Local development

```powershell
npm install
npm run dev
```

Open <http://localhost:3000>.

## Quality checks

```powershell
npm test
npm run lint
npm run typecheck
npm run build
```

## Current boundaries

This is a prototype. The remote power-of-attorney-for-cases flow cites its MCIT source; no other procedure coverage is implied. Community stories and partner offers are empty, and journey progress is local demo state only. Nothing is submitted or durably saved. Do not enter identity numbers or private documents. No AI provider, authentication service, database persistence, production hosting, or government integration is configured.

## Environment

Copy `.env.example` to `.env.local` only when a server-side service is integrated. Keep secrets out of browser code and version control.

