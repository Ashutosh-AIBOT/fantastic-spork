# Smart AI card screens (renderer/components/smart-ai)

**Purpose:** The middle of a Smart AI card: a Dashboard (live health of this laptop and the agents on it, each with an Open button) and Xomni (the card's own agent: this card's earlier chats on the left, the conversation, the sources on the right, each side minimised on its own). Hermes, Paperclip, OpenClaw and System health are tabs, so they are not here. They live here (not in the card folder) because a card folder may not import a sibling card, and the card screen of every type is chosen inside the Freelancer renderer.

**Interface:** `SmartAiContent({ project, openGroup })`, chosen by `cardType === 'smart_ai'` (same place Domain Scrapper is chosen).

**Rules:** read only (it reads `window.api.collections.laptopStatus`); history is this card's agent only (`scope: 'card'`); no file over 120 lines.

**Test:** `npx vitest run tests/ui/smart-ai-card.test.tsx`
