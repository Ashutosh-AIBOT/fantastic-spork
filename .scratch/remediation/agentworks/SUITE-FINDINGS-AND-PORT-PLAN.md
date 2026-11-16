# Your AgentWork Control Suite: where it is, how it works, how to port it

Branch: `feat/agentworks-connector-model`. Status: PLAN ONLY, no app code changed.
Supersedes the "what to take from the third-party fork" part of PLAN.md; keep PLAN.md for the connector ideas.

## Where it is

- Repo: `ashutosh1975272/Cosmic-AgentCoders`, branch **`feat/agentcoders-swarm`** (also a local branch in the parent repo; remote `agentcoders`). The default branch and `feat/teams-whatsapp-control` do NOT contain it.
- Your own design notes (local disk): `~/.gemini/antigravity/brain/af916f99-.../agentwork-control-suite-architecture-plan.md` and four sibling agentwork plans.
- Not searched: the third GitHub account `Ashutosh-AIBOT` (a logged-in account on this machine). Access to it was refused by the tool guard, so it is unchecked.

## What the suite is (files, size)

| File | Lines | Role |
|---|---|---|
| src/main/ipc/agentwork.ipc.ts | 310 | 5 handlers: health, list agents, dispatch query, session events, create agent; uses the card session `persist:card-<id>-agentwork` |
| src/renderer/.../AgentWorkControlModal.tsx | 1589 | 4 tabs: Agent Manager, Quality & Security, Logs, API Explorer |
| src/renderer/.../AgentCodersPanel.tsx | 1796 | Panel with "Control A2A" button, Google login for the portal card |
| src/renderer/.../useAgentCodersStore.ts | 1013 | Swarm state: 6 agents (head, architect, coder, reviewer, tester, executor), tasks, messages, threads |
| src/renderer/.../agentworkAuditPrompts.ts | 150 | 5 audit prompts: Security, Quality, QA, Two-Axis Review, Head gate |
| tests (6 files) | ~1,060 | modal, ipc, prompts, store, parallel query |

"AgentWork" = a hosted portal (`https://agents.excellencetechnologies.in`, built from the open-source `manishiitg/agentworks`) opened as a card with its own Google session. The suite drives that portal's API from the app.

## How a task flows

1. User signs in to the portal card (Google). Session lives in `persist:card-<project>-agentwork`.
2. Control modal lists agents (`/api/agent-directory`), user picks an audit or types a task.
3. App sends `POST /api/query` with the audit prompt; gets a session id.
4. App polls `/api/sessions/<id>/events` and shows the log.
5. The Head agent plans a task, delegates to architect/coder/tester/reviewer/executor, and a final gate says APPROVED or BLOCKED.

Endpoint check against the AgentWorks source: `/api/query` and `/sessions/{id}/events` (+ stream) confirmed. `/api/health` and `/api/agent-directory` were not found in the main server file; verify against the live portal before relying on them.

## Problems that must NOT be copied

1. **Fake success.** If the portal call fails, dispatch returns `success: true` with "0 critical vulnerabilities found. 100% test assertion integrity preserved."; events and agent creation are also faked. A failed security audit must show as failed, never as passed.
2. **Simulated swarm.** The store's six "agents" answer with timers and canned text (no model call). Only the portal path is real.
3. **Hardcoded fallback roster** shown as if live.
4. **Size:** three files of 1,000-1,800 lines; our rule is 300 lines max per file with architecture tests.
5. Untyped payloads (`any`), no logging of failures, no timeout/cancel.

No malicious code patterns were found in these files (checked for eval, dynamic functions, child processes, encoded payloads).

## Port plan (slices; additive, behind a setting that defaults OFF)

A. **Portal client** (main process): typed client for health, directory, query, events; per-card session; timeouts; real errors, no fabricated results; logs via the logger (#17). Tests with a fake server.
B. **Contract + IPC**: shared types in `src/shared/contracts/`, channels added to the parity test, sender validation (#3).
C. **Audit prompt suite**: port the 5 prompts as data with injection-safe escaping of user text; unit tests.
D. **Control modal, split into small files** (tabs: Agents, Audits, Logs, API) under a feature folder with index.ts and AGENTS.md; opened from the existing right-rail control button, so it matches Slack/Teams/WhatsApp control.
E. **Swarm state**: keep only real behaviour; replace the simulated agents with real portal sessions; honest "unavailable" state.
F. **Run history and audit trail**: each dispatch recorded (who, agent, prompt id, outcome), feeding tickets #16, #24, #31.
G. **Chat integration**: `@agentwork` as a fourth target next to `@slack/@teams/@whatsapp` using the existing delegation path and `agentWrite` rule.
H. **Isolation**: strictly per card partition; a test that one card never reads another card's portal session (#12).

Rules: one slice at a time, tests + typecheck + architecture + isolated-worktree gate; never loosen permissions; never touch session partition names; do not run the fork's code.

## Questions before coding

1. Start with slices A-C (backend, no UI risk)? Recommended.
2. Keep the simulated swarm as a clearly-labelled "demo mode", or remove it?
3. Should the third account `Ashutosh-AIBOT` be searched too (needs your approval for me to use its login)?
