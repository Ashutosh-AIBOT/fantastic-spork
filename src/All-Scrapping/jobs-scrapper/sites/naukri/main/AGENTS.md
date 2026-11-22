# naukri / main

**Purpose:** `parse.ts` turns the rendered Naukri search page into `JobItem`s (title, company, experience, location, skills, portal id, "Just now" freshness). The browser part lives in `src/main/website-scrapers/`.

**Rules:** pure parser tested on a real saved page; files <=120 lines.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/naukri.test.ts`
