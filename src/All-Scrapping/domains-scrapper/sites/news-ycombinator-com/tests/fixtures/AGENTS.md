# news-ycombinator-com/tests/fixtures

**Purpose:** Hacker News front page and Show HN, from HN's public search API (Algolia): rank, points and comments.

**Rules:** read-only; only the public API; no network in tests (a real saved answer is the fixture); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/news-ycombinator-com.test.ts`
