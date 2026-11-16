# Suites collection

**Purpose:** One folder per suite. A suite gives a website its powers. Three groups; all isolated from each other.

**Public API:** `src/registry.json` lists `group/folder`; each folder has `suite.json`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Folder has `suite.json`, `AGENTS.md`, `index.ts`, `main/`, `renderer/`, `shared/`, `tests/`.
- A full-control suite must provide: session, observability, control-page, logs, agent, permissions, health.
- Send, scrape or act only after a permission check; log exactly one terminal event per call.
- Every file <= 120 lines; one job per file.

**Layout:** each suite folder holds `suite.json`, `index.ts` (main-process door), `main/` (api, reader, platform adapter, child agent), `renderer/` (screens, own door `renderer/index.ts`) and `shared/`. Slack, WhatsApp, Teams and AgentWork are moved in. Shared contracts stay in `src/shared`.

**How to add:** copy `_template/`, edit `suite.json`, add `group/folder` to `src/registry.json`, then run `npm run gen:collections` (writes `src/suites-collection/index.ts`; `npm run verify:collections` checks it).

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
