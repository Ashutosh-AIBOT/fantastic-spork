# Cards collection

**Purpose:** One folder per card type. A user can create many cards of any type in an independent profile; each is separate.

**Public API:** `src/registry.json` lists folder names; each folder has `card.json`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Folder has `card.json`, `AGENTS.md`, `index.ts`, `main/`, `renderer/`, `shared/`, `tests/`.
- Create tabs only through the session factory; never hand-write a `persist:` name.
- Store data under the card's own path; `destroy()` wipes sessions and data.
- IPC channels are namespaced `card:<type>:*`.
- A card switches suites on or off (powers); it holds no site logic.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** Freelancer card is spread over `renderer/src/components/dashboard/*` and `main/dashboard/*`.

**How to add:** copy `_template/`, edit `card.json`, add the folder name to `src/registry.json`, then run `npm run gen:collections`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
