# Slack suite: ipc

**Purpose:** The IPC handlers for Slack data the settings screens read (workspaces of a profile, channels of a workspace, channel history).

**Public API:** `registerSlackDataIpc(deps)`, exported through the suite door. The app passes its token store and its `handleInvoke`.

**Rules:**
- The suite never imports `ipcMain` or the app's IPC helper; registration goes through the injected `handleInvoke`.
- A workspace without a stored token answers with an empty list, never an error.
- Every file <= 120 lines.

**Test:** `npx vitest run tests/unit/suites-collection/slack-data-ipc.test.ts`
