# leads-scrapper

**Purpose:** The home of the leads scraper: finding business leads from public sources for lead-generation cards. Not built yet; nothing here is loaded.

**Public API:** None yet. A lead engine suite and a `sites/` folder will be added here, the same way as `jobportals-scrapper`.

**Rules:**
- Import only this folder, `src/components/` (through its index), `src/shared/` and, for scrapers, the shared kit door `website-scrapers/shared-website-scraper`.
- Never import a sibling suite or card; read-only toward websites; robots.txt and terms respected; a forbidden site is marked blocked, never worked around.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts tests/unit/website-scrapers`
