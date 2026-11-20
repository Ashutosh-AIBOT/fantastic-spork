# countries

**Purpose:** One file for each of the 195 countries (`<ISO code>.json`): name, continent, ISO codes, currency, capital, region, income group and position. Written by `node scripts/gen-countries.mjs`.

**Rules:** Facts that do not change only; the data that changes daily is stored by the app, never here. Do not edit by hand.

**Test:** `npx vitest run tests/unit/countries-scrapper`.
