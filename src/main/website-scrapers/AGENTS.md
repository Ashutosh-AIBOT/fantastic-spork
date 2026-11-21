# Website scrapers (main)

**Purpose:** Runs the read-only website scrapers inside the app: builds the polite fetcher, keeps results under `userData/website-scrapers`, runs a site on demand or on its schedule, and answers the control page.

**Interface:** `registerWebsiteScrapersIpc(userData, { followed, chat })` from `main/website-scrapers`. Channels: the control page (`list`, `run`, `runs`, `items`, scope and rules), one website (`site`, `ask`, `probe`), the dashboards (`cardStats`) and the contact address (`contact`, `setContact`).

**Rules:** read-only (no site is ever written to); results are `{ ok, value | error }` and handlers never throw; a real contact URL (saved in the app, or `COSMIC_SCRAPER_CONTACT_URL`) is required before any request: the pages work without it, the scheduler waits for it; every run is one trace event.

**Test:** `npx vitest run tests/unit/website-scrapers`

**Websites and rows:** a website tab of a card can be a row of the sources (a channel); every channel here resolves it to the website it belongs to (`siteOf`). `ask.ts` is the agent of one website (answers only from stored facts; with an AI when there is one; can read now, switch on/off, set times a day).
