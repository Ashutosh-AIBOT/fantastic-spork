# crates-io/tests/fixtures

**Purpose:** The Rust crates downloaded most in the last 90 days, from the public crates.io API.

**Rules:** read-only; only the public API; no network in tests (a real saved answer is the fixture); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/crates-io.test.ts`
