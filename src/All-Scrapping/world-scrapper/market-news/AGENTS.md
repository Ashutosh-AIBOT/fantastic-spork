# market-news

**Purpose:** Market News (World Scrapper (Trending, Events, Market, Country News)): Market and company news from the world and India. 41 websites, one folder each. Add the whole workspace to a project card with the power world-market-news on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
