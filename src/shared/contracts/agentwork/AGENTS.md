# AgentWork contract

**Purpose:** Types for talking to the AgentWork portal (agents, dispatch, session events, session status). Every call returns `AgentWorkResult<T>`: either `{ok:true,...}` or `{ok:false, reason, message}`. There is no synthetic or fallback success.

**Interface:** Import from `shared/contracts/agentwork`. Channels live in `shared/contracts/ipc/channels.ts`.

**Rules:** pure types and constants only; no Electron or React; files <= 300 lines.

**Test:** `npx tsc --noEmit -p tsconfig.node.json --composite false`.
