# Microsoft Teams full control

**Purpose:** Everything Microsoft Teams: session, observability, control page, logs and cache, child agent, permissions, health.

**Public API:** `index.ts` (after move).

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Folder has `suite.json`, `AGENTS.md`, `index.ts`, `main/`, `renderer/`, `shared/`, `tests/`.
- A full-control suite must provide: session, observability, control-page, logs, agent, permissions, health.
- Send, scrape or act only after a permission check; log exactly one terminal event per call.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/teams-reader/*`, `main/platforms/teams`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
