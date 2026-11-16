# Shared components

**Purpose:** Building blocks used by two or more cards, suites or Xomni parts. Knows nothing about a specific card or site.

**Public API:** One `index.ts` per subfolder.

**Rules:**
- No site-specific text (no Slack or WhatsApp names).
- Never import `cards-collection/`, `suites-collection/` or `xomni/`.
- Move code here only when a second user appears; never copy it.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** UI in `renderer/src/components/dashboard/*` and `renderer/src/layout/ModalShell.tsx`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
