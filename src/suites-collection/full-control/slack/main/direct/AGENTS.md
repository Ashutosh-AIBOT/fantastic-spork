# Slack suite: direct

**Purpose:** The direct Web API engine: `SlackApiClient` (token + cookie) lists channels, reads history and threads, posts messages, and keeps the user id to name cache.

**Public API:** `SlackApiClient`, `slackUserCache`, `initSlackUserStore`, `saveSlackUserStore`, `normalizeHistoricalDeltaUsers` and the types in `types.ts`, exported through the suite door.

**Rules:**
- Every call goes through `callSlackApi` (rate limiter, 429 handling); one job per file.
- The suite keeps its own `SlackStoredMessage` shape; it never imports the app's message store.
- Behaviour matches the old `src/main/dashboard/slack-api-client.ts` exactly (moved, not rewritten).
- Every file <= 120 lines.

**Test:** `npx vitest run tests/unit/slack-api-client.test.ts tests/unit/dual-engine-end-to-end.test.ts`
