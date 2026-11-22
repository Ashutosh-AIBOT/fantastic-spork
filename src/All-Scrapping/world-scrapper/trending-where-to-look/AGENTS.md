# trending-where-to-look

**Purpose:** Where to Look Next (World Scrapper (Trending, Events, Market, Country News)): The pages that show what is trending, as links. 20 websites, one folder each. Add the whole workspace to a project card with the power world-trending-where-to-look on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
