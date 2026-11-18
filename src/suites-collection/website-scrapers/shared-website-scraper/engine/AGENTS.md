# shared-website-scraper/engine

**Purpose:** Running one site once (runSite) and a small queue that caps how many sites run at the same time.

**Public API:** exported through `../index.ts` only.

**Rules:**
- Pure and injected: no Electron, no file system, no clock or network except what is passed in.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
