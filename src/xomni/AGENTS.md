# Xomni (card agent)

**Purpose:** The AI of one project card. It knows everything inside its card (tabs, linked Global accounts, enabled powers) and keeps that card's own memory. It never acts on a site itself: it delegates to a suite's child agent over A2A and shows the reply.

**Public API:** `index.ts` exposes `createXomni(cardId, deps)`.

**Rules:**
- Import only this folder, `src/components/` (through its index) and `src/shared/`.
- Never import a sibling card, suite or Xomni part.
- One Xomni per card; memory is namespaced by card id and never read by another card.
- No powers means no actions: reply `Power not added: <suite>. Open Project settings, Add Power.`
- All side effects go through injected functions so tests need no Electron.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/dashboard/{chat-service,project-chat-service,agent-action-engine,agent-action-detector,chat-prompts,ai-personas}.ts`, `renderer/.../dashboard/chat/*`, `AgentChatPanel.tsx`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
