# jobportals-scrapper/sites

**Purpose:** One folder per job website (site.json, main/scrape.ts, tests/fixtures). Sites without a folder use the generic ladder of the shared kit.

**Public API:** Each site folder holds `site.json`, `AGENTS.md`, `main/scrape.ts` and `tests/fixtures/`.

**Rules:**
- Import only this folder, `src/components/` (through its index), `src/shared/` and, for scrapers, the shared kit door `website-scrapers/shared-website-scraper`.
- Never import a sibling suite or card; read-only toward websites; robots.txt and terms respected; a forbidden site is marked blocked, never worked around.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts tests/unit/website-scrapers`
