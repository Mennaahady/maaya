<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project map

Ma'aya is one Next.js app, also wrapped for Android and iPhone with Capacitor.

| Folder in `src` | What belongs there | Rule |
|---|---|---|
| `app/` | Pages and API routes | Route addresses are public: installed apps call them, so never rename one |
| `components/` | Screens and their copy, in English and Arabic | Nothing below it may load a screen |
| `features/` | One folder for each thing a person can do: places, journey, share, partners, plus and so on | No screens |
| `knowledge/` | Reviewed content: services, steps, fees, sources, guides | Works with no model and no server: never loads `ai/` or `infrastructure/` |
| `ai/` | Answering with a model | Only `providers/` loads a model library; `verify/` checks what a model wrote |
| `infrastructure/` | Database, accounts, phone features, request limits | No screens |
| `shared/` | Language and site basics | Loads no other layer |

`src/test/layers.test.ts` enforces these rules. `docs/AGENT.md` explains how an answer is made.

## Before you say a change works

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run build:native   # needs the placeholder settings in .github/workflows/ci.yml
```

The free tests never call a paid model. `src/ai/live-eval.test.ts` does, and runs only when a person sets `MAAYA_LIVE_EVAL=1`.

## Privacy rules

- Never log, store or put in an address what a person typed. A question reaches a model only after they agree.
- A question that looks like it holds personal details is refused before any model sees it.
- Location is asked for only when the person presses the button, and stays on the device.
- A story is public only after a moderator approves it.
- Keys live in environment settings. None in the repository, which is public.

## Content rules

- Never add a step, fee, date or eligibility rule that the source page does not state.
- Code owns fees, eligibility, deadlines, documents and emergency numbers. A model may explain them, never invent them.
- A new source site is a person's decision (`src/knowledge/sources/allowlist.ts`).
- Review dates and how to renew them: `docs/OPERATIONS.md`, "Source review". `npm run sources:due` lists what is coming up.
