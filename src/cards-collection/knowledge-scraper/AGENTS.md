# Auto Knowledge Scraper card

**Purpose:** Passive network & RSS/JSON delta capture into the card's deduplicated knowledge ledger.

**Public API:** `card.json` (presets, powers, agent) plus `index.ts`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Hard blocklist on banking, password, and payment pages.
- Every file <= 120 lines.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`.
