<!-- src/All-Scrapping/tester-website-scrapers/shared-website-scraper/AGENTS.md -->
# Shared website scraper kit

**Purpose:** the one copy of everything common to all scraper sites (polite HTTP, robots, parsing, store, scheduling, health, trace, ladder). The slim registry JSON lives here; per-source rows are in `resources/website-scraper-sources.json` and are loaded on demand by the main process only.

**Public API:** `index.ts` only. Import from `../../shared-website-scraper`.

**Rules:** read-only GET/HEAD; no site names or selectors here; no Electron, no React; every file <=120 lines, one job per file; fixtures in tests, never live network.

**Test:** `npx vitest run tests/unit/website-scrapers`
