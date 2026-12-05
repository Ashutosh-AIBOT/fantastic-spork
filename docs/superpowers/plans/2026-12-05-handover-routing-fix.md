# Handover Routing Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "Assign this task to Hermes" (from Profile Home chat, a card's own chat, or any MCP-connected agent) must actually hand the task off over MCP and launch the coding agent — not silently degrade to a Slack post or get refused as "no powers yet."

**Architecture:** The real handover chain (`executeHandoverAndDispatch`) already exists and is correct. Three routing bugs currently prevent it from being reached: a second, weaker, duplicate handover implementation in `card-agent-runner.ts`; the generic Slack/schedule action-detector running before the real freelancer action in `project-chat-service.ts`; and a synthetic fallback card wrongly gated as "no powers." Each is an independent, additive fix.

**Tech Stack:** TypeScript, Electron (main process), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-05-handover-routing-fix-design.md`

## Global Constraints

- File Size Ratchet Rule: no source file over 300 lines, no test file over 400 lines.
- `npm run typecheck && npx vitest run` must pass before any task is considered done.
- `maybeRunFreelancerChatAction`'s existing behavior and all its existing tests (`tests/unit/freelancer-goals.test.ts`) must keep passing unchanged — this plan reuses it, never modifies its logic.
- `detectAgentAction`'s existing Slack/schedule/scrape behavior must be unaffected for non-freelancer cards and for freelancer-card requests that aren't assignment/handover shaped.

## Review Focus

- A card-control `act()` call where the task text contains "handover" but not a recognized controller name (e.g. "handover to bob") — must not crash, should fall through to the existing generic-action path exactly as an unmatched phrase does today.
- A `project-chat-service` request on a **non-freelancer** card (e.g. `content_creation`) — reordering must not change behavior, since `maybeRunFreelancerChatAction` already returns `null` immediately for non-freelancer projects.
- The synthetic fallback card path (`findCard` when the project genuinely doesn't exist yet) combined with a request that *should* still be refused for an unrelated reason (e.g. a truly destructive action) — removing the powers gate must not accidentally make an unrelated safety refusal disappear; confirm `gateAction`'s `ALWAYS_ALLOWED`/non-gated-action logic is otherwise untouched.
- Calling the newly-exported `executeHandoverAndDispatch` from `card-agent-runner.ts` with no `aiProvider`/network available (offline-style test) — must still return a reply string (possibly with an empty `agentReply`) rather than throwing, matching today's `try/catch` wrapping in `act()`.
- The reordered `project-chat-service.ts` path when `maybeRunFreelancerChatAction` throws (not just returns null) — must not silently swallow a real error; confirm it's awaited inside the same error-handling the function already has.

---

### Task 1: Export `ASSIGN_RE` and `executeHandoverAndDispatch` for reuse

**Files:**
- Modify: `src/main/dashboard/freelancer-chat-actions.ts`
- Test: `tests/unit/freelancer-goals.test.ts` (no new test needed — this step is purely mechanical; Step 2 below is the verification)

**Interfaces:**
- Consumes: nothing new.
- Produces: `export const ASSIGN_RE = ...` (was `const ASSIGN_RE`, same regex, now exported) and `export async function executeHandoverAndDispatch(p: DashboardProject, controller: CodingController, taskText: string, launchVsCode: boolean): Promise<string>` (was non-exported `async function`, same signature and body, now exported). No behavior change.

- [ ] **Step 1: Make the change**

In `src/main/dashboard/freelancer-chat-actions.ts`, change `const ASSIGN_RE = /.../ ` to `export const ASSIGN_RE = /.../` (line 61) and `async function executeHandoverAndDispatch(` to `export async function executeHandoverAndDispatch(` (line 66). No other change to either declaration.

- [ ] **Step 2: Run the existing test suite to confirm zero behavior change**

Run: `npx vitest run tests/unit/freelancer-goals.test.ts`
Expected: PASS, identical results to before the change (exporting a previously-private binding cannot change its own behavior; this run exists to catch an accidental typo in the edit).

- [ ] **Step 3: Run typecheck**

Run: `npm run typecheck`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/main/dashboard/freelancer-chat-actions.ts
git commit -m "refactor(freelancer): export ASSIGN_RE and executeHandoverAndDispatch for reuse"
```

---

### Task 2: Replace `card-agent-runner.ts`'s duplicate handover fast-path with the real chain

**Files:**
- Modify: `src/main/card-control/card-agent-runner.ts`
- Test: `tests/unit/card-agent-runner.test.ts` (new)

**Interfaces:**
- Consumes: Task 1's exported `ASSIGN_RE`, `executeHandoverAndDispatch` from `../dashboard/freelancer-chat-actions`.
- Produces: `act()`'s existing public shape (`NonNullable<CardControlDeps['cardAgents']>['act']`, unchanged signature) — behavior change only: the freelance-card handover branch now matches the same broad phrasing `maybeRunFreelancerChatAction` matches, and actually dispatches instead of only flipping an internal controller flag.

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/card-agent-runner.test.ts
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCardAgentRunner } from '../../src/main/card-control/card-agent-runner'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const temps: string[] = []
afterEach(() => { while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true }); vi.restoreAllMocks() })

