# components/ui

**Purpose:** Visual parts with no business logic: ModalShell, Toggle, StatusPill, Drawer, Table.

**Public API:** Components with props in, events out.

**Rules:**
- No site-specific text.
- Side effects only through injected functions.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `renderer/src/layout/ModalShell.tsx`, `styles/14-suite-modal.css`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
