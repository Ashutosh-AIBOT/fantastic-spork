# jobs-scrapper / shared-job-readers

**Purpose:** The readers of the Jobs Scrapper user of WorldEScrapers: company career boards (Greenhouse, Lever, Ashby) and Remotive through their public APIs, and the mapping from a website of `resources/world-jobs.json` to its reader (the ready-made ones in `../sites`, or these). Newest jobs first, each with its company, place, pay and apply link.

**Public API:** `index.ts` only (`jobLoader`, `isJobSite`).

**Rules:** public APIs only, read-only, robots.txt and rate limits are inside the shared kit; nothing is invented (a missing value stays empty); no network in tests; files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/job-boards.test.ts`
