# market-currencies

**Purpose:** Currencies (World Scrapper (Trending, Events, Market, Country News)): Exchange rates of the main currencies (European Central Bank) with news. 77 websites, one folder each. Add the whole workspace to a project card with the power world-market-currencies on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
