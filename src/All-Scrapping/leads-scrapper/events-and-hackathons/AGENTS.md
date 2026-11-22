# events-and-hackathons

**Purpose:** Events and Hackathons (Leads Scrapper): Events, conferences and hackathons where clients and teams gather. 30 websites, one folder each. Add the whole workspace to a project card with the power leads-events-and-hackathons on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-leads.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
