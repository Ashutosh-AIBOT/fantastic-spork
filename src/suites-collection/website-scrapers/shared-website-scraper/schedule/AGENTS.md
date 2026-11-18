# shared-website-scraper/schedule

**Purpose:** When each site is due: 2-5 runs a day inside a window, with a stable per-site offset, and who catches up at app start.

**Public API:** exported through `../index.ts` only.

**Rules:**
- Pure and injected: no Electron, no file system, no clock or network except what is passed in.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
