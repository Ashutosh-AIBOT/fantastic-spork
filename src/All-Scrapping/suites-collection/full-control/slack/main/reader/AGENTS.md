# Slack suite: reader

**Purpose:** Reads the signed-in Slack page (messages, channels) and finds the session credentials the Direct API needs, and posts through the page when the API cannot.

**Public API:** `SlackReaderView`, `sessionTokenExtractor`, exported through the suite door.

**Rules:**
- Never log message text, tokens or cookies.
- Scripts injected into the page cannot call app helpers; keep them self-contained.
- Existing files over 120 lines are grandfathered and may only shrink.

**Test:** `npx vitest run tests/unit/slack-reader.test.ts tests/unit/session-token-extractor.test.ts`
