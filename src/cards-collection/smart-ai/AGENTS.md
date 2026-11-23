# Profile Home card (folder smart-ai)

**Purpose:** The card for the AI agents that run on this laptop: Hermes and Paperclip as tabs (their own pages, at their real addresses), Xomni as the card agent (its history is the card's own), OpenClaw, and System health (a page the app serves to this laptop only, `main/laptop/health-server.ts`). The Split button of every card puts the open tab beside Xomni.

**Public API:** `card.json` (tab presets, allowed powers, agent name) plus `index.ts`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- Create tabs only through the session factory; never hand-write a `persist:` name.
- Store data under the card's own path; `destroy()` wipes sessions and data.
- A card switches suites on or off (powers); it holds no site logic.
- Only Hermes, Paperclip, OpenClaw and System health are tabs; an agent is started with its one fixed command (see `main/laptop`), never anything typed in.

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`.