function makeProject(overrides: Partial<DashboardProject> = {}): DashboardProject {
  return {
    id: 'proj-ttt', name: 'TicTacToe', level: 'L12', clientName: 'TicTacToe', profileId: 'default',
    teamId: 'system', teamName: 'System', appId: 'app', tokenSource: 'oauth', sourcePreference: 'browser_only',
    sources: [], monitors: [], cardType: 'freelance', createdAt: new Date().toISOString(), ...overrides
  } as DashboardProject
}

describe('createCardAgentRunner.act — freelancer handover', () => {
  it('"assign this task to hermes" (no literal "handover") actually dispatches via executeHandoverAndDispatch, not the Slack-shaped generic action path', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'car-ws-'))
    temps.push(ws)
    const project = makeProject()
    const runner = createCardAgentRunner({
      listProjects: async () => [project],
      monitorStore: undefined as never
    })
    const res = await runner.act('proj-ttt', 'assign this task to hermes: build a tic-tac-toe game', 'vp-person-ashutosh')
    expect(res.ok).toBe(true)
    expect(res.actionType).not.toBe('send_slack')
    expect(res.reply).toContain('Hermes')
    expect(res.reply).not.toContain('Slack')
  })

  it('a literal "handover to hermes" still works (backward compatible with the old narrower phrasing)', async () => {
    const project = makeProject()
    const runner = createCardAgentRunner({ listProjects: async () => [project], monitorStore: undefined as never })
    const res = await runner.act('proj-ttt', 'handover to hermes', 'vp-person-ashutosh')
    expect(res.ok).toBe(true)
    expect(res.actionType).toBe('freelancer_handover')
  })

  it('"handover to bob" (unrecognized controller) falls through to the existing generic-action path without crashing', async () => {
    const project = makeProject()
    const runner = createCardAgentRunner({ listProjects: async () => [project], monitorStore: undefined as never })
    const res = await runner.act('proj-ttt', 'handover to bob', 'vp-person-ashutosh')
    expect(res.ok).toBeDefined() // did not throw
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/card-agent-runner.test.ts`
Expected: FAIL on the first test — today's narrow `/\bhandover(?:\s+to)?\s+.../ ` regex doesn't match "assign this task to hermes", so it falls through to line 157's `detectAgentAction`/Slack-shaped path, and `res.reply` doesn't contain "Hermes" (or may error if no Slack channel/project data exists to classify against — either way, not the expected dispatch reply).

- [ ] **Step 3: Implement in `src/main/card-control/card-agent-runner.ts`**

Add the import: `import { ASSIGN_RE, executeHandoverAndDispatch } from '../dashboard/freelancer-chat-actions'`. Replace lines 139-146 (the `handoverMatch`/`handoverGoalsController`/`cuaCoordinator.handoverSession` block) with: match `task` against `ASSIGN_RE`; if it matches, compute `controller` from the captured group exactly as `maybeRunFreelancerChatAction`'s own `ASSIGN_RE` branch does (`raw === 'hermes' ? 'Hermes' : raw === 'openclaw' ? 'OpenClaw' : raw === 'claude' ? 'Claude' : raw === 'xomni' ? 'Xomni' : 'Antigravity'`), then `const reply = await executeHandoverAndDispatch(p, controller, task, /\b(?:vscode|opencode|agy|folder|desktop|tic\s*tac\s*toe|build|create)\b/i.test(task))`, `proc?.finish('completed')`, and `return { projectId: p.id, cardName: p.name, ok: true, reply, actionType: 'freelancer_handover' }`. Keep the existing `wsMatch`/`workspace:...init goals` block (lines 147-155) exactly as-is below it.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/card-agent-runner.test.ts`
Expected: PASS (3/3).

- [ ] **Step 5: Run the freelancer-goals suite to confirm no regression in the behavior this now shares**

Run: `npx vitest run tests/unit/freelancer-goals.test.ts tests/unit/card-agent-runner.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/main/card-control/card-agent-runner.ts tests/unit/card-agent-runner.test.ts
git commit -m "fix(card-control): act() reuses the real handover+dispatch chain instead of its own partial reimplementation"
```

---

### Task 3: Fix the synthetic fallback card's wrongly-gated `powers`

**Files:**
- Modify: `src/main/card-control/card-agent-runner.ts`
- Test: `tests/unit/card-agent-runner.test.ts` (extend Task 2's file)

**Interfaces:**
- Consumes: nothing new.
- Produces: no signature change — `findCard`'s synthetic fallback object's `powers` field changes from `{}` to `undefined`.

- [ ] **Step 1: Write the failing test**

```ts
// append to tests/unit/card-agent-runner.test.ts, inside a new describe block
describe('createCardAgentRunner.act — synthetic fallback card powers', () => {
  it('a referenced-but-not-yet-real card (synthetic fallback) is not refused with "no powers yet" for a plain capability-listing request', async () => {
    const runner = createCardAgentRunner({ listProjects: async () => [], monitorStore: undefined as never })
    const res = await runner.act('world-news', 'what can you do here', 'vp-person-ashutosh')
    expect(res.reply.toLowerCase()).not.toContain('no powers yet')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/card-agent-runner.test.ts`
Expected: FAIL — `findCard` returns the synthetic fallback with `powers: {}`, `gateAction` treats that as every power explicitly off, and the generic action path refuses with the "no powers yet" message (exact refusal text to confirm against `NO_POWERS_MESSAGE` in `src/xomni/actions/run/power.ts` — match whatever that constant's actual text is; adjust the assertion's substring if it differs from "no powers yet").

- [ ] **Step 3: Implement**

In `src/main/card-control/card-agent-runner.ts` line 77, change `powers: {}` to `powers: undefined`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/card-agent-runner.test.ts`
Expected: PASS (4/4 across both describe blocks).

- [ ] **Step 5: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS; compare any failures against the known pre-existing 16-failure baseline (card-type-count and git-repo-scan assertions, unrelated) — report any new failure by name.

- [ ] **Step 6: Commit**

```bash
git add src/main/card-control/card-agent-runner.ts tests/unit/card-agent-runner.test.ts
git commit -m "fix(card-control): synthetic fallback card is ungated (powers: undefined) instead of all-off"
```

---

### Task 4: Fix routing order in `project-chat-service.ts`

**Files:**
- Modify: `src/main/dashboard/project-chat-service.ts`
- Test: `tests/unit/project-chat-service.test.ts` (extend existing file)

**Interfaces:**
- Consumes: Task 1's exported names are not needed here (this task only reorders two existing calls); consumes the existing `maybeRunFreelancerChatAction(question, project, history)` and `detectAgentAction(question, project, channelId)` as already imported in this file.
- Produces: no signature change to the service's own public methods — behavior change only (which handler gets first refusal on a message).

- [ ] **Step 1: Write the failing test**

Read `tests/unit/project-chat-service.test.ts` first for its exact `project()`/service-construction fixture helpers and mocking style, then add (matching that style):

```ts
it('a freelancer-card assignment message ("assign this task to hermes") is handled by the real freelancer action, not the generic Slack/schedule detector', async () => {
  // Build a freelance-type project via this file's existing `project()`-style fixture helper,
  // send "assign this task to hermes: build a tic-tac-toe game" through the service's normal
  // message-handling entry point, and assert the reply mentions "Hermes"/the handover chain's
  // own wording and does NOT contain whatever string this file's existing Slack-path tests
  // assert on for a `send_slack` classification (check those existing tests for the exact marker).
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/project-chat-service.test.ts`
Expected: FAIL — `detectAgentAction` runs first today and classifies the message before `maybeRunFreelancerChatAction` gets a chance.

- [ ] **Step 3: Implement in `src/main/dashboard/project-chat-service.ts`**

Change lines 333-334 from:
```ts
const directAction = project ? detectAgentAction(question, project, channelId) : null
if (!directAction && project) { const freeReply = await maybeRunFreelancerChatAction(question, project, history); if (freeReply) {...; return} }
```
to try the freelancer action first:
```ts
const freelancerReply = project ? await maybeRunFreelancerChatAction(question, project, history) : null
if (freelancerReply) { /* keep whatever this block already does with `freeReply` today — same handling, just reached via the new variable name */ }
else { const directAction = project ? detectAgentAction(question, project, channelId) : null; /* existing logic that used `directAction` continues unchanged below this point */ }
```
Preserve every line of existing behavior inside each branch — this step only swaps which check runs first and gates the other on its result, matching exactly what the spec's Decision 2 describes. Do not change what happens once either branch's result is known.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/project-chat-service.test.ts`
Expected: PASS.

- [ ] **Step 5: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS; compare against the known pre-existing 16-failure baseline, report any new failure by name.

- [ ] **Step 6: Commit**

```bash
git add src/main/dashboard/project-chat-service.ts tests/unit/project-chat-service.test.ts
git commit -m "fix(dashboard): freelancer card actions are tried before the generic Slack/schedule detector"
```
