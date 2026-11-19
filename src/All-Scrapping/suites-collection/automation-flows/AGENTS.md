# automation-flows

**Purpose:** One folder per flow. Declares the powers it needs and runs steps through them.

**Public API:** Each child folder has `suite.json`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
