# AgentWork full control

**Purpose:** Everything AgentWork: session, observability, control page, logs and cache, child agent, permissions, health.

**Public API:** `index.ts` (after move).

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Folder has `suite.json`, `AGENTS.md`, `index.ts`, `main/`, `renderer/`, `shared/`, `tests/`.
- A full-control suite must provide: session, observability, control-page, logs, agent, permissions, health.
- Send, scrape or act only after a permission check; log exactly one terminal event per call.
- Every file <= 120 lines; one job per file.

**Layout:** `main/` portal client, session and IPC (door: `index.ts`); `renderer/` the control panel and `@agentwork` command (door: `renderer/index.ts`). Shared types stay in `shared/contracts/agentwork`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
