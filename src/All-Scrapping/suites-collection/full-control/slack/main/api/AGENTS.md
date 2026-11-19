# Slack suite: api

**Purpose:** Talking to Slack's API and storing its tokens: sign-in (OAuth), API calls with a time limit, and the encrypted token store.

**Public API:** `TokenStore`, the Slack API functions and the OAuth flow, exported through the suite door.

**Rules:**
- Tokens are encrypted with the operating system's secure storage and the file is readable only by the user.
- Every network call has a time limit; a failure is returned or thrown with Slack's own reason, never hidden.
- Existing files over 120 lines are grandfathered and may only shrink.

**Test:** `npx vitest run tests/unit/oauth-flow.test.ts tests/unit/slack-api-timeout.test.ts`
