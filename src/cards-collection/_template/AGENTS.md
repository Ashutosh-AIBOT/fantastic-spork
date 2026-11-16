# Card template

**Purpose:** Copy this folder to start a new card type.

**Public API:** `card.json` is the only file the shell reads.

**Rules:**
- Rename the folder and `id` to the same lower-case name.
- Add `main/`, `renderer/`, `shared/`, `tests/`, `index.ts` as the card grows.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
