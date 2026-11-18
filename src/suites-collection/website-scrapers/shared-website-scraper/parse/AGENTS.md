# Shared kit — parsers

**Purpose:** dependency-free readers for feed and structured data, shared by scraper sites.

**Public API:** the parent kit's `index.ts` only; import from `../../shared-website-scraper`.

**Rules:** pure functions; no network, no Electron, no site names; every file <=120 lines, one job per file; fixtures in tests.

**Test:** `npx vitest run tests/unit/website-scrapers`
