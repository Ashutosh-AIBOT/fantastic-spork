# xomni/chat

**Purpose:** Conversation turns: build the prompt, call the model, return the answer.

**Public API:** `runTurn(card, message)`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/dashboard/chat-service.ts` (937 lines, split), `chat-prompts.ts`, `ai-personas.ts`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
