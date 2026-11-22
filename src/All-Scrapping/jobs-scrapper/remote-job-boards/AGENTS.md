# remote-job-boards

**Purpose:** Remote Job Boards (Jobs Scrapper): Boards that list only remote work, read through their public APIs and feeds. 7 websites, one folder each. Add the whole workspace to a project card with the power jobs-remote-job-boards on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-jobs.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
