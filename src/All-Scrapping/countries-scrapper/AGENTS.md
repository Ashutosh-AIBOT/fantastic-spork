# Countries scrapper

**Purpose:** One file for each of the 195 countries (`countries/<CODE>.json`: name, codes, currency, capital, region, income group, position) and the daily reader that fills each country's dashboard: the World Bank (economy, health, society, energy), exchange rates, and gold and silver.

**Public API:** `index.ts` (`DEFINITIONS`, `INDICATORS`, `createCountryService`). The files in `countries/` are written by `node scripts/gen-countries.mjs` (needs the internet once); the data of the last refresh is stored by the app, not in this folder.

**Rules:**
- Free sources without a key only; one polite request at a time (a short pause between calls); the app refreshes once a day.
- Missing data stays missing (no guesses). Each value shows the year or time it is from.
- Not read yet (no free source): fuel prices, a single "health index", crime and safety, tax rates.
- Import only this folder and `src/shared/`.

**Test:** `npx vitest run tests/unit/countries-scrapper`.
