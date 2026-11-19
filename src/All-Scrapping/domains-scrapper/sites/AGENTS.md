# domains-scrapper/sites

**Purpose:** One folder per custom domain source (for example arXiv).

**Public API:** Each site folder holds `site.json`, `AGENTS.md`, `main/scrape.ts` and `tests/fixtures/`.

**Making one:** `node scripts/new-site.mjs <site id> --feed <url> --fixture <saved feed file>` (or `--listing <page url>`): makes the folder, a unit test, marks the site `custom` and regenerates the door. Global Settings → Domain scrapers lists the websites that would do better with one. A site that refuses is never given a reader to get around it.

**Rules:**
- Import only this folder, `src/components/` (through its index), `src/shared/` and, for scrapers, the shared kit door `website-scrapers/shared-website-scraper`.
- Never import a sibling suite or card; read-only toward websites; robots.txt and terms respected; a forbidden site is marked blocked, never worked around.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts tests/unit/website-scrapers`
