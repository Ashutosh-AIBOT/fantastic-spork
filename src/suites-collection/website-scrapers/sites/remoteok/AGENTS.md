# remoteok

**Purpose:** Remote OK job API demo for the Auto Job Apply card.

**Public API:** `main/scrape.ts` default export maps the official API response to `JobItem[]`.

**Rules:** only the API endpoint and field mapping live here; fetching, robots, rate limits and hashing come from `shared-website-scraper`; read-only; files <=120 lines; no live network in tests; the UI must credit Remote OK with a link back (see `site.json` quirks).

**Test:** `npx vitest run tests/unit/website-scrapers/sites/remoteok.test.ts`
