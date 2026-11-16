# Suite template

**Purpose:** Copy this folder to start a new suite.

**Public API:** `suite.json` is the only file the shell reads.

**Rules:**
- Rename the folder and `id`; set `group`.
- Change `urlPatterns` to the site's addresses.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
