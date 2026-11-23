# freelance-marketplaces

**Purpose:** Freelance Marketplaces (Leads Scrapper): Places where clients post paid work: global and Indian marketplaces. Freelancer.com is read; the others are links. 134 websites, one folder each. Add the whole workspace to a project card with the power leads-freelance-marketplaces on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-leads.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
