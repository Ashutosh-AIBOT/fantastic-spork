# website-scrapers

**Purpose:** One folder per website name. Reads data from a site into the card store.

**Public API:** Each child folder has `suite.json`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
