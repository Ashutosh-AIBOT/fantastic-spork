# Countries (main)

**Purpose:** Wires the countries scrapper (`src/All-Scrapping/countries-scrapper`) into the app: one daily read of the World Bank, exchange rates and gold and silver into one file per country in the app's data folder, and the two answers the country screens need (`collections.countryGet`, `collections.countryRefresh`).

**Rules:**
- One request at a time with short pauses; once a day; a failed read keeps yesterday's data.
- Nothing is read until 90 seconds after start, and only when the last read is a day old.

**Test:** `npx vitest run tests/unit/countries-scrapper`.
