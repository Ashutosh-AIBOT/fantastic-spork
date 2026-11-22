# greenhouse-company-boards

**Purpose:** Company Boards (Greenhouse) (Jobs Scrapper): The career boards of well-known companies on Greenhouse: every open role, in one request each. 17 websites, one folder each. Add the whole workspace to a project card with the power jobs-greenhouse-company-boards on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-jobs.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
