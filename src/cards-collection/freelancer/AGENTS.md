# Freelancer card

**Purpose:** The freelancer project card: dashboard, Xomni agent, schedules, card settings, tab presets Option 0 to 4.

**Public API:** `card.json` plus (after move) `index.ts`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Folder has `card.json`, `AGENTS.md`, `index.ts`, `main/`, `renderer/`, `shared/`, `tests/`.
- Create tabs only through the session factory; never hand-write a `persist:` name.
- Store data under the card's own path; `destroy()` wipes sessions and data.
- IPC channels are namespaced `card:<type>:*`.
- A card switches suites on or off (powers); it holds no site logic.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `renderer/src/components/dashboard/*`, `renderer/src/layout/*`, `main/dashboard/*`, presets in `shared/base-app-presets.ts`.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
