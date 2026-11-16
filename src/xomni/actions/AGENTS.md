# xomni/actions

**Purpose:** Turn a message into an intent (schedule, send, scrape) and run it through powers.

**Public API:** `detectIntent(text)`, `runIntent(intent)`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/dashboard/{agent-action-detector,agent-action-engine,schedule-action}.ts` (engine is 708 lines, split)

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
