# agentwork suite: rail slots

**Purpose:** The pages this suite hands to the right rail: APIs, Storage, Security, Agent prompt, Agent working. They are built by `makeSuiteSlots` (src/components/kit) from `facts.ts`, the one file that says what the suite does.

**Public API:** `agentworkSlots`, exposed as `suiteSurface.slots` through `renderer/index.ts`.

**Rules:**
- `facts.ts` states only what the code really does; update it when the suite changes.
- Facts and counts only; never message text, tokens or keys.
- Every file <= 120 lines.
- The control page slot is added when the control page moves into the suite.

**Test:** `npx vitest run tests/ui/suite-slots`
