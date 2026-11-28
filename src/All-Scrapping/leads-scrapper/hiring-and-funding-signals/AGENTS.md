# hiring-and-funding-signals

**Purpose:** Hiring and Funding Signals (Leads Scrapper): Companies that just raised money or launched: the ones that soon need help. Startup and funding news feeds are read. 35 websites, one folder each. Add the whole workspace to a project card with the power leads-hiring-and-funding-signals on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-leads.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
