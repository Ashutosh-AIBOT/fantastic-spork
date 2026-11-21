# lobste-rs/tests/fixtures

**Purpose:** The hottest stories of Lobsters, from its public JSON list.

**Rules:** read-only; only the public API; no network in tests (a real saved answer is the fixture); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/lobste-rs.test.ts`
