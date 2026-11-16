# xomni/chat

**Purpose:** Conversation turns: build the prompt, call the model, return the answer.

**Public API:** `runTurn(card, message)`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code here:** `ai-personas`, `ai-ans`, `chat-prompts`. **Still in `main/dashboard` (needs interfaces to the app's stores first):** `chat-service`, `project-chat-service`, `chat-send/`, `chat-read/`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
