# website-scrapers/sites

**Purpose:** One folder per general website that needs its own parsing (not a job portal, domain source or lead source: those have their own groups).

**Public API:** Each site folder holds `site.json`, `AGENTS.md`, `main/scrape.ts` and `tests/fixtures/`.

**Rules:**
- One site per folder; the folder name is the site id from the registry.
- Import only the shared kit door (`../../shared-website-scraper`), never another site.
- Read-only scraping, robots.txt and terms respected; a forbidden site is marked `blocked`, never scraped.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
