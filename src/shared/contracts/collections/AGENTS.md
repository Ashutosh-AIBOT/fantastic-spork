# Collections contract (IPC types)

**Purpose:** Types for the screens that manage a card's powers, read the 15-minute trace and set tab keys.

**Interface:** `PowersView`, `PowerRow`, `TraceReadRequest`, `TabKeyRow`, `CollectionsResult`. Import from `shared/contracts/collections`.

**Rules:** types only; no Electron, no DOM; raw keys never appear in a result (only a mask); results are `{ ok, value | error }`.

**Test:** `npx vitest run tests/unit/collections`.
