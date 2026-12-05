# Per-Card Daily Observer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every real card (not just the owner's profile-home card) gets its own automatic first-of-the-day System-mode chat and Goals-mode plan, built from one shared laptop scan and that card's own scope — no card re-scans the laptop itself.

**Architecture:** A new `DailyObserver` runs the existing laptop scan once per day. A new `DailyCardPlanner` loops over every real card (reusing the already-generic `eveningCards()`), builds each card's scope+scan context, asks the existing agent-call path for a short plan in the same fenced-JSON shape Goals mode already parses, and stores it via a second `MyGoalsStore` instance keyed by `cardId`. `SystemModeService` triggers both once per day alongside its existing startup/wake ticks. A new IPC getter + push event hands the finished plan to the renderer, which is the only place a chat object can actually be created (chats are `localStorage`-only); a small hook on each card's chat view turns a ready plan into that day's `sys-YYYY-MM-DD` chat and seeds Goals mode with the same tasks.

**Tech Stack:** TypeScript, Electron (main + renderer), Vitest, existing `MyGoalsStore`, `ensureMidnightDailyPlan`, `extractPlan`, `askAgentEngine`.

**Spec:** `docs/superpowers/specs/2026-12-05-per-card-daily-observer-design.md`

## Global Constraints

- File Size Ratchet Rule: no source file over 300 lines, no test file over 400 lines (`npx vitest run tests/architecture/file-size.test.ts`).
- `npm run typecheck && npx vitest run` must pass before any task is considered done.
- The owner's existing per-60s `runCycle`/hierarchy pipeline (Earthly Identity → Workspace → Profile Home) must be unaffected — the new per-card planning is a separate once-per-day pass, not folded into it.
- No card may scan the laptop itself; only `DailyObserver` calls `runEarthScan()`.
- `ensureMidnightDailyPlan`'s existing owner call site (`system-mode/index.ts:66-72`) must keep working unchanged — new parameters are optional.
- Chats remain `localStorage`-only in the renderer; no task may attempt to write a `Conv` from the main process.

## Review Focus

