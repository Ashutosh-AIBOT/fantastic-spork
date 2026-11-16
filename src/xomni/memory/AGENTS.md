# xomni/memory

**Purpose:** Per-card memory and history. Reads and writes only that card's own store.

**Public API:** `readMemory(cardId)`, `appendMemory(cardId, item)`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/dashboard/chat-history-file.ts`, `history-store.ts`, `chat-context.ts`, `chat-retrieval.ts`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
