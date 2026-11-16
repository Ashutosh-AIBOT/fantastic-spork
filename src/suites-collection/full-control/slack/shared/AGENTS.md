# Slack suite: shared

**Purpose:** Types and pure rules used by the Slack agent and its screens: the permission each intent needs, and how a typed channel is matched.

**Public API:** `SLACK_INTENT_PERMISSION`, `isSlackIntent`, `findAccess`, `SlackChannelAccess`.

**Rules:**
- Pure functions and types only; no Electron, no DOM.
- Permission names must match `permissions` in `suite.json`.
- Every file <= 120 lines.

**Test:** `npx vitest run tests/unit/suites-collection`
