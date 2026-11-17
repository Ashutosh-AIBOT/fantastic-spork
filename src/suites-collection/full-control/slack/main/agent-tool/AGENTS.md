# Slack suite: agent-tool

**Purpose:** `AgentSlackTool`: read a channel, post as the agent, scrape now and schedule recurring scrapes for a card. The app hands it its chat service and sync engine; the suite never imports them.

**Public API:** `AgentSlackTool` and its result types, exported through the suite door.

**Rules:**
- Never import the app shell; the services come in through `AgentSlackToolDeps`.
- A failure is returned as `{ ok: false, error }`, never thrown.
- Behaviour matches the old `src/main/services/agent-slack-tool.ts` exactly (moved, split by job).
- Every file <= 120 lines.

**Test:** `npx vitest run tests/unit/suites-collection/agent-slack-tool.test.ts`
