# github-com/tests/fixtures

**Purpose:** The repositories that gained the most stars among those created in the last 7 days (all languages, Rust, Python), from GitHub's public API: a faithful 'rising now' list; the Trending page itself is not read.

**Rules:** read-only; only the public API; no network in tests (a real saved answer is the fixture); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/github-com.test.ts`
