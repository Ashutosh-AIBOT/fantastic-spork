# market-shares-usa

**Purpose:** Share Market: United States (NYSE and Nasdaq) (World Scrapper (Trending, Events, Market, Country News)): Shares of United States (NYSE and Nasdaq): one card for each company, in profiles by risk. Prices are not read (every free quote source forbids it); each card has the company's news, the market's World Bank numbers and links to the quote pages. 291 websites, one folder each. Add the whole workspace to a project card with the power world-market-shares-usa on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
