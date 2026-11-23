# job-portals

**Purpose:** Job Portals (Jobs Scrapper): India and global job portals: together they publish hundreds of new jobs a day. Read where the portal allows it, opened as a link where it does not. 123 websites, one folder each. Add the whole workspace to a project card with the power jobs-job-portals on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-jobs.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
