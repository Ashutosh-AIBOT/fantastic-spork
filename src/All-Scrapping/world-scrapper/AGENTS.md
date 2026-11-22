# world-scrapper

**Purpose:** The workspaces of the Trending, Events, Market and Country News users of WorldEScrapers: one folder for each workspace, one folder for each website of it. Add a whole workspace to a project card with its power (world-<workspace>) on the Add Power page.

**Rules:**
- Folders here are generated from `scripts/data/world-trending.mjs`, `world-events.mjs`, `world-market.mjs` and `world-country-news.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data files, not the folders.
- The code that reads them is in `src/All-Scrapping/shared-board-readers` (hidden).

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
