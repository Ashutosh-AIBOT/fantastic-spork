# Slack suite: main

**Purpose:** The Slack child agent. It answers A2A requests from the card's Xomni (send a message, read a channel, list channels) after checking the permission and the channel's agent read/write flag.

**Public API:** `createSlackChildAgent(port)`, `SlackPort` (what the app must provide), `createSlackPort(deps)` (`port-factory.ts`, builds the port from the app's project store and chat service). Exposed through the suite's `index.ts`.

**Rules:**
- Never import the app shell; everything it needs comes through `SlackPort`.
- Check permission and channel access before calling the port.
- Return `ok`, `denied` or `error`; never throw for an expected refusal.
- Every file <= 120 lines.

**Test:** `npx vitest run tests/unit/suites-collection`