- A card with no `CARD_TYPES` entry for its type (e.g. an id that doesn't match any `CardTypeOption.id`) — the scope-context build must fall back to a plain string, not throw or produce `undefined` in the prompt.
- `DailyObserver` running twice in the same process lifetime on the same calendar day (startup tick immediately followed by a wake tick) — must scan once, not twice.
- A card whose agent call (`askAgentEngine`) throws or returns unparsable text — `ensureMidnightDailyPlan` must still write *something* (fall back to its existing templated plan) rather than skip that card silently forever.
- The renderer hook running on a card that already has today's `sys-YYYY-MM-DD` chat (e.g. the user already opened System mode and chatted today) — must not overwrite or duplicate it.
- The push event arriving for a card whose chat view isn't mounted (window closed, or a different card open) — must not crash and must still be picked up correctly when that card's view next mounts (the mount-time check is the source of truth; the push event is just a faster path).

---

### Task 1: Export `eveningCards`, add optional scope/plan hooks to `ensureMidnightDailyPlan`

**Files:**
- Modify: `src/main/laptop/self-growing-boot.ts`
- Modify: `src/main/system-mode/midnight-planner.ts`
- Test: `tests/unit/system-mode/midnight-planner.test.ts` (extend existing file — confirm it exists; if not, create it alongside the existing `tests/unit/system-mode/` test(s))

**Interfaces:**
- Consumes: nothing new.
- Produces: `export const eveningCards = (): EveningCardTarget[]` (was module-private `const eveningCards`, now exported — no signature change). `ensureMidnightDailyPlan(opts)` gains two new optional fields on its existing `opts` object: `scopeContext?: string` (appended as one extra `GoalComment` note, author `'system-mode:midnight'`) and `generatePlan?: (ctx: { scopeContext: string; yesterdayStatus: MidnightRolloverSummary['yesterdayStatus']; humanDoneCount: number; aiDoneCount: number }) => Promise<{ summary: string; tasks: string[] } | null>` — when provided and it resolves to a non-null value, its `tasks` replace the hardcoded fallback `plannedTasks` array (lines 83-87 today) and its `summary` is appended as one more note; when it resolves `null` or isn't provided, behavior is identical to today.

- [ ] **Step 1: Write the failing test for the new hooks**

```ts
// append to tests/unit/system-mode/midnight-planner.test.ts (or create it if no file there yet,
// following the existing fixture style in tests/unit/system-mode.test.ts: mkdtempSync + afterEach cleanup)
import { ensureMidnightDailyPlan } from '../../../src/main/system-mode/midnight-planner'
import { createInitialMyGoalsDocument } from '../../../src/shared/my-goals'

it('uses generatePlan tasks and appends scopeContext as a note when both are provided', async () => {
  const doc = createInitialMyGoalsDocument(2026, '', new Date().toISOString())
  const saved: Array<{ personId: string; date: string; patch: unknown }> = []
  const ok = await ensureMidnightDailyPlan({
    personId: 'proj-demo',
    today: '2026-12-06',
    getGoals: async () => doc,
    saveDayResult: async (personId, date, patch) => { saved.push({ personId, date, patch }); return doc },
    scopeContext: 'Scope: freelance coding project for client X.',
    generatePlan: async () => ({ summary: 'Yesterday: shipped the login form.', tasks: ['Fix the signup bug', 'Reply to client email'] })
  })
  expect(ok).toBe(true)
  const notes = (saved[0]!.patch as { notes: Array<{ text: string }> }).notes
  expect(notes.some((n) => n.text.includes('Scope: freelance coding project for client X.'))).toBe(true)
  expect(notes.some((n) => n.text.includes('Yesterday: shipped the login form.'))).toBe(true)
  expect(notes.some((n) => n.text.includes('Fix the signup bug'))).toBe(true)
  expect(notes.some((n) => n.text.includes('Review morning Earthly Identity scan'))).toBe(false) // the hardcoded fallback must NOT appear
})

it('falls back to the existing templated plan when generatePlan resolves null', async () => {
  const doc = createInitialMyGoalsDocument(2026, '', new Date().toISOString())
  const saved: Array<{ patch: unknown }> = []
  await ensureMidnightDailyPlan({
    personId: 'proj-demo2',
    today: '2026-12-06',
    getGoals: async () => doc,
    saveDayResult: async (_p, _d, patch) => { saved.push({ patch }); return doc },
    generatePlan: async () => null
  })
  const notes = (saved[0]!.patch as { notes: Array<{ text: string }> }).notes
  expect(notes.some((n) => n.text.includes('Review morning Earthly Identity scan'))).toBe(true)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/system-mode/midnight-planner.test.ts`
Expected: FAIL (`scopeContext`/`generatePlan` aren't read by `ensureMidnightDailyPlan` today, so the hardcoded fallback text appears in both cases and the first assertion's `toBe(false)` fails).

- [ ] **Step 3: Implement in `src/main/system-mode/midnight-planner.ts`**

Add `scopeContext?: string` and `generatePlan?: (ctx) => Promise<{ summary: string; tasks: string[] } | null>` to the `opts` parameter type. After computing `improvementFocus` and before computing `plannedTasks`, if `opts.generatePlan` is provided, `await` it with `{ scopeContext: opts.scopeContext ?? '', yesterdayStatus, humanDoneCount, aiDoneCount }`; if it resolves non-null, use its `tasks` array in place of the existing `node?.points?.length ? ... : [...]` ternary's result entirely (keep the `node?.points`-from-an-existing-plan branch as the first check — a real existing plan still wins over a freshly generated one, matching today's priority), and push one more `GoalComment` with the generated `summary` text (id `` `auto-gen-${opts.today}` ``) into the `notes` array before the existing push. If `opts.scopeContext` is provided (regardless of `generatePlan`), push one more note (id `` `auto-scope-${opts.today}` ``) with its text, placed first in `notes` (before the header note). Keep every other line unchanged.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/system-mode/midnight-planner.test.ts`
Expected: PASS.

- [ ] **Step 5: Export `eveningCards` in `src/main/laptop/self-growing-boot.ts`**

Change `const eveningCards = (): EveningCardTarget[] => {` to `export const eveningCards = (): EveningCardTarget[] => {`. No other change. `EveningCardTarget` is already exported (confirm; export it too if it isn't).

- [ ] **Step 6: Run full test suite**

Run: `npm run typecheck && npx vitest run tests/unit/system-mode.test.ts tests/unit/system-mode/midnight-planner.test.ts tests/unit/self-growing-boot.test.ts`
Expected: PASS, no regressions (the owner's existing midnight-plan call site in `system-mode/index.ts` passes neither new field, so its behavior is byte-for-byte identical).

- [ ] **Step 7: Commit**

```bash
git add src/main/laptop/self-growing-boot.ts src/main/system-mode/midnight-planner.ts tests/unit/system-mode/midnight-planner.test.ts
git commit -m "feat(system-mode): optional scope/generated-plan hooks in ensureMidnightDailyPlan, export eveningCards"
```

---

### Task 2: `DailyObserver` — one shared laptop scan per day

**Files:**
- Create: `src/main/system-mode/daily-observer.ts`
- Test: `tests/unit/system-mode/daily-observer.test.ts`

**Interfaces:**
- Consumes: nothing new (takes a `runEarthScan: () => Promise<{ ok: boolean; summary: string }>` function shaped exactly like `SystemModeDeps.runEarthScan`).
- Produces:
```ts
export interface DailyObserverDeps {
  userData: string
  runEarthScan: () => Promise<{ ok: boolean; summary: string }>
  now?: () => Date
}
export class DailyObserver {
  constructor(deps: DailyObserverDeps)
  /** Runs the scan once for today's local date; returns the cached/fresh summary either way. No-ops (returns the cached summary) if already run today. */
  runOnceToday(): Promise<{ summary: string; ranNow: boolean }>
}
```
Persists to `<userData>/daily-observer.json` as `{ date: string; summary: string }` via the existing `atomicWriteFileSync`/`atomicWriteFile` helper (match whichever the `node:fs` sync vs. promise variant other `system-mode` files use — `midnight-planner.ts`'s sibling `my-goals-store.ts` uses the async `atomicWriteFile`; use that).

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/system-mode/daily-observer.test.ts
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DailyObserver } from '../../../src/main/system-mode/daily-observer'

const dirs: string[] = []
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })
const mkDir = (): string => { const d = mkdtempSync(join(tmpdir(), 'daily-observer-')); dirs.push(d); return d }

describe('DailyObserver', () => {
  it('runs the scan once for today, and returns the cached summary without re-scanning on a second call', async () => {
    const userData = mkDir()
    const scan = vi.fn(async () => ({ ok: true, summary: 'All clear.' }))
    const obs = new DailyObserver({ userData, runEarthScan: scan, now: () => new Date('2026-12-06T08:00:00') })
    const first = await obs.runOnceToday()
    expect(first.ranNow).toBe(true)
    expect(first.summary).toBe('All clear.')
    const second = await obs.runOnceToday()
    expect(second.ranNow).toBe(false)
    expect(second.summary).toBe('All clear.')
    expect(scan).toHaveBeenCalledTimes(1)
  })

  it('a fresh DailyObserver instance reading the same userData on the same day also skips re-scanning', async () => {
    const userData = mkDir()
    const scan1 = vi.fn(async () => ({ ok: true, summary: 'First.' }))
    await new DailyObserver({ userData, runEarthScan: scan1, now: () => new Date('2026-12-06T08:00:00') }).runOnceToday()
    const scan2 = vi.fn(async () => ({ ok: true, summary: 'Second.' }))
    const result = await new DailyObserver({ userData, runEarthScan: scan2, now: () => new Date('2026-12-06T20:00:00') }).runOnceToday()
    expect(result.ranNow).toBe(false)
    expect(result.summary).toBe('First.')
    expect(scan2).not.toHaveBeenCalled()
  })

  it('scans again on a new calendar day', async () => {
    const userData = mkDir()
    const scan = vi.fn(async () => ({ ok: true, summary: 'Day summary.' }))
    await new DailyObserver({ userData, runEarthScan: scan, now: () => new Date('2026-12-06T08:00:00') }).runOnceToday()
    const next = await new DailyObserver({ userData, runEarthScan: scan, now: () => new Date('2026-12-07T08:00:00') }).runOnceToday()
    expect(next.ranNow).toBe(true)
    expect(scan).toHaveBeenCalledTimes(2)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/system-mode/daily-observer.test.ts`
Expected: FAIL (`daily-observer.ts` doesn't exist yet).

- [ ] **Step 3: Implement `src/main/system-mode/daily-observer.ts`**

Use `localDateIso` from `../../shared/system-mode` (same local-date helper `SystemModeService` already uses) to compute today's date string from `deps.now?.() ?? new Date()`. On `runOnceToday()`: read `<userData>/daily-observer.json` (missing/unparsable → treat as no prior scan, mirroring the `try { JSON.parse(...) } catch { ... }` pattern in `my-goals-store.ts`'s `load()`); if its `date` matches today, return `{ summary: stored.summary, ranNow: false }`; otherwise call `deps.runEarthScan()`, write `{ date: today, summary: res.summary }` via `atomicWriteFile`, and return `{ summary: res.summary, ranNow: true }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/system-mode/daily-observer.test.ts`
Expected: PASS (3/3).

- [ ] **Step 5: Run full test suite**

Run: `npm run typecheck && npx vitest run tests/unit/system-mode/daily-observer.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/main/system-mode/daily-observer.ts tests/unit/system-mode/daily-observer.test.ts
git commit -m "feat(system-mode): DailyObserver runs the shared laptop scan once per day"
```

---

### Task 3: `DailyCardPlanner` — scope-aware per-card plan generation

**Files:**
- Create: `src/main/system-mode/daily-card-planner.ts`
- Test: `tests/unit/system-mode/daily-card-planner.test.ts`

**Interfaces:**
- Consumes: Task 1's `ensureMidnightDailyPlan` (with `scopeContext`/`generatePlan`) and `eveningCards()`/`EveningCardTarget` (`{ cardId: string; personId: string; level: CardLevelId; isOwnerCard: boolean }`); `CARD_TYPES`/`CardTypeOption` from `../../shared/card-types`; `MyGoalsStore` from `../people/my-goals-store` (constructed with a *different* file path than the owner's store — this task does not touch `MyGoalsStore` itself).
- Produces:
```ts
export interface DailyCardPlannerDeps {
  userData: string
  listCards: () => EveningCardTarget[] // Task 1's exported eveningCards, injected so this module stays unit-testable
  observerSummary: string
  askAgent: (cardId: string, level: string, prompt: string) => Promise<string> // same shape as laptop/index.ts's existing askAgentEngine('hermes', prompt, personId, {cardId, level, label}) call, wrapped by the caller
  now?: () => Date
}
export class DailyCardPlanner {
  constructor(deps: DailyCardPlannerDeps)
  /** Plans today for every non-owner card that doesn't already have today's plan written. Returns the cardIds it planned. */
  runForAllCards(): Promise<string[]>
}
```

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/system-mode/daily-card-planner.test.ts
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DailyCardPlanner } from '../../../src/main/system-mode/daily-card-planner'
import { MyGoalsStore } from '../../../src/main/people/my-goals-store'

