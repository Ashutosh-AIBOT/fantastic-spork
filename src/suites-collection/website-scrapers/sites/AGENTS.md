# website-scrapers/sites

**Purpose:** One folder per custom website scraper (a site that needs its own parsing). Sites without a folder use the generic ladder of the shared kit.

**Public API:** Each site folder holds `site.json`, `AGENTS.md`, `main/parse.ts` (and later `main/scrape.ts`) and `tests/fixtures/`.

**Rules:**
- One site per folder; the folder name is the site id from the registry.
- Import only the shared kit door (`../../shared-website-scraper`), never another site.
- Read-only scraping, robots.txt and terms respected; a forbidden site is marked `blocked`, never scraped.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
