# world-leaders

**Purpose:** Public, well-known people grouped by field (AI leaders, scientists, doctors, founders and more). One folder per field, one folder per person with their public profile card.

**Rules:**
- Only public, well-known people and public facts (name, field, role, country); no private data and no claims about money or anything that cannot be sourced.
- Folders are generated from `scripts/data/world-leaders.mjs` by `scripts/gen-all-scrapping.mjs`; edit the data file, not the folders.
- Every folder has an AGENTS.md.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
