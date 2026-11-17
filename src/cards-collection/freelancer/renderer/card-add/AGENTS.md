# Add accounts to a card (renderer/components/dashboard/card-add)

**Purpose:** The pages of the "add workspaces and links to this card" modal: global links, my accounts, client accounts.

**Interface:** `CardAddModal` (one level up) picks a tab; `use-card-add-state.ts` holds all state and handlers; each tab takes `c: CardAddModalCtx`.

**Rules:** state and handlers live in the hook, not in tabs; a tab over 150 lines splits into lists; tabs never call each other.

**Test:** `npx vitest run tests/ui`.
