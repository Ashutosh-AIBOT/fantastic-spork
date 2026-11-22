# market-shares-japan

**Purpose:** Share Market: Japan (Tokyo) (World Scrapper (Trending, Events, Market, Country News)): Shares of Japan (Tokyo): one card for each company, in profiles by risk. Prices are not read (every free quote source forbids it); each card has the company's news, the market's World Bank numbers and links to the quote pages. 211 websites, one folder each. Add the whole workspace to a project card with the power world-market-shares-japan on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
