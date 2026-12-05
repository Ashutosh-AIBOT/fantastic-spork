# Per-card daily Observer + scope-aware day plan — design (2026-12-05)

Status: derived from the owner's description of wanting every card (not just the owner's own profile-home card) to get an automatic daily System-mode chat, built from one shared laptop scan rather than each card re-scanning, with each card's plan reasoned from that card's own scope.

## Intent

At local midnight, or at the first boot/wake after midnight if the laptop was off, exactly one laptop-wide scan should run (reusing the existing Earthly-Identity scan). Every real card should then get its own day's first System-mode chat — "what happened yesterday for this card, what else could have been done, today's plan" — built from that one shared scan plus that card's own scope and history, not from a fresh scan of its own. The same day's plan should also show up under that card's Goals mode.

## Current state (why this doesn't happen today)

- `SystemModeService.runCycle()` (`src/main/system-mode/index.ts:134-146`) only ever calls `ensureToday`/`runQueue`/`runDelta` for `this.deps.ownerId`. Nothing loops over other cards.
- `ensureMidnightDailyPlan()` (`src/main/system-mode/midnight-planner.ts`) and `MyGoalsStore` (`src/main/people/my-goals-store.ts`) are already keyed by a plain string id with no owner-specific logic inside them — they work for any id today, they're just never called with anything but the owner's id.
- `eveningCards()` (`src/main/laptop/self-growing-boot.ts:57-73`) already enumerates every real card generically; it's just module-private and used only for the 19:00-22:30 evening-research pass, not a midnight/boot trigger.
- Chats (`src/renderer/src/lib/chats/conversations.ts`) are `localStorage`-only in the renderer, with a one-way read-only mirror to main. The main process cannot create a chat object directly — only the renderer can, which means the automation must hand the renderer a finished plan to turn into a chat, not try to write the chat itself.

## Decisions

1. **One Observer, one scan.** A new small module runs the existing `runEarthScan()` once per day (startup/wake, deduped by date — same idiom `ensureMidnightDailyPlan` already uses for its own one-per-day guard) and keeps the one summary string for the day.
2. **Card enumeration reuses `eveningCards()`.** Export it as-is (no behavior change) rather than writing a second card-listing function.
3. **Card-scoped goals storage is a second `MyGoalsStore` instance, not a new class.** `MyGoalsStore`'s three methods are already keyed by a plain string (confirmed: `get`/`savePlan`/`upsertDayResult` all take an arbitrary first-arg id) — a second instance pointed at a different JSON file, keyed by `cardId` instead of `personId`, needs zero changes to the class.
4. **`ensureMidnightDailyPlan` gets two optional, backward-compatible hooks**, so the owner's existing call site is unaffected: `scopeContext?: string` (extra context noted in the plan) and `generatePlan?: (ctx) => Promise<{ summary: string; tasks: string[] }>` (used instead of the hardcoded Earthly-Identity-flavored fallback tasks when provided). Per-card calls pass both; the owner's call site passes neither.
5. **Per-card scope comes from the existing `CARD_TYPES[...].description`** (`src/shared/card-types.ts`) — the same text `goalCardFacts()` already injects into Goals mode, so "this card understands its own scope" means literally the same scope text the card already shows elsewhere, not a new concept.
6. **The plan is requested in the same fenced-JSON-tasks shape `modePrompt('goals', ...)` already asks for**, so the existing `extractPlan()` parser (already used by `useModeJobs` for Goals mode) can pull the task list out unchanged — no new plan-parsing code.
7. **Renderer creates the chat, main only hands it a finished plan.** A new IPC getter returns "today's plan for this card, if ready," and a push event tells any open window planning just finished. A small renderer hook, run on each card's chat mount, checks for an existing `sys-YYYY-MM-DD` chat and creates it (plus seeds that day's Goals-mode task list) if one doesn't exist yet and a plan is available — this covers both "window was open when planning finished" (push) and "window wasn't open yet" (checked on next mount).
8. **The owner's own hierarchy cycle (`runCycle`, every 60s) is untouched.** The new per-card planning is a separate, once-per-day pass triggered alongside `startupTick`/`wakeTick`, not folded into the 60-second loop.

## Decision 9 — the per-card prompt thinks like a human planning tomorrow, and the card is framed as a growing business

Refined from a later message: the owner wants each card's daily plan built by asking the same questions a person would ask themselves at the end of a day, not a mechanical template. He also gave the mental model to frame the prompt around: **profile = a person; a project card = that person's work/workspace, run like a company**; the Identity/Earth-level cards are the "whole sector/world" that card operates in. Over time, a card should understand its own competitors and the real gaps/opportunities in its space, the way a growing company would — and it should do this **even on a day the owner gave it no task**, by checking what's new (via World-E-Scraper) against its own goals and deciding for itself whether something is worth acting on.

`DailyCardPlanner`'s prompt to the agent (Task 3 of the plan) must ask, explicitly, in this shape:
- What did this card actually do yesterday (from its own goals/day-result, already available via `ensureMidnightDailyPlan`'s existing yesterday-status computation)?
- Given that, what's the smallest next useful thing today — not a wishlist, the minimum that moves it forward?
- Is there anything in the shared scan / this card's own recent world-knowledge feed that's actually relevant to this card's goals and worth researching further, even unprompted?
- (Where relevant to the card's scope) is there a gap or opportunity here worth turning into an idea — the "could this be a business/income angle" question — without inventing one when there genuinely isn't.

This is a prompt-content decision, not a new architectural component — it slots into the exact `generatePlan` hook Decision 4 already defined; no new interfaces needed.

## Decision 10 — Hermes two-way research must have an explicit fallback on silent failure

Separately noted: when the owner (or a card) asks Hermes a research question and Hermes fails to produce a result, the system must not fail silently — there must be a visible fallback (the same NIM-fallback pattern already used elsewhere, e.g. `stream-turn.ts`'s Groq→NIM fallback, or at minimum a clear "could not get an answer" surfaced to the asker rather than nothing). This is **out of scope for the per-card-daily-observer plan itself** (it's a property of whatever calls Hermes for research, not of the daily planner) — tracked here so it isn't lost, to be picked up as its own small fix once the specific silent-failure call site is identified.

## Anti-goals

- Not rebuilding the owner's Earthly-Identity/workspace/profile-home pseudo-card pipeline for every card — that pipeline is owner-specific; other cards get the simpler Observer+plan flow only.
- Not scanning the laptop more than once per day, from any card.
- Not inventing a new chat-storage layer — chats stay exactly where they are today (`localStorage`, mirrored read-only to main).

## Stages (each shippable alone)

1. Export `eveningCards()`; add the two optional hooks to `ensureMidnightDailyPlan` (no behavior change for existing callers).
2. `DailyObserver`: one shared scan per day.
3. Card-scoped `MyGoalsStore` instance + `DailyCardPlanner.runForAllCards()` wiring scope + scan + agent call into `ensureMidnightDailyPlan` per card.
4. Trigger wiring into `SystemModeService.startupTick`/`wakeTick`, once-per-day guard.
5. IPC: getter + push event.
6. Renderer hook: auto-create the day's System chat and seed Goals-mode tasks on mount or on the push event.
