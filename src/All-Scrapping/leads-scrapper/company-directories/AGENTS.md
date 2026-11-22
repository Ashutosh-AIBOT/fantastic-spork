# company-directories

**Purpose:** Company Directories (Leads Scrapper): Directories of companies and agencies, public pages only: where to find businesses that buy services. 30 websites, one folder each. Add the whole workspace to a project card with the power leads-company-directories on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-leads.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
