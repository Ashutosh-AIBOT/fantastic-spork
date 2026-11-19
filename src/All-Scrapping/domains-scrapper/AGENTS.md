# domains-scrapper

**Purpose:** Everything that reads knowledge-domain sources: the domain engine and one folder per custom source under `sites/`.

**Public API:** `domain-engine/` is the suite; `sites/<id>/main/scrape.ts` is one source, loaded through the generated `domain-engine/sites.generated.ts`.

**Rules:**
- Import only this folder, `src/components/` (through its index), `src/shared/` and, for scrapers, the shared kit door `website-scrapers/shared-website-scraper`.
- Never import a sibling suite or card; read-only toward websites; robots.txt and terms respected; a forbidden site is marked blocked, never worked around.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts tests/unit/website-scrapers`
