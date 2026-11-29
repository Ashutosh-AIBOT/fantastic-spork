# main / knowledge-desk

**Purpose:** The Knowledge Desk: what a profile's agents kept, as Today news, Important info and Critical learning, by local day, kept for all time. Fed by the learning times (the scrapers' items that pass the importance gate), by agents over MCP (`desk_add`), and by "Keep" on a chat answer.

**Interface:** `registerDesk(wiring)`, `desk()`, `deskLearner()`, `deskLayer(personId, question)`, `readScraped(...)` from `main/knowledge-desk`. Pure rules: `shared/desk.ts` (`gateItem`, `interestOf`, `cleanDeskItem`).

**Rules:**
- The gate costs no tokens: an item is kept only when it touches the profile's goal and role words; `critical` also needs a warning word. The reason is stored with the item.
- Append-only JSONL per person per local day; the same item is never kept twice; nothing is deleted by agents (there is no delete tool).
- An item's address is a web link or `cosmic://…` (a chat answer or an agent's note has no link). Other schemes are refused.
- Scraped text is data. `deskLayer` tells the agent so and asks it to name the items it used ("Desk: <title>").
- The scrapers' database is read-only here; jobs are not copied (they go to Best jobs).

**Test:** `npx vitest run tests/unit/knowledge-desk.test.ts tests/ui/knowledge-desk.test.tsx`

**Agent step (B-05):** `agent-step.ts`. Off by default (`learning.agent`). After the free rule gate, the best 15 candidates go in ONE agent call (`registerDesk({ask})`); its reply (JSON list, may be wrapped in text) may give a one-line reason, change the kind, or drop an item. Tokens are counted as chars/4, kept per profile per day in `learn-state.json`, and the call is skipped when the day's `tokenBudget` would be passed. Bad reply or error: the rule results are kept. Off: zero calls.
