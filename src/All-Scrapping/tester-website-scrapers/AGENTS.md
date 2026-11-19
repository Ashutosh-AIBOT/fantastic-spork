# website-scrapers

**Purpose:** The general website scraper and the kit every scraper family shares: polite fetcher, robots.txt, rate limits, scheduler, store, health, run engine and parsers. Job portals live in `jobportals-scrapper`, domain sources in `domains-scrapper`, leads in `leads-scrapper`.

**Public API:** `shared-website-scraper/index.ts` (the one door the other scraper groups import). `sites/` holds general website sites.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts tests/unit/website-scrapers`
