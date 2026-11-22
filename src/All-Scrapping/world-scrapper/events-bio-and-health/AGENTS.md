# events-bio-and-health

**Purpose:** Bio and Health Events (World Scrapper (Trending, Events, Market, Country News)): Biotech, pharma and medical meetings, and bio and health hackathons. 62 websites, one folder each. Add the whole workspace to a project card with the power world-events-bio-and-health on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
