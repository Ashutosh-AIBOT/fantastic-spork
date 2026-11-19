# Slack suite: channels

**Purpose:** `useSlackChannels`, the hook that lists a card's Slack channels for the screens.

**Public API:** `useSlackChannels`.

**Rules:**
- Talk to the app only through `window.api`; never import the shell.
- Every file <= 120 lines.

**Test:** `npx vitest run tests/ui`
