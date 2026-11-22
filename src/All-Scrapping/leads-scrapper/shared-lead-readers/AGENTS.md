# leads-scrapper / shared-lead-readers

**Purpose:** The readers of the Leads Scrapper user of WorldEScrapers: new projects of Freelancer.com, the Hacker News monthly threads where people ask for or offer work, open GitHub issues with a bounty, and new products shown on Hacker News. Newest first, each with its link.

**Public API:** `index.ts` only (`leadLoader`, `isLeadSite`).

**Rules:** public APIs only, read-only, robots.txt and rate limits are inside the shared kit; a lead always links the public page it came from; e-mail addresses written in a post are not stored (the link to the post is); LinkedIn, X, Upwork and logged-in pages are never read; no network in tests; files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/lead-boards.test.ts`
