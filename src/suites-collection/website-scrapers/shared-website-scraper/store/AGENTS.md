# Shared kit — store helpers

**Purpose:** hashing and latest-items helpers used by every scraper site.

**Public API:** the parent kit's `index.ts` only; import from `../../shared-website-scraper`.

**Rules:** pure functions; no Electron, no React, no site names; every file <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
