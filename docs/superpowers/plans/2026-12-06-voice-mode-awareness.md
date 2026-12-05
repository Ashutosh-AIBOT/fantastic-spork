# Voice Mode Awareness Implementation Plan

**Goal:** Talking to Xomni by voice while in Goals or System mode gets a mode-aware answer, and a Goals-mode voice answer produces a real task list that renders/persists exactly like a typed one — while TTS never speaks a JSON block.

**Spec:** `docs/superpowers/specs/2026-12-06-voice-mode-awareness-design.md`

**Execution:** solo, inline (no subagent dispatch), per the session's standing "no background agents" rule. TDD per step, full suite + typecheck before each commit.

---

### Task 1: Thread `mode` through the voice turn request (wiring only)

**Files:** `src/shared/xomni-voice.ts`, `src/renderer/src/components/xomni-voice/XomniVoiceControls.tsx`, `src/renderer/src/components/agents/ScopeAgentChat.tsx`, `src/main/xomni-voice/stream-turn.ts`, `tests/unit/xomni-voice-stream.test.ts`

- Add `mode?: 'normal' | 'goals' | 'system'` to `XomniVoiceTurnReq`.
- `XomniVoiceControls` gets a new optional `mode?: ChatMode` prop, passed into the `xomniVoiceTurnStream`/`xomniVoiceTurn` calls in `sendBlob`.
- `ScopeAgentChat` passes its own `mode` into `<XomniVoiceControls mode={mode} .../>`.
- `runStreamingVoiceTurn` accepts `req.mode` — no behavior change yet this task, just plumbing it through to where the system prompt is built.
- Test: a turn with `mode: 'goals'` reaches a point where it's observable (e.g. assert it's passed into a to-be-added hook point) — minimal, since Task 2 is where behavior actually changes. Acceptable to fold this into Task 2's tests instead of writing a throwaway wiring-only test — judgment call made inline during implementation.

### Task 2: Mode-aware system prompt + facts injection in `stream-turn.ts`

**Files:** `src/main/xomni-voice/stream-turn.ts`, `tests/unit/xomni-voice-stream.test.ts`

- Import `goalCardFacts`, `extractPlan`-shape fenced-JSON instruction text from `shared/day-plan`/`shared/chat-prompts` as needed.
- Import `getSystemModeService` from `../system-mode`.
- When `req.mode === 'goals'`: append to the system prompt a short instruction naming the owner's card routing (`goalCardFacts()`) and asking for 1-2 spoken sentences plus a trailing fenced ` ```json ` task list in the exact shape `modePrompt('goals', ...)` already specifies.
- When `req.mode === 'system'`: build a short status string from `getSystemModeService()?.getState(cfg-owner-or-cardId)` (queue task titles + statuses, `earthScan.summary`) and append a short instruction asking for 1-2 spoken sentences about it.
- When `req.mode` is `'normal'`/absent: no change to today's prompt.
- Tests: one test per mode asserting the Groq request body's system message contains the mode-specific facts text; a `normal`/no-mode test asserting the prompt is byte-identical to today's.

### Task 3: Stop TTS from speaking a trailing fenced JSON block

**Files:** `src/main/xomni-voice/stream-turn.ts`, `tests/unit/xomni-voice-stream.test.ts`

- Track whether a ` ``` ` fence has started in the accumulated reply; once seen, stop calling `queueSentenceTts` for any further text (the full text, fence included, still flows into `delta`/the final `reply`).
- Test: a streamed reply like `"Here's your plan.\n\n\`\`\`json\n[...]\n\`\`\`"` produces exactly one spoken-audio chunk ("Here's your plan.") and the JSON text never reaches `synthesizeSpeech`.

### Task 4: Renderer attaches the right `job` tag so voice answers render/persist like typed ones

**Files:** `src/renderer/src/components/agents/ScopeAgentChat.tsx`, test file TBD (likely `tests/ui/scope-agent-chat-voice.test.tsx` or extend an existing one if a suitable one exists — check first)

- In the voice `onTurn` handler, when `mode === 'goals'`, run `extractPlan(r.reply)` and build the assistant message with `job: { mode: 'goals', status: 'done', ...(tasks.length ? { plan: tasks } : {}) }` and `text` set to the extracted spoken-only text (not the raw reply with the JSON still attached).
- When `mode === 'system'`, attach `job: { mode: 'system', status: 'done' }` with the plain reply text.
- When `mode` is `'normal'`/absent, keep today's plain-message behavior exactly.
- Test: construct the message the handler would build for a Goals-mode reply containing a fenced plan and assert its `job.plan` matches the extracted tasks and `text` excludes the fence.
