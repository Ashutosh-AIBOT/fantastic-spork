# Domain Scrapper card

**Purpose:** One section of one knowledge domain (for example Physics · News and magazines), made only by the system for Domains-Lord. It opens in the same cockpit as Freelancer, with its websites on by default. A person cannot create, rename or delete it.

**Public API:** `card.json` (tab presets, allowed powers, agent name) plus `index.ts`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Create tabs only through the session factory; never hand-write a `persist:` name.
- Store data under the card's own path; `destroy()` wipes sessions and data.
- A card switches suites on or off (powers); it holds no site logic.
- Empty states say what is missing; nothing is faked.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`.
