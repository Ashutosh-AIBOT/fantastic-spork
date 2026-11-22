# india-and-general-portals

**Purpose:** India and General Portals (Jobs Scrapper): The large portals: Internshala is read; Naukri has its own suite; the rest are links. 8 websites, one folder each. Add the whole workspace to a project card with the power jobs-india-and-general-portals on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-jobs.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
