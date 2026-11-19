# arxiv-org

**Purpose:** arXiv API demo for the Domain Scraper card. Reads the newest cs.AI papers from Domain 31.

**Public API:** `main/scrape.ts` default export maps a `PoliteHttp` response to `ScrapedItem[]`.

**Rules:** only the endpoint and mapping live here; fetching, robots, rate limits, hashing and feed parsing come from `shared-website-scraper`; read-only; files <=120 lines; no live network in tests.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/arxiv-org.test.ts`
