# weworkremotely / main

**Purpose:** The weworkremotely scraper: only the endpoint and the field mapping; fetching, robots, rate limits and hashing come from the shared kit.

**Rules:** read-only; blocked (403/429) is reported as blocked, never as an empty success; files <=120 lines.

**Test:** `npx vitest run tests/unit/website-scrapers/sites`
