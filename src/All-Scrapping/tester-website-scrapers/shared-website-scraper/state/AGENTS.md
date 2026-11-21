# state

**Purpose:** What the reader has learned about each website (the feed address that worked, the reading rate it has earned, a rest after two quiet weeks, the ETag), one small JSON file per site under `state/<id>.json`.

**Rules:**
- Small data only: no pages, no items; the kit saves it through the same `StoreIO` as the run log.
- A site's state is only ever a hint: a wrong or old one is dropped and the site is searched again.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/engine/recipe.test.ts`
