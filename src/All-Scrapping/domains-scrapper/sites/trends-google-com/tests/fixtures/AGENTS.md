# trends-google-comtests/fixtures

**Purpose:** Google Trends "Trending now" (US and India) for the Trending card: one item for each search term with its number of searches and first news story.

**Rules:** read-only; only the public feed; no network in tests (real saved responses are the fixtures); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/trends-google-com.test.ts`
