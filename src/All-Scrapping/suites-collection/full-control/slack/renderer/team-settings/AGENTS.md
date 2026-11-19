# Slack suite: team-settings

**Purpose:** The global "Our Slack" settings screen: connect the team's own Slack workspace once (pick one already connected, or paste a bot token), see its status, replace the token or disconnect.

**Public API:** `TeamSlackSettings` (default component), exported through `renderer/index.ts`.

**Rules:**
- Talk to the app only through `window.api.dashboard`; never import the shell.
- The token is verified in the main process and never sent back to the window.
- Markup, class names and texts match the old `freelancer/renderer/TeamSlackSettings.tsx` exactly (moved, split by job).
- Every file <= 120 lines.

**Test:** `npx vitest run tests/ui/slack`