const dirs: string[] = []
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })
const mkDir = (): string => { const d = mkdtempSync(join(tmpdir(), 'card-planner-')); dirs.push(d); return d }

describe('DailyCardPlanner', () => {
  it('skips owner cards, plans every non-owner card using its own CARD_TYPES scope and the shared observer summary', async () => {
    const userData = mkDir()
    const askAgent = vi.fn(async (_cardId, _level, prompt: string) => {
      expect(prompt).toContain('All clear.') // the shared observer summary reached the prompt
      return 'Yesterday went fine.\n```json\n[{"title":"Fix the bug","minutes":30,"priority":1}]\n```'
    })
    const planner = new DailyCardPlanner({
      userData,
      listCards: () => [
        { cardId: 'earthly-identity', personId: 'vp-person-ashutosh', level: 'L8', isOwnerCard: true },
        { cardId: 'proj-demo', personId: 'vp-person-ashutosh', level: 'L12', isOwnerCard: false }
      ],
      observerSummary: 'All clear.',
      askAgent,
      now: () => new Date('2026-12-06T08:00:00')
    })
    const planned = await planner.runForAllCards()
    expect(planned).toEqual(['proj-demo'])
    expect(askAgent).toHaveBeenCalledTimes(1)

    const store = new MyGoalsStore(join(userData, 'card-goals.json'))
    const doc = await store.get('proj-demo')
    const notes = doc.resultsByDate['2026-12-06']!.notes
    expect(notes.some((n) => n.text.includes('Fix the bug'))).toBe(true)
  })

  it('does not call askAgent again for a card already planned today', async () => {
    const userData = mkDir()
    const askAgent = vi.fn(async () => '```json\n[{"title":"Task","minutes":15,"priority":2}]\n```')
    const deps = { userData, listCards: () => [{ cardId: 'proj-demo', personId: 'p1', level: 'L12' as const, isOwnerCard: false }], observerSummary: 'ok', askAgent, now: () => new Date('2026-12-06T08:00:00') }
    await new DailyCardPlanner(deps).runForAllCards()
    const second = await new DailyCardPlanner({ ...deps, now: () => new Date('2026-12-06T20:00:00') }).runForAllCards()
    expect(second).toEqual([])
    expect(askAgent).toHaveBeenCalledTimes(1)
  })

  it('one card whose agent call throws does not stop the others from being planned, and still gets the templated fallback plan', async () => {
    const userData = mkDir()
    const askAgent = vi.fn(async (cardId: string) => { if (cardId === 'proj-broken') throw new Error('agent down'); return '```json\n[{"title":"OK task","minutes":15,"priority":2}]\n```' })
    const planner = new DailyCardPlanner({
      userData,
      listCards: () => [
        { cardId: 'proj-broken', personId: 'p1', level: 'L12' as const, isOwnerCard: false },
        { cardId: 'proj-fine', personId: 'p1', level: 'L12' as const, isOwnerCard: false }
      ],
      observerSummary: 'ok',
      askAgent,
      now: () => new Date('2026-12-06T08:00:00')
    })
    const planned = await planner.runForAllCards()
    expect(planned.sort()).toEqual(['proj-broken', 'proj-fine'])
    const store = new MyGoalsStore(join(userData, 'card-goals.json'))
    const brokenNotes = (await store.get('proj-broken')).resultsByDate['2026-12-06']!.notes
    expect(brokenNotes.some((n) => n.text.includes('Review morning Earthly Identity scan'))).toBe(true) // fell back to the templated plan
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/system-mode/daily-card-planner.test.ts`
Expected: FAIL (`daily-card-planner.ts` doesn't exist yet).

- [ ] **Step 3: Implement `src/main/system-mode/daily-card-planner.ts`**

Construct one `MyGoalsStore` instance in the constructor, pointed at `join(deps.userData, 'card-goals.json')` (a different file from the owner's `my-goals.json`-style path, so there is never a key collision between personIds and cardIds). In `runForAllCards()`, compute `today` via `localDateIso(deps.now?.() ?? new Date())` (reuse the same helper Task 2 uses), filter `deps.listCards()` to `!c.isOwnerCard`, and for each remaining card: build `scopeContext` as `` `Scope: ${CARD_TYPES.find((t) => t.id === <mapped card type, see note> )?.description ?? 'General card.'}\nShared laptop scan: ${deps.observerSummary}` `` — note: `EveningCardTarget` has no `cardType` field, so derive the scope text from the card's own existing goals/activity instead when a direct `CARD_TYPES` match isn't available; the simplest correct mapping for this task is to look up `CARD_TYPES` by matching `card.cardId`'s prefix against known folder/type conventions only when confident, and otherwise fall back to the generic `'General card.'` string — do not guess at a mapping Task 1/2 didn't establish; call out this fallback clearly in the implementation so Task 6 (renderer) can later improve it if the owner wants per-type scope text to be richer. Call `deps.askAgent(card.cardId, card.level, buildCardPlanPrompt(scopeContext))` where `buildCardPlanPrompt(scopeContext: string): string` is a small new local function asking the agent, explicitly, in this order (per spec Decision 9 — think like a human planning tomorrow, card = a person's work/workspace run like a company): (1) what this card likely did yesterday given its own scope and goals; (2) the smallest next useful thing today, not a wishlist; (3) whether anything in the shared scan/this card's own recent knowledge is actually relevant to its goals and worth a closer look, even unprompted; (4) only where the card's own scope is about building something income-generating, whether there's a real gap/opportunity worth turning into an idea — never invent one when there isn't — ending with a JSON task list in the exact fenced format `modePrompt('goals', ...)` uses. Wrap the call in a `try/catch`, assigning the result to `let agentReply = ''` on success or leaving it `''` on a caught error (log the error, do not rethrow — the loop must continue to the next card regardless). Then, for every card (whether its `askAgent` call succeeded or threw), call `ensureMidnightDailyPlan({ personId: card.cardId, today, getGoals: cardStore.get.bind(cardStore), saveDayResult: cardStore.upsertDayResult.bind(cardStore), scopeContext, generatePlan: async () => { const { text, tasks } = extractPlan(agentReply); return tasks.length ? { summary: text, tasks: tasks.map((t) => t.title) } : null } })` — when `agentReply` is `''` (the throw case), `extractPlan('')` yields no `tasks`, so `generatePlan` resolves `null` and `ensureMidnightDailyPlan` falls back to its own templated plan exactly as Task 1's second test proved. Collect and return the `cardId`s for which `ensureMidnightDailyPlan` returned `true`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/system-mode/daily-card-planner.test.ts`
Expected: PASS (2/2).

- [ ] **Step 5: Run full test suite and file-size check**

Run: `npm run typecheck && npx vitest run tests/unit/system-mode/daily-card-planner.test.ts tests/unit/system-mode/midnight-planner.test.ts tests/architecture/file-size.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/main/system-mode/daily-card-planner.ts tests/unit/system-mode/daily-card-planner.test.ts
git commit -m "feat(system-mode): DailyCardPlanner generates each non-owner card's own scope-aware day plan"
```

---

### Task 4: Wire `DailyObserver` + `DailyCardPlanner` into `SystemModeService` and `laptop/index.ts`

**Files:**
- Modify: `src/main/system-mode/index.ts`
- Modify: `src/main/laptop/index.ts`
- Test: `tests/unit/system-mode.test.ts` (extend existing file)

**Interfaces:**
- Consumes: Task 2's `DailyObserver`, Task 3's `DailyCardPlanner`, Task 1's exported `eveningCards`.
- Produces: `SystemModeDeps` gains one new optional field: `runDailyCardPlans?: () => Promise<string[]>` (the already-wired `DailyObserver.runOnceToday()` → `DailyCardPlanner.runForAllCards()` composition, built once in `laptop/index.ts` and passed in — `SystemModeService` itself stays agnostic of `DailyObserver`/`DailyCardPlanner` construction details). `SystemModeService.startupTick`/`wakeTick` call `this.deps.runDailyCardPlans?.()` once, guarded so it only actually runs once per calendar day even if both ticks fire close together.

- [ ] **Step 1: Write the failing test**

```ts
// append to tests/unit/system-mode.test.ts
it('calls runDailyCardPlans once per day from startupTick, and again from wakeTick only on a new day', async () => {
  const dir = mkDir()
  let day = '2026-12-06T08:00:00'
  const runDailyCardPlans = vi.fn(async () => ['proj-demo'])
  const svc = new SystemModeService({
    userData: dir, ownerId: 'owner-1',
    getGoals: async () => createInitialMyGoalsDocument(2026, '', new Date().toISOString()),
    getWorkEvents: () => [], getCards: () => [],
    runEarthScan: async () => ({ ok: true, summary: 'ok' }),
    isBusy: () => ({ busy: false }),
    now: () => new Date(day),
    runDailyCardPlans
  })
  await svc.startupTick()
  expect(runDailyCardPlans).toHaveBeenCalledTimes(1)
  await svc.wakeTick() // same day
  expect(runDailyCardPlans).toHaveBeenCalledTimes(1)
  day = '2026-12-07T08:00:00'
  await svc.wakeTick() // new day
  expect(runDailyCardPlans).toHaveBeenCalledTimes(2)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/system-mode.test.ts`
Expected: FAIL (`runDailyCardPlans` isn't in `SystemModeDeps` and isn't called anywhere yet).

- [ ] **Step 3: Implement in `src/main/system-mode/index.ts`**

Add `runDailyCardPlans?: () => Promise<string[]>` to `SystemModeDeps`. Add a private field `private dailyCardPlansDate: string | null = null`. Add a private method `private async runDailyCardPlansOnce(): Promise<void> { const today = localDateIso(this.now()); if (!this.deps.runDailyCardPlans || this.dailyCardPlansDate === today) return; this.dailyCardPlansDate = today; await this.deps.runDailyCardPlans().catch((e) => this.deps.log?.(`daily card plans failed: ${e instanceof Error ? e.message : String(e)}`)) }`. Call `await this.runDailyCardPlansOnce()` at the top of `runCycle` (before the existing `ensureToday(this.deps.ownerId)` line), inside the existing `try` block.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/system-mode.test.ts`
Expected: PASS.

- [ ] **Step 5: Wire real construction in `src/main/laptop/index.ts`**

Inside the same `import('electron').then(({ app, powerMonitor }) => { ... })` block that already builds `startSystemMode({...})`, before that call, construct `const dailyObserver = new DailyObserver({ userData: app.getPath('userData'), runEarthScan: async () => { const rep = await runMorningRoutine({ trigger: 'startup-catchup' }); return { ok: true, summary: rep.verdict?.headline || `Earthly scan done (${rep.finishedAt})` } } })` (reuse the exact body already written inline for `runEarthScan:` today — do not duplicate the `runMorningRoutine` call in two places long-term, but for this task it's acceptable to factor it into one local `const runScan = async () => {...}` used by both `dailyObserver` and the existing `runEarthScan:` field, to avoid double-scanning). Construct `const dailyCardPlanner = new DailyCardPlanner({ userData: app.getPath('userData'), listCards: eveningCards, observerSummary: '', askAgent: (cardId, level, prompt) => askAgentEngine('hermes', prompt, OWNER_ID, { cardId, level, label: cardId }) })` — `observerSummary` is a placeholder here because it must come from the *result* of `dailyObserver.runOnceToday()`, so instead pass `runDailyCardPlans: async () => { const { summary } = await dailyObserver.runOnceToday(); return new DailyCardPlanner({ userData: app.getPath('userData'), listCards: eveningCards, observerSummary: summary, askAgent: (cardId, level, prompt) => askAgentEngine('hermes', prompt, OWNER_ID, { cardId, level, label: cardId }) }).runForAllCards() }` as the `SystemModeDeps.runDailyCardPlans` field (construct a fresh `DailyCardPlanner` per call with that day's real summary, rather than trying to mutate a shared instance's `observerSummary`).

- [ ] **Step 6: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS, no regressions (compare the pre-existing failure count against this plan's earlier runs — report any new failure by name).

- [ ] **Step 7: Commit**

```bash
git add src/main/system-mode/index.ts src/main/laptop/index.ts tests/unit/system-mode.test.ts
git commit -m "feat(system-mode): trigger DailyObserver + DailyCardPlanner once per day from startup/wake ticks"
```

---

### Task 5: IPC getter + push event for a card's ready plan

**Files:**
- Modify: `src/shared/ipc-contract.ts`
- Modify: `src/main/system-mode/index.ts`
- Test: `tests/unit/system-mode.test.ts` (extend existing file)

**Interfaces:**
- Consumes: Task 4's card-scoped `MyGoalsStore` (via a new accessor, see Step 3).
- Produces: `IpcChannels.SystemModeCardPlanGet` (invoke, `(cardId: string) => PeopleResult<{ date: string; summary: string; tasks: PlanTask[] } | null>`) and `IpcChannels.SystemModeCardPlansReady` (push, payload `{ cardIds: string[]; date: string }`, sent to every `BrowserWindow` via `webContents.send` — same pattern `XomniVoiceChannels.DownloadProgress` already uses in `xomni-voice/ipc.ts`).

- [ ] **Step 1: Write the failing test**

```ts
// append to tests/unit/system-mode.test.ts
it('SystemModeCardPlanGet IPC tool returns the card\'s today plan once DailyCardPlanner has written it', async () => {
  // This test exercises the exported getCardDailyPlan(userData, cardId, today) helper directly
  // (the thing the IPC handler calls), rather than going through Electron's ipcMain — matching
  // how other main-process IPC handlers in this codebase are tested (see system-mode/index.ts's
  // existing wrapIpc usage: the handler is a thin wrapper, the logic underneath is what's tested).
  const dir = mkDir()
  const store = new (await import('../../src/main/people/my-goals-store')).MyGoalsStore(join(dir, 'card-goals.json'))
  await store.upsertDayResult('proj-demo', '2026-12-06', { status: 'pending', notes: [{ id: 'n1', at: new Date().toISOString(), author: 'x', text: '1. Fix the bug' }] }, 'test')
  const { getCardDailyPlan } = await import('../../src/main/system-mode')
  const plan = await getCardDailyPlan(dir, 'proj-demo', '2026-12-06')
  expect(plan?.summary).toContain('Fix the bug')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/system-mode.test.ts`
Expected: FAIL (`getCardDailyPlan` doesn't exist yet).

- [ ] **Step 3: Implement in `src/main/system-mode/index.ts`**

Add `export async function getCardDailyPlan(userData: string, cardId: string, today: string): Promise<{ date: string; summary: string; tasks: PlanTask[] } | null>`: construct a `MyGoalsStore` at `join(userData, 'card-goals.json')` (same path `DailyCardPlanner` uses — import `PlanTask` from `../../shared/day-plan`), `await store.get(cardId)`, read `doc.resultsByDate[today]`; if missing or has no `notes`, return `null`; otherwise join the `notes[].text` with `\n` as `summary`, and return `{ date: today, summary, tasks: [] }` (tasks stay `[]` here — Task 6's renderer hook re-derives the task list from the same stored plan text via `extractPlan`-shaped parsing it already needs for Goals mode, so this getter does not need to duplicate that parsing). In `startSystemMode`, add `handleInvoke(IpcChannels.SystemModeCardPlanGet, (cardId: string) => wrapIpc(() => getCardDailyPlan(deps.userData, String(cardId ?? ''), localDateIso(deps.now?.() ?? new Date()))))`. In the `runDailyCardPlansOnce` method (Task 4), after `await this.deps.runDailyCardPlans()` resolves with the planned `cardId[]`, if any, send `IpcChannels.SystemModeCardPlansReady` with `{ cardIds, date: today }` to every window — add `import { BrowserWindow } from 'electron'` and `for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(IpcChannels.SystemModeCardPlansReady, { cardIds, date: today })`.

- [ ] **Step 4: Add the two channel names to `src/shared/ipc-contract.ts`**

Add `SystemModeCardPlanGet: 'system-mode:card-plan:get'` and `SystemModeCardPlansReady: 'system-mode:card-plans:ready'` to the `IpcChannels` object, following the existing naming convention of the three `SystemMode*` entries already there.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/unit/system-mode.test.ts`
Expected: PASS.

- [ ] **Step 6: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS, no new regressions.

- [ ] **Step 7: Commit**

```bash
git add src/shared/ipc-contract.ts src/main/system-mode/index.ts tests/unit/system-mode.test.ts
git commit -m "feat(system-mode): getCardDailyPlan IPC getter + SystemModeCardPlansReady push event"
```

---

### Task 6: Renderer hook — auto-create the day's System chat and seed Goals mode

**Files:**
- Create: `src/renderer/src/components/agents/use-auto-system-day-chat.ts`
- Modify: wherever a card's chat view mounts per-card (find the component that already uses `useModeJobs`/`ScopeAgentChat` and mounts once per card — likely `ScopeAgentChat.tsx`, confirmed earlier in this conversation at `src/renderer/src/components/agents/ScopeAgentChat.tsx`)
- Test: `tests/ui/use-auto-system-day-chat.test.tsx` (new — renderer-dependent, follow Task 4 of the earlier voice plan's precedent: renderer tests importing `localStorage`/window-dependent code go under `tests/ui/**/*.test.tsx`, not `tests/unit/`)

**Interfaces:**
- Consumes: Task 5's `IpcChannels.SystemModeCardPlanGet`/`SystemModeCardPlansReady` (exposed to the renderer via `window.api.collections` the same way `xomniVoiceTurnCheck` etc. are — add the corresponding preload bridge methods alongside the existing ones in whichever file wires `window.api.collections` for System Mode, e.g. near `schedulesSystem`); `convKey`, `sysDayId`, `listConvs`, `getConv`, `saveConv` from `../../lib/chats/conversations`; `extractPlan` from `../../../../shared/day-plan`.
- Produces: `export function useAutoSystemDayChat(scope: string, cardId: string): void` — a hook with no return value; called once from the card's chat view (e.g. `ScopeAgentChat`) with the same `scope`/`id` values that `useModeJobs` already receives, so it writes into the exact same conversation store key.

- [ ] **Step 1: Write the failing test**

```tsx
// tests/ui/use-auto-system-day-chat.test.tsx
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAutoSystemDayChat } from '../../src/renderer/src/components/agents/use-auto-system-day-chat'
import { convKey, getConv, sysDayId } from '../../src/renderer/src/lib/chats/conversations'

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('useAutoSystemDayChat', () => {
  it('creates today\'s sys- chat from the ready plan when none exists yet', async () => {
    vi.stubGlobal('window', { ...window, api: { collections: { systemModeCardPlanGet: vi.fn(async () => ({ ok: true, value: { date: '2099-01-01', summary: 'Yesterday: shipped X.\n```json\n[{"title":"Do Y","minutes":30,"priority":1}]\n```', tasks: [] } })), onSystemModeCardPlansReady: vi.fn(() => () => undefined) } } })
    renderHook(() => useAutoSystemDayChat('scope-1|proj-demo', 'proj-demo'))
    await waitFor(() => { expect(getConv(convKey('scope-1|proj-demo', sysDayId(new Date('2099-01-01'))))).toBeTruthy() })
  })

  it('does nothing when today\'s chat already exists', async () => {
    const k = convKey('scope-1|proj-demo', sysDayId())
    const getPlan = vi.fn(async () => ({ ok: true, value: { date: '2099-01-01', summary: 'x', tasks: [] } }))
    vi.stubGlobal('window', { ...window, api: { collections: { systemModeCardPlanGet: getPlan, onSystemModeCardPlansReady: vi.fn(() => () => undefined) } } })
    const { saveConv } = await import('../../src/renderer/src/lib/chats/conversations')
    saveConv('scope-1|proj-demo', sysDayId(), [{ id: 1, mine: false, text: 'already here' }], Date.now(), 'system')
    renderHook(() => useAutoSystemDayChat('scope-1|proj-demo', 'proj-demo'))
    await new Promise((r) => setTimeout(r, 10))
    expect(getPlan).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/ui/use-auto-system-day-chat.test.tsx`
Expected: FAIL (the hook doesn't exist yet).

- [ ] **Step 3: Implement `src/renderer/src/components/agents/use-auto-system-day-chat.ts`**

A `useEffect` that runs once on mount (and again whenever a `SystemModeCardPlansReady` push event names this `cardId`, via `window.api?.collections?.onSystemModeCardPlansReady?.((ev) => { if (ev.cardIds.includes(cardId)) void check() })`): compute `const id = sysDayId()`, `const k = convKey(scope, id)`; if `getConv(k, id)` already exists, return early (do nothing). Otherwise call `window.api?.collections?.systemModeCardPlanGet?.(cardId)`; if it resolves `ok` with a non-null `value`, run `extractPlan(value.summary)` to get `{ text, tasks }`, build the System message the same shape `useModeJobs`'s `done()` builds (`{ id: 1, mine: false, text, ai: 'hermes', job: { mode: 'system', status: 'done' } }`), and `saveConv(k, id, [msg], Date.now(), 'system')`; if `tasks.length`, also seed that day's Goals conversation the same way: `const goalsId = newConvId()`; `saveConv(k, goalsId, [{ id: 1, mine: false, text, ai: 'hermes', job: { mode: 'goals', status: 'done', plan: tasks } }], Date.now(), 'goals')`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/ui/use-auto-system-day-chat.test.tsx`
Expected: PASS.

- [ ] **Step 5: Wire the hook into the card's chat view and add the preload bridge methods**

Call `useAutoSystemDayChat(convKey(scope, id), card?.cardId ?? id)` once near the top of `ScopeAgentChat` (or wherever `useModeJobs` is already called in that component — place it right next to that call so it shares the same `scope`/`id`/`card` values already in scope there). Add `systemModeCardPlanGet` (invoke wrapper around `IpcChannels.SystemModeCardPlanGet`) and `onSystemModeCardPlansReady` (an `ipcRenderer.on` subscription returning an unsubscribe function, matching the existing `onXomniVoiceStream` pattern) to the preload/`window.api.collections` surface, next to the existing `schedulesSystem`/`laptopMorningReport` entries.

- [ ] **Step 6: Run full test suite and file-size check**

Run: `npm run typecheck && npx vitest run`
Expected: PASS, no new regressions.

- [ ] **Step 7: Commit**

```bash
git add src/renderer/src/components/agents/use-auto-system-day-chat.ts tests/ui/use-auto-system-day-chat.test.tsx src/renderer/src/components/agents/ScopeAgentChat.tsx
git commit -m "feat(system-mode): auto-create each card's first chat of the day from its ready plan, seed Goals mode"
```
