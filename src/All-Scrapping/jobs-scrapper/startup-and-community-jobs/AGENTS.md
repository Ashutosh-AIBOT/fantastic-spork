# startup-and-community-jobs

**Purpose:** Startup and Community Jobs (Jobs Scrapper): Jobs posted by startups and communities. 4 websites, one folder each. Add the whole workspace to a project card with the power jobs-startup-and-community-jobs on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-jobs.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
