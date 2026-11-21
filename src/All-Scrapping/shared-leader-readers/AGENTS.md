# shared-leader-readers

**Purpose:** the readers of the personal websites of the World Leaders users: `leader-facts` (the researched life story, business and studies of a person, from `resources/world-leaders.json`, which `scripts/enrich-leaders.mjs` writes from Wikidata and Wikipedia) `leader-views` (daily Wikipedia page views), `leader-edits` (latest edits of the article) and `leader-hn` (Hacker News stories that name the person). Kept outside `world-leaders/` because `scripts/gen-all-scrapping.mjs` owns and regenerates that folder.

**Public API:** `index.ts` only (`leaderLoader`, `isLeaderSite`, `loadLeaders`).

**Rules:** public, sourced facts only; every item links its source; money only as the estimate Wikidata states, labelled as an estimate; read-only; no network in tests; files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/leaders.test.ts`
