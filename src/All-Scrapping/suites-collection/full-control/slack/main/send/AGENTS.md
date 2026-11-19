# Slack suite: send

**Purpose:** What can go wrong when the agent posts to Slack, said in plain words (`slack-send-errors.ts`). The send itself still runs in `src/main/dashboard/chat-send/slack-send.ts` (tied to the app's chat environment).

**Public API:** the error helpers in `slack-send-errors.ts`.

**Rules:**
- A failed send is reported with Slack's own reason; never turned into a success.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/slack-send`
