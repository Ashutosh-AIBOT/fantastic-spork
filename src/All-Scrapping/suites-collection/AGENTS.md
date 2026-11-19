# Suites collection

**Purpose:** One folder per suite. A suite gives a website its powers. Three groups; all isolated from each other.

**Public API:** `src/registry.json` lists `group/folder`; each folder has `suite.json`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Folder has `suite.json`, `AGENTS.md`, `index.ts`, `main/`, `renderer/`, `shared/`, `tests/`.
- A full-control suite must provide: session, observability, control-page, logs, agent, permissions, health.
- **Surface rule:** everything a suite draws (control page, agent, agent logs, APIs and storage, tab observability and security) is shown only when the card has the suite's power switched on. With the power off the host shows the page's own information, one plain message and Add Power, nothing of the suite. Cards without a powers record (older cards) keep every suite.
- **One home:** the screens, agent, logs and observability sections of a suite live in its own folder (`renderer/` and `main/`); the host never hard-codes a suite's screens. A suite that provides `control-page` has a `renderer/index.ts` door.
- **No leaks:** a suite's data (messages, channels, tokens) is read only through its own `main/` code, after the power and permission check.
- Send, scrape or act only after a permission check; log exactly one terminal event per call.
- Every file <= 120 lines; one job per file.

**Layout:** each suite folder holds `suite.json`, `index.ts` (main-process door), `main/` (api, reader, platform adapter, child agent), `renderer/` (screens, own door `renderer/index.ts`) and `shared/`. Slack, WhatsApp, Teams and AgentWork are moved in. Shared contracts stay in `src/shared`.

**How to add:** copy `_template/`, edit `suite.json`, add `group/folder` to `src/registry.json`, then run `npm run gen:collections` (writes `src/All-Scrapping/suites-collection/index.ts`; `npm run verify:collections` checks it).

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
