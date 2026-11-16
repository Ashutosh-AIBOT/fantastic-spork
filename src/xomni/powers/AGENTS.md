# xomni/powers

**Purpose:** Which suites are on for this card; refuses actions when a power is off.

**Public API:** `isPowerOn(cardId, suiteName)`, `requirePower(...)`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code here:** `channel-permissions` (who may write where). **Still in `main/dashboard`:** `chat-action-guard`; the power model itself is `shared/powers`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
