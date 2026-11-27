# Knowledge page (renderer/components/knowledge)

**Purpose:** plan v4 §R/§G. Every card (L1–L12) has START → Knowledge, which shows:
- the 3 summaries of this level (**Numbers · Story · For you**) for today, this week or this month, with when each was built and whether newer data arrived;
- their history;
- a search inside this card's scope, showing both dates, "also reported by", why each result is important, and useful / noise buttons.

**Interface (`index.ts`):** `KnowledgePage({ ctx })`, and `knowledgeNodeOf(ctx)`, which maps card levels:

| Card level | Knowledge level |
|---|---|
| L1 | The Void |
| L2–L8 | planet (everything) |
| L9 | workspace |
| L10–L11 | the profile |
| L12 | the card |

**Rules:**
- Use only `window.api.collections.knowledge*`.
- The scope is decided in main from the level, never from the page.
- Story and For you need an AI (Settings → AI); Numbers always work.

**Test:** `npx vitest run tests/ui/knowledge-page.test.tsx`
