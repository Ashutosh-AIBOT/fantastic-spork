# Slack suite: poller

**Purpose:** The token-only poller the dashboard sync uses: channel history with threads expanded, post, auth.test and the user name map, with 429 retries and a 20 s timeout per call.

**Public API:** `SlackPoller`, `isSlackAuthFailure`, `slackPermalink`, `PollFetchResult`, exported through the suite door.

**Rules:**
- Every call goes through `callApi` (rate limiter, bounded 429 retries); one job per file.
- A thread that cannot be read must not lose its parent message.
- Behaviour matches the old `src/main/dashboard/slack-poller.ts` exactly (moved, not rewritten).
- Every file <= 120 lines.

**Test:** `npx vitest run tests/unit/dashboard-slack-poller.test.ts tests/unit/audit-slack-throttle.test.ts`
