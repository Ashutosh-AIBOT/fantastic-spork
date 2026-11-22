# worldcompanies

**Purpose:** World Companies: well-known public companies grouped by industry (12 industries). One folder for each industry, one folder for each company with its public profile card; their researched cards are in the World Companies user of WorldEScrapers.

**Rules:**
- Only public, well-known companies and public, sourced facts; nothing private and no claim about money that cannot be sourced.
- Folders are generated from `scripts/data/world-companies.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.
- Every folder has an AGENTS.md.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
