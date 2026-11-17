# components/kit

**Purpose:** Frames a card or suite fills in: CardShell, TabBar, RightRail, PowerPage, SuiteHost.

**Public API:** `index.ts`: `SlotPage`, `FactTable`, `TraceList`, `useSuiteTrace` (the parts of the suite pages opened from the right rail), plus slot-based frames later.

**Rules:**
- No site-specific text.
- Side effects only through injected functions.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `layout/SuiteControlHost.tsx`, `RightSidebar.tsx`, `ProjectSettingsModal.tsx`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
