# dev-to/tests/fixtures

**Purpose:** The most reacted articles of the last 7 days on DEV, from its public API.

**Rules:** read-only; only the public API; no network in tests (a real saved answer is the fixture); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/dev-to.test.ts`
