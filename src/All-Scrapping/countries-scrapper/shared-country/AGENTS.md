# shared-country

**Purpose:** The code every country shares: the readers of the World Bank, exchange rates and gold and silver (`fetch.ts`), the country's picture from what was read (`build.ts`) and the daily service that writes one file per country (`service.ts`).

**Rules:** One request at a time with a pause; missing data stays missing; the network is passed in (`Get`), so tests use fixtures.

**Test:** `npx vitest run tests/unit/countries-scrapper`.
