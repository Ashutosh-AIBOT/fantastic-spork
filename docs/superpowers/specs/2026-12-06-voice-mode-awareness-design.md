# Voice mode-awareness (Goals/System) — design (2026-12-06)

Status: this is the deferred item from the voice-latency work — "Normal/Goals/System mode still doesn't reach voice at all" — now scoped properly with the per-card plan infrastructure already in place.

## Intent

Talking to Xomni by voice while in Goals or System mode should behave like typing in that mode: the answer should be reasoned against that mode's facts (goal/card routing for Goals, schedule/task status for System), not the generic Normal-chat answer — and a Goals-mode voice answer should produce a real task list that shows up in Goals mode exactly like a typed one does, while voice only *speaks* the short natural-language part, never reading a JSON block aloud.

## Current state

- `XomniVoiceControls` has no `mode` prop at all (`XomniVoiceControls.tsx:17-35`) — the turn request never carries which mode the user is in.
- `stream-turn.ts`'s system prompt is always the Normal-chat persona prompt, regardless of mode.
- Typed Goals/System messages go through a completely different pipeline (`useModeJobs` → `agentBridgeAskEngine`, non-streaming, using `modePrompt()` which demands multi-section markdown + a fenced JSON task block) — directly reusing that prompt for voice would make it try to speak markdown headers and JSON aloud.
- `ScopeAgentChat`'s `onTurn` handler for voice (`ScopeAgentChat.tsx:83`) builds a plain `{ text: r.reply, ai: engine }` message with no `job` tag — so even if voice did answer well in Goals mode, the message wouldn't render or persist as a Goals-mode plan the way a typed answer does.

## Decisions

1. **Thread `mode` end to end, as data, not as a prompt change by itself.** `XomniVoiceTurnReq` gains an optional `mode?: 'normal' | 'goals' | 'system'`. `ScopeAgentChat` passes its own current `mode` into `XomniVoiceControls`, which passes it into the turn-stream call.
2. **Voice gets its own mode-aware instruction, not `modePrompt()` verbatim.** In `stream-turn.ts`, when `mode` is `'goals'` or `'system'`, build a short addition to the existing spoken-persona system prompt: inject the same *facts* the typed path uses (`goalCardFacts()` for goals — pure, already available from `shared/chat-prompts.ts`; for system, a short status string built directly from `getSystemModeService()?.getState(...)` since main process already has it, no IPC round-trip needed) and ask for 1-2 spoken sentences — but for Goals mode, still end the reply with the same fenced ` ```json ` task block `modePrompt('goals', ...)` asks for, so the existing `extractPlan()` parser keeps working unchanged.
3. **TTS never speaks the JSON block.** The streaming sentence-extraction in `stream-turn.ts` must stop handing text to TTS once a ` ``` ` fence is seen in the accumulating buffer — the full text (fence included) still streams to the renderer via `delta`/the final `reply`, just not through `queueSentenceTts` anymore from that point on.
4. **The renderer parses the plan, not main.** `ScopeAgentChat`'s voice `onTurn` handler runs the exact same `extractPlan(raw)` logic `useModeJobs`'s `done()` already uses when `mode === 'goals'`, and attaches the same `job: { mode, status: 'done', ...(tasks.length ? { plan: tasks } : {}) }` shape to the resulting message — so a voice-produced Goals answer renders and persists exactly like a typed one, through the existing `saveConv`/mode-tagged message machinery already in place (no new persistence code needed — `ScopeAgentChat`'s existing `useEffect` on `messages` already saves whatever gets set).
5. **System mode's "facts" are read directly from the already-running `SystemModeService` in-process** (`getSystemModeService()?.getState(cardId ?? ownerId)`), not through a new IPC round-trip, since `stream-turn.ts` already runs in the main process.

## Anti-goals

- Not making voice-Goals produce the full multi-section markdown typed-Goals produces — voice stays short/spoken; only the trailing JSON task block (never spoken) carries the structured plan.
- Not changing `useModeJobs`/the typed-chat pipeline at all.
- Not adding a new IPC round-trip for System facts — read them in-process.

## Stages (each shippable alone)

1. Thread `mode` through `XomniVoiceTurnReq`/`XomniVoiceControls`/the turn-stream call (wiring only, no prompt change yet).
2. Mode-aware system prompt + facts injection in `stream-turn.ts`, Goals and System.
3. Stop TTS from speaking a trailing fenced JSON block.
4. Renderer: `onTurn` attaches the right `job` tag (parsing the plan when in Goals mode), so voice answers render/persist like typed ones.
