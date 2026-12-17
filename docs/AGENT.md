# How the assistant answers

One question goes through these steps, in order. All of it runs on the server, behind `/api/agent`, so a change here reaches the website and both phone apps with a web deploy.

```
question
  → rate limit, language, Plus lock, today's free questions      handler.ts
  → personal details? refused before any model is called         answer.ts
  → a plain fee question? answered from the fee list, no model   direct.ts
  → agent: a small model searches and opens services             loop.ts
      if it cannot finish with cited sources:
  → keyword search, then a router model picks services           route.ts
  → one-step answer written from those passages                  answer.ts
  → every sentence must cite a source it was given               checkAnswer
  → emergency numbers added when the person is in trouble        urgent.ts
```

Every model call shares one limit per question, 10 calls and 30 seconds (`agent/budget.ts`). When it runs out, or the person has gone, the call in progress is stopped and they get the reviewed steps.

A reply that fails the check (a missing citation, a number the cited passage does not have, or the wrong language) is never shown. The person gets the reviewed steps as written, or "not covered".

## Where things are

| What | File in `src` |
|---|---|
| Every instruction a model is given | `ai/prompts.ts` |
| Model names and request settings (the only file that loads a provider's library) | `ai/providers/anthropic.ts` |
| The check of what a model wrote against the passages | `ai/verify/` |
| Services, steps, fees | `knowledge/procedures/` |
| Words that mean the same thing, in English, Arabic and Franco | `features/search/concepts.ts` |
| Keyword search, used alone when no model may be called | `features/search/search.ts` |
| Reviewed passages and their sources | `knowledge/sources/` |

## Tests

| Test | What it proves | Cost |
|---|---|---|
| `ai/question-bank.test.ts` | Real questions reach the right service by keywords | Free |
| `ai/trilingual.test.ts` | Each question in `ai/eval-questions.ts` works in English, Arabic and Franco | Free |
| `ai/stress.test.ts` | A badly behaved model reply ends safely | Free |
| `ai/eval-offline.test.ts` | The question bank names real services; emergencies, follow-ups and out-of-date sources behave | Free |
| `ai/direct.test.ts`, `ai/budget.test.ts` | Fee answers, and the limit on calls and time | Free |
| `ai/live-eval.test.ts` | The same questions through the real models | Paid, skipped unless asked |

The real-model test:

```powershell
$env:MAAYA_LIVE_EVAL = 'dry'   # no calls: checks the test and estimates the price
npx vitest run src/ai/live-eval.test.ts
```

Set `MAAYA_LIVE_EVAL` to `1`, with `ANTHROPIC_API_KEY` in the same terminal, for real calls. `MAAYA_EVAL_OUT` names a file for the full report, which shows every answer. Read the answers, not only the score: the score checks which service was used, not whether the Arabic reads well.

## When a question misses

1. Add it to `agent/eval-questions.ts` in all three languages and watch it fail.
2. Add the missing words to `search/concepts.ts` or to the service's `keywords`. Prefer whole phrases: a single new word can change other searches (`القطر` is the train and not only Qatar).
3. Run `npm test`. After a keyword change, refresh the preview list with `npx vitest run src/knowledge/procedures/preview.test.ts -u`.

## Switches

| Setting on the server | Effect |
|---|---|
| `MAAYA_DIRECT_ANSWERS=0` | Fee questions go to the model, as before |
| `MAAYA_AGENT_LOOP=0` | The one-step answer runs without the agent |

## Sources falling due

`npm run sources:due` lists sources past their review-by day or due within 30 days. Read the page again before moving a day.

## Before and after, 17 December 2026

Measured without paid calls, on the question bank (version 2):

| | Before | After |
|---|---|---|
| The 15 emergency examples that show the numbers | 1 | 15 |
| Model calls for a plain fee question | about 3 | 0 |
| Most model calls one question can take | no shared limit | 10 |
| Longest wait for models | no limit of our own | 30 seconds |

Not measured: accuracy, speed and cost with the real models after these changes. Run the real-model test for that. The emergency examples were written while the detector was being fixed, so 15 of 15 shows those cases are covered, not that every wording is.
