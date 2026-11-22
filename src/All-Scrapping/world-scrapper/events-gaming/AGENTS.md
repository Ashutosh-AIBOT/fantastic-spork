# events-gaming

**Purpose:** Gaming Events (World Scrapper (Trending, Events, Market, Country News)): Game shows, award nights, esports tournaments, developer conferences and game jams. 60 websites, one folder each. Add the whole workspace to a project card with the power world-events-gaming on the Add Power page.

**Rules:**
- Only public pages that allow automated reading are read; the others are links only, with the reason.
- Generated from `scripts/data/world-world.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
