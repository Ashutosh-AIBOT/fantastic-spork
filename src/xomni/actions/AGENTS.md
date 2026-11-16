# xomni/actions

**Purpose:** Turn a message into an intent (schedule, send, scrape) and run it through powers.

**Public API:** `detectIntent(text)`, `runIntent(intent)`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code here:** `agent-channel-resolver`, `schedule-action`. **Still in `main/dashboard` (needs interfaces to the app's stores first):** `agent-actions/`, `agent-action-detector`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
