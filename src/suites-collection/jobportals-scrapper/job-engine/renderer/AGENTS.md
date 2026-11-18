# job-engine / renderer

**Purpose:** The scraper control page: sites table with health, last run, next run, Run now and on/off; per site the run log and latest items.

**Interface:** `suiteSurface` from `index.ts`. Data comes only from `window.api.websiteScrapers`.

**Rules:** read-only toward websites; no site names in code (the list comes from main); every file <=120 lines.

**Test:** `npx vitest run tests/ui/website-scrapers`
