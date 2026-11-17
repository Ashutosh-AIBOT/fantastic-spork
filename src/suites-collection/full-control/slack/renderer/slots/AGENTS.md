# Slack suite: rail slots

**Purpose:** The pages Slack hands to the right rail: APIs, Storage, Security, Agent prompt, Agent working. Built from `src/components/kit`.

**Public API:** `slackSlots`, exposed as `suiteSurface.slots` through `renderer/index.ts`.

**Rules:**
- Show facts and counts only; never message text, tokens or keys.
- Talk to the app only through `window.api` (through the kit hooks).
- Every file <= 120 lines; one job per file.
- The control page slot is added when the control page moves into the suite (stage S3).

**Test:** `npx vitest run tests/ui/suite-slots`
