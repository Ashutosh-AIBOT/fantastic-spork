# shared-website-scraper/engine

**Purpose:** Running one site once (runSite) and a small queue that caps how many sites run at the same time.

**Also:** `createGenericScraper` reads any site with no code of its own (announced feed, usual feed addresses, then headline links); the service runs a `pool` of such sites only while `scopeOn` says so (25 never-run sites per step, a rest of a day after five bad runs).

**Public API:** exported through `../index.ts` only.

**Rules:**
- Pure and injected: no Electron, no file system, no clock or network except what is passed in.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
