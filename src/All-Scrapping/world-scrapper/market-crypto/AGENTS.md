# market-crypto

**Purpose:** Crypto Market (World Scrapper (Trending, Events, Market, Country News)): The top 52 coins, one card for each coin, in profiles by risk level (stable and low risk to meme and high risk): price, change, volume, supply, all-time high, what the coin is, news and links. 671 websites, one folder each. Add the whole workspace to a project card with the power world-market-crypto on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
