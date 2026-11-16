# Chat read (main/dashboard)

**Purpose:** Read side of a project card's chat: find the right stored messages for a channel, page them, turn each into what the panel shows, and report Slack token health.

**Interface:** `loadChatMessages(env, payload)`, `chatTokenStatus(env, projectId)`, `toChatMessage`, `selectChatPage`, `isDisplayable`. Import from `main/dashboard/chat-read`.

**Rules:** the chat service supplies everything through small env objects (no globals); one job per file (`load.ts` find and load, `page.ts` paging, `to-chat-message.ts` mapping, `token-status.ts`); WhatsApp and Teams messages may be stored under an alternate workspace id, so loading tries both; files <= 120 lines.

**Test:** `npx vitest run tests/unit/chat-read tests/unit/chat-service-multiplatform.test.ts`.
