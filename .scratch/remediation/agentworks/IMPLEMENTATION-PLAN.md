# AgentWork Control Suite: end-to-end implementation plan (Cosmic-Browser)

Branch: `feat/agentworks-connector-model` (local only; not pushed). Source of truth for the original suite:
`ashutosh1975272/Cosmic-AgentCoders@feat/agentcoders-swarm` (read-only reference, see SUITE-FINDINGS-AND-PORT-PLAN.md).

## Decisions (made so work can proceed; change any by telling me)

D1 No fake results anywhere. A failed portal call is shown as failed / unreachable / signed-out.
D2 The simulated swarm (timers + canned text) is NOT ported. Agents shown are the portal's real agents or an
   explicitly labelled "roster not loaded" state. No demo mode.
D3 AgentWork is NOT added to `AppId` ('slack' | 'teams' | 'whatsapp'). That type drives exhaustive records across
   the app; widening it would break existing code. AgentWork is its own `AgentWorkPortal` feature with its own
   session partition `persist:card-<projectId>-agentwork` (same string the original suite used; no existing
   partition name changes).
D4 Everything is additive and OFF by default (`showDashboardAgentWork` style setting, default false). Slack, Teams,
   WhatsApp, A2A delegation and permissions are untouched until a slice is proven.
D5 `agentWrite` rule unchanged; AgentWork never posts into Slack/Teams/WhatsApp by itself.
D6 Folder layout follows the architecture tests: feature folders with index.ts + AGENTS.md, files <= 300 lines,
   layer direction shared <- main|renderer, no deep imports.

## Target structure

shared/contracts/agentwork/   types, channel payloads, result unions (pure)
shared/agentwork/             audit prompt suite (pure data + escaping)
main/agentwork/               portal-client.ts (fetch, timeout, typed errors), session.ts, ipc.ts, index.ts, AGENTS.md
preload                       window.api.agentwork wrapper
renderer/components/agentwork/ ControlModal + one file per tab + hooks, index.ts, AGENTS.md
tests/unit/agentwork/, tests/ui/agentwork/

## Slices and acceptance (each: tests first, typecheck, architecture tests, full suite, own commit)

S1 Contracts + prompt suite
   - Typed results: `{ok:true,...} | {ok:false, reason:'unreachable'|'signed_out'|'timeout'|'bad_response'|'http_error', ...}`
   - 5 audit prompts ported as data; user text is fenced and cannot break out of the prompt.
   - Accept: unit tests for escaping and for every suite id.
S2 Portal client (main)
   - health, listAgents, dispatchQuery, getSessionEvents, createAgent; base URL validated (https, host allowlist
     = default portal + user-set URL); 15 s timeout; abort; cookies only from the card partition.
   - Accept: tests with a fake HTTP server prove: success mapping, 401 => signed_out, network error => unreachable,
     timeout, malformed JSON => bad_response, NEVER a synthetic success.
S3 IPC + preload
   - Channels added to channels.ts, AgentWorkApi in contracts, handlers via handleInvoke, preload wrapper;
     logging through the app logger (redacted, no cookies).
   - Accept: ipc-parity test passes with no new known drift.
S4 Sign-in and session status
   - `agentwork:session-status` (ready / signed_out / unreachable) and a sign-in window on the card partition.
   - Accept: status tests with a fake session; partition name asserted.
S5 Renderer state
   - Small zustand store: agents, runs (id, audit id, status, started/finished), events; polling with backoff and
     cancel; per-project keys so cards never share state.
   - Accept: store tests incl. two projects isolated.
S6 Control modal (split files)
   - Tabs: Agents | Audits | Logs | API. Honest empty/error states. Opened from the existing right-rail control host
     for the card; hidden unless the setting is on.
   - Accept: UI tests (tab switch, audit dispatch success + failure shown as failure, signed-out banner).
S7 Run history + audit trail
   - Each dispatch persisted (who, audit id, outcome) via the logger/audit stream (feeds tickets #16, #24, #31).
S8 Chat target `@agentwork`
   - Delegation path reuses parse-delegation; read/ask only (no channel posts). Accept: parse + runner tests.
S9 Hardening and docs
   - Isolation test (card A cannot read card B's session/state), AGENTS.md files, README section, tickets updated.

## Gates per slice
`npm run typecheck`, `npx vitest run tests/architecture`, targeted tests, then full `npx vitest run --maxWorkers=3`.
No eslint (machine not confirmed clean). No push.

## Risks
- Portal endpoints `/api/health` and `/api/agent-directory` unverified (only `/api/query` and session events confirmed
  in source). The client treats unknown routes as `http_error`/`bad_response`, never as success.
- Google sign-in inside Electron may be blocked by Google; S4 reuses the app's existing browser-UA approach and
  falls back to opening the portal in the system browser with a clear message.
