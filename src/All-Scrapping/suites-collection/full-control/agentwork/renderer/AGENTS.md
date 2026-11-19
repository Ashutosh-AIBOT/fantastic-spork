# AgentWork control panel (renderer)

**Purpose:** Per-card control for the AgentWork portal: connection status and sign-in, agent list and creation, the five audit runs, live run events, API info. Shown in the Xomni "agentwork" mode in place of the old placeholder.

**Interface:** `<AgentWorkPanel projectId projectName />`; state in `useAgentWorkStore` (keyed by card id). Import from `suites-collection/full-control/agentwork/renderer`.

**Rules:** every message comes from a real portal result. A failed call is shown as failed; a run is "Finished" only when the portal reported an end event, and is never described as passed. Offline/signed-out states are explicit; no placeholder roster. One file per tab; files <= 300 lines.

**Test:** `npx vitest run tests/unit/agentwork tests/ui/agentwork`.
