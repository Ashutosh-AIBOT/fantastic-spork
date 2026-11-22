# developer-bounties

**Purpose:** Developer Bounties (Leads Scrapper): Open-source issues, bug bounties, audits and challenges that pay: GitHub bounties are read; the rest are links. 30 websites, one folder each. Add the whole workspace to a project card with the power leads-developer-bounties on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-leads.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
