# internshala / main

**Purpose:** Reads Internshala's public listing pages (latest jobs and internships) and turns each card into a `JobItem`: title, company, locations, salary, experience, skills, kind and the portal's own id.

**Rules:** read-only; robots.txt allows `/jobs/` and `/internships/`; pure parser (`parseListing`) tested on a real saved page; blocked (403/429) is reported as blocked; files <=120 lines.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/internshala.test.ts`
