# full-control

**Purpose:** Complete control of one app: agent, observability, control page, logs and sessions, split view. Folders: slack, whatsapp, teams, agentwork.

**Public API:** Each child folder has `suite.json`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
