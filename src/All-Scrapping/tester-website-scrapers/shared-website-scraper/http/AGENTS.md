<!-- src/All-Scrapping/tester-website-scrapers/shared-website-scraper/http/AGENTS.md -->
# Shared website scraper kit — HTTP

**Purpose:** the polite HTTP layer shared by all scraper sites: per-host rate limiting, robots.txt decisions and the fetch façade that enforces them (read-only GET, timeouts, bounded body, 2 retries).

**Public API:** the parent kit's `index.ts` only. Import from `../../shared-website-scraper`.

**Rules:** read-only GET/HEAD; no site names or selectors here; no Electron, no React; every file <=120 lines, one job per file; inject `fetchImpl`/`now` in tests, never live network.

**Test:** `npx vitest run tests/unit/website-scrapers/fetcher.test.ts tests/unit/website-scrapers/robots.test.ts`
