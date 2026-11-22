# tenders-and-procurement

**Purpose:** Tenders and Procurement (Leads Scrapper): Public tenders of governments and development banks: real buyers with real budgets. Links to the official portals. 51 websites, one folder each. Add the whole workspace to a project card with the power leads-tenders-and-procurement on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-leads.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
