# Knowledge (main/knowledge)

**Purpose:** plan v4. This is the knowledge store for everything the scrapers collect. It keeps real history on two time axes:

- **Event time:** the site's date, with how sure we are of it (`site` or `fallback`).
- **System time:** when the item was first and last seen, and when each version was fetched.

It also covers:

- **Cleaning:** gates G1–G3 plus importance (G5), each with a stated reason.
- **Stories:** the same event across sites, shown as "also reported by".
- **Scoped search:** hybrid BM25 + importance + recency fused with RRF, per-site caps and one result per story.
- **Typed SQL tools** that the AI chooses from.
- **3 summaries per level:** Numbers, Story and For you, kept as history.
- **Evidence for the agent hub:** "ask down, answer up" with dated, cited facts.

**Interface (`index.ts`):**
- `createKnowledge(userData)` / `appKnowledge()` return the `Knowledge` service, which provides `onRead`, `onRun`, `importFrom`, `evidence`, `setScope`, `setChat`, `setGoals` and `stats`.
- `registerKnowledgeIpc(k)` wires `knowledge:*`, and `wireKnowledge(userData, provider)` is the single call from main.
- Lower-level exports: `KnowledgeStore`, `search`, `tools`, `Summaries` and `gates`.

**Rules:**
- **Scope:** the scope always comes from the asking level (resolver: card → its websites, profile/workspace → the websites of their cards, planet/The Void → everything). It never comes from arguments. An item outside the scope behaves as if it doesn't exist.
- **History:** append-only. A changed page adds a version and nothing is rewritten. "Drop" is only for G1 failures (error, login or consent pages). Noise is flagged, not deleted.
- **Scraper copies:** the scrapers keep their own store (dual-write). Their copy into this store never blocks or fails them.
- **Untrusted text:** page text is data. HTML, hidden text and control characters are stripped at G1, and FTS queries are built from quoted words only.
- **Summaries:** every Story / For you sentence must cite evidence; uncited sentences are dropped. A new row is written only when the data changed.
- **Storage:** `userData/knowledge/catalog.db` (WAL), with numbered migrations that are only ever added.

**Test:** `npx vitest run tests/unit/knowledge-store.test.ts tests/unit/knowledge-summaries.test.ts`
