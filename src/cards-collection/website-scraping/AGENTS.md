# Website Scraping card

**Purpose:** Collect data from chosen websites on a schedule, one folder per site, results kept per card.

**Public API:** `card.json` (tab presets, allowed powers, agent name) plus `index.ts`. Starts as a copy of the base card; change it here later to suit this card type.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Create tabs only through the session factory; never hand-write a `persist:` name.
- Store data under the card's own path; `destroy()` wipes sessions and data.
- A card switches suites on or off (powers); it holds no site logic.
- Empty states say what is missing; nothing is faked.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`.
