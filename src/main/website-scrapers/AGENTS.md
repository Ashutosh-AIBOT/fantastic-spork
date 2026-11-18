# Website scrapers (main)

**Purpose:** Runs the read-only website scrapers inside the app: builds the polite fetcher, keeps results under `userData/website-scrapers`, runs a site on demand or on its schedule, and answers the control page.

**Interface:** `registerWebsiteScrapersIpc(userData)` from `main/website-scrapers`.

**Rules:** read-only (no site is ever written to); results are `{ ok, value | error }` and handlers never throw; a real contact URL (`COSMIC_SCRAPER_CONTACT_URL`) is required before any request; every run is one trace event.

**Test:** `npx vitest run tests/unit/website-scrapers`
