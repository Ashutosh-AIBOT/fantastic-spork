# agents

**Purpose:** The screens of the agents above the cards: the Profile info and Profile dashboard pages (one agent for all the cards of a profile) and the chat that the Observer page of a workspace uses (one agent for all its profiles). A question goes down: workspace agent -> profile agents -> card agents; the replies come back as one answer, with who answered.

**Public API:** `index.ts` (`ScopeAgentChat`, `ProfileAgentPage`).

**Rules:** only `window.api.collections.agentAsk` / `agentInfo` and `window.api.dashboard.saveAiSettings`; a card's own NVIDIA NIM key is used first, then the global key (decided in main); the page never shows a key, only its level.

**Test:** `npx vitest run tests/ui/agents.test.tsx`
