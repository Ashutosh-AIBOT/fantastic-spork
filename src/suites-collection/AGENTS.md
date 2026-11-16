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

**Code today (until it moves):** Slack/Teams/WhatsApp in `main/platforms/*`, `main/slack-reader`, `teams-reader`, `whatsapp-reader`; manifests in `shared/suites/builtin`.

**How to add:** copy `_template/`, edit `suite.json`, add `group/folder` to `src/registry.json`, then run `npm run gen:collections` (writes `src/suites-collection/index.ts`; `npm run verify:collections` checks it).

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
