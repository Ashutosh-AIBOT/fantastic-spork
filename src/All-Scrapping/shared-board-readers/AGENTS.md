# shared-board-readers

**Purpose:** The readers of the Trending, Events, Market and Country News users of WorldEScrapers: GDELT news by country and topic, World Bank indicators, crypto prices (CoinPaprika, Coinbase), currency rates, Hacker News front page, trending Hugging Face models and new GitHub repositories, and the public conference calendars. Each gives items with a title, link, date and, where it has one, a number (price, rate, value).

**Public API:** `index.ts` only (`boardLoader`, `isBoardSite`).

**Rules:** public APIs only that allow it (robots.txt checked: CoinGecko, Binance, Stooq and Yahoo forbid it and are never read); read-only; rate limits are inside the shared kit; no keys, no logins; a number is shown exactly as the source states it, with its year or time; no network in tests; files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/board-readers.test.ts`
