# xomni/ui

**Purpose:** Xomni chat panel, composer, `@` autocomplete, action cards, status pills.

**Public API:** `<XomniPanel cardId />`.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `renderer/.../AgentChatPanel.tsx`, `dashboard/chat/*`, `ComposerAutocompletePopover.tsx`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
