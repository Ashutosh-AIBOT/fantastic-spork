# Collections IPC (main)

**Purpose:** What the screens need from the new architecture: switch a card's powers on and off, read the last 15 minutes of the trace (per card or global), and set tab keys. Also keeps each card's child agents in step with its powers.

**Interface:** `registerCollectionsIpc(deps)`, `tabKeyStoreFor(dir)`, `createCollectionsHandlers(deps)`. Import from `main/collections`.

**Rules:** the company of a trace read comes from the card, never from the caller; a raw key never leaves main (only a mask); results are `{ ok, value | error }` and handlers never throw; `handlers.ts` stays free of Electron so it is testable.

**Test:** `npx vitest run tests/unit/collections`.
