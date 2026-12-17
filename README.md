# Ma’aya

A free, bilingual (Arabic and English) guide to public services and everyday life in Egypt, for Egyptians, residents, migrants and visitors. Its AI assistant answers only from dated official sources, cites every sentence, and says "not covered" instead of guessing. Live at https://maayaapp.com.

## Requirements

- Node.js 24 LTS (Next.js requires Node.js 20.9 or newer).
- npm.
- PostgreSQL for accounts and community features (optional for local development).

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

## How answers work

- **Sources only.** The assistant answers from reviewed snapshots of official pages (62 today, in `data/source-snapshots.json`). Each source has a last-checked date and a review-by date. A source past its review-by date is skipped, so expired information is never used.
- **Allowlisted hosts.** Sources must come from an allowlist of official or human-reviewed trusted publishers (`src/knowledge/sources/allowlist.ts`). Adding a host is a human decision, recorded with who added it and when.
- **Every sentence cited.** The model (Claude, via the Anthropic SDK) must end every sentence with the id of the source it came from. `checkAnswer` in `src/ai/answer.ts` rejects any reply with an uncited sentence or an unknown source. A rejected reply is never shown.
- **Honest gaps.** If the sources do not answer the question, the person sees "not covered" or the checked sources themselves, not a guess.
- **Egyptian Arabic and Franco-Arabic.** Questions in dialect and in Latin-script Arabic are routed to the right services before retrieval.

## Privacy and safety

- The question text is never logged or stored by the agent endpoint.
- Questions that contain personal details, such as ID numbers, are refused before any model call.
- Rate limits cap calls per minute and per day (`src/infrastructure/http/rate-limit.ts`).
- AI summaries can be switched off with `AI_SUMMARY_ENABLED=false`; the checked sources are then shown on their own.
- The assistant does not give legal advice and is not an official government service.

## Current boundaries

Coverage is limited to the procedures in the source snapshots; anything else gets "not covered". The web app runs on Next.js; Android and iOS builds are packaged with Capacitor (`npm run build:native`). There is no integration with any government system, and nothing is submitted to a government body on the user's behalf.

## Environment

Copy `.env.example` to `.env.local` and fill in the services you need. Without a model API key, the app shows the checked sources without an AI summary. Keep secrets out of browser code and version control.

Check that source snapshots are still current with `npm run sources:check`.

## License

GNU Affero General Public License v3.0. See [LICENSE](LICENSE).
