# Slack suite: renderer

**Purpose:** Screens of the Slack suite. Today: the Agent API key page, which shows which key the tab's agent uses (tab, then card, then global) and lets the user set or remove a key for this tab only.

**Public API:** `AgentKeyPanel({ projectId, tabId, tabLabel })`, `TeamSlackSettings` (the global "Our Slack" connect screen, `team-settings/`). Exposed through `renderer/index.ts`; mounting it in the right rail is ticket E05 (left).

**Rules:**
- Only masks are held in the screen; the key is cleared from the field after saving.
- Talk to the app only through `window.api`; never import the shell.
- Every file <= 120 lines.

**Test:** `npx vitest run tests/ui/powers`
