# Chat send (main/dashboard)

**Purpose:** Send one chat message from a project card: check it, find which platform owns the channel, send through that platform, record it locally.

**Interface:** `sendChatMessage(env, payload)`, `ChatSendEnv`, channel matching helpers. Import from `main/dashboard/chat-send`.

**Rules:** the chat service supplies everything through `ChatSendEnv` (no globals); one file per platform path (`browser-send.ts` for WhatsApp and Teams, `slack-send.ts` for Slack); channel matching lives in `channel-match.ts` on top of `channel-permissions.matches`; agent sends must pass the agent-write check before anything is sent; files <= 120 lines.

**Test:** `npx vitest run tests/unit/chat-send tests/unit/slack-send tests/unit/chat-service-multiplatform.test.ts`.
