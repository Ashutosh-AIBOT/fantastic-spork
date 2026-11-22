# sarkari-jobs

**Purpose:** Sarkari Jobs (Government) (Jobs Scrapper): Official recruitment sites of the central and state governments, railways, banks, PSUs, defence and research bodies, and the aggregators that list them. Opened as links; the aggregators with a feed are read. 294 websites, one folder each. Add the whole workspace to a project card with the power jobs-sarkari-jobs on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-jobs.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
