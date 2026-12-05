# Live Voice Natural Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Xomni Live Voice feel like a real human conversation — fast, gapless, interruptible — using only components already free/installed in the repo.

**Architecture:** Five independent, shippable fixes to the existing pipeline (renderer VAD → IPC → `stream-turn.ts` orchestration → `edge-ws-tts.ts`/`smart-turn.ts` → renderer playback). No new services, no new paid dependencies; `edge-tts-universal` (already in `package.json`, currently unused) replaces the Python `edge-tts` CLI subprocess.

**Tech Stack:** TypeScript, Electron (main + renderer), Vitest, `edge-tts-universal` (already installed), `@ricky0123/vad-web` (already installed), Web Audio API.

**Spec:** `docs/superpowers/specs/2026-12-05-live-voice-natural-flow-design.md`

## Global Constraints

- File Size Ratchet Rule: no source file over 300 lines, no test file over 400 lines (`npx vitest run tests/architecture/file-size.test.ts`).
- `npm run typecheck && npx vitest run` must pass before any task is considered done; never push untested code to `main`.
- Must not break the existing Kokoro offline fallback or the Hindi (`hi-IN-SwaraNeural`) / Hinglish voice path.
- Must not regress the existing Bluetooth-switch voice intent (`wantsBuds`/`wantsSpeaker` in `stream-turn.ts`).
- No new runtime dependency beyond what's already in `package.json` (`edge-tts-universal`, `sherpa-onnx-node`, `onnxruntime-node`, `@ricky0123/vad-web`).

## Review Focus

- Empty or whitespace-only sentence passed to the new streaming TTS call (e.g. trailing `rest` buffer at turn end) — must return `{ provider: 'none' }` without opening a websocket, same as today.
- `signal` already aborted *before* `synthesizeEdgeWs`/`dispatchTurn` is even called (fast double-tap of Live/Stop) — must short-circuit immediately, never start native STT/TTS work.
- Two utterances arriving back-to-back faster than one turn completes (user talks again immediately) — the first turn's `AbortController` must be aborted and its TTS/STT calls must stop producing further `audio`/`delta` events on the now-stale `turnId`.
- `smart-turn` model file missing (`existsSync(SMART_TURN_MODEL)` false, as on a machine that hasn't downloaded voice models) — the primary Silero path must still produce a normal end-of-turn decision (treat as `complete: true`), not hang or throw.
- Groq stream that starts emitting tokens then stalls forever mid-sentence (no close, no error, no more data) — the turn must still finish (via idle timeout → NIM) rather than leaving `busy`/`isAiActive()` stuck true forever.

---

### Task 1: Native streaming TTS via `edge-tts-universal`

**Files:**
- Modify: `src/main/xomni-voice/edge-ws-tts.ts`
- Test: `tests/unit/xomni-voice-edge-tts.test.ts` (new)

**Interfaces:**
- Consumes: `sherpaKokoroSynthesize(text: string, sid: number): Promise<{ provider: 'kokoro' | 'none'; audioBase64?: string; audioMime?: string }>` (existing, from `./sherpa-engine`, unchanged).
- Produces: `synthesizeEdgeWs(text: string, langHint: string, signal?: AbortSignal, voice?: string): Promise<{ provider: 'edge-tts' | 'kokoro' | 'none'; audioBase64?: string; audioMime?: string; audioMime: string }>` — same exported name and return shape as today, so `local-voice.ts`'s `synthesizeSpeech` and all its callers (`stream-turn.ts`) need no changes.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/unit/xomni-voice-edge-tts.test.ts
import { describe, expect, it, vi, afterEach } from 'vitest'

vi.mock('edge-tts-universal', () => ({
  Communicate: vi.fn().mockImplementation(() => ({
    stream: async function* () {
      yield { type: 'audio', data: Buffer.from([1, 2]) }
      yield { type: 'audio', data: Buffer.from([3, 4]) }
    }
  }))
}))
vi.mock('../../src/main/xomni-voice/sherpa-engine', () => ({
  sherpaKokoroSynthesize: vi.fn(async () => ({ provider: 'kokoro' as const, audioBase64: 'a2Q=', audioMime: 'audio/wav' }))
}))

import { synthesizeEdgeWs } from '../../src/main/xomni-voice/edge-ws-tts'
import { Communicate } from 'edge-tts-universal'
import { sherpaKokoroSynthesize } from '../../src/main/xomni-voice/sherpa-engine'

afterEach(() => vi.clearAllMocks())

describe('synthesizeEdgeWs', () => {
  it('concatenates streamed audio chunks from edge-tts-universal with no disk I/O', async () => {
    const res = await synthesizeEdgeWs('Hello there, friend.', 'en')
    expect(res.provider).toBe('edge-tts')
    expect(Buffer.from(res.audioBase64 ?? '', 'base64')).toEqual(Buffer.from([1, 2, 3, 4]))
    expect(res.audioMime).toBe('audio/mpeg')
  })

  it('returns none without calling Communicate for empty/whitespace text', async () => {
    const res = await synthesizeEdgeWs('   ', 'en')
    expect(res.provider).toBe('none')
    expect(Communicate).not.toHaveBeenCalled()
  })

  it('returns none immediately when already aborted, without calling Communicate', async () => {
    const ac = new AbortController()
    ac.abort()
    const res = await synthesizeEdgeWs('Hello there.', 'en', ac.signal)
    expect(res.provider).toBe('none')
    expect(Communicate).not.toHaveBeenCalled()
  })

  it('falls back to Kokoro when the stream throws', async () => {
    vi.mocked(Communicate).mockImplementationOnce(() => ({
      stream: async function* () { throw new Error('ws failed') }
    }) as never)
    const res = await synthesizeEdgeWs('Hello there, friend.', 'en')
    expect(res.provider).toBe('kokoro')
    expect(sherpaKokoroSynthesize).toHaveBeenCalledWith('Hello there, friend.', 3)
  })

  it('stops consuming the stream and skips Kokoro once aborted mid-stream', async () => {
    const ac = new AbortController()
    vi.mocked(Communicate).mockImplementationOnce(() => ({
      stream: async function* () {
        yield { type: 'audio', data: Buffer.from([1]) }
        ac.abort()
        yield { type: 'audio', data: Buffer.from([2]) }
      }
    }) as never)
    const res = await synthesizeEdgeWs('Hello there, friend.', 'en', ac.signal)
    expect(res.provider).toBe('none')
    expect(sherpaKokoroSynthesize).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/unit/xomni-voice-edge-tts.test.ts`
Expected: FAIL (`synthesizeEdgeWs` still shells out to the `edge-tts` CLI, `Communicate` from `edge-tts-universal` is never called).

- [ ] **Step 3: Implement in `src/main/xomni-voice/edge-ws-tts.ts`**

Replace the `execFile`/tmp-file body with: build a `new Communicate(clean, { voice: chosenVoice })`, `for await` its `.stream()`, push each `chunk.type === 'audio'` chunk's `data` into an array, checking `signal?.aborted` at the top of each loop iteration and `break`-ing out (returning `{ provider: 'none' }`, skipping Kokoro) if so. After the loop, if the collected buffers are non-empty, `Buffer.concat` them and return `{ provider: 'edge-tts', audioBase64: ...toString('base64'), audioMime: 'audio/mpeg' }`. On any thrown error from the stream (and only when not aborted), fall through to the existing `sherpaKokoroSynthesize(clean, kokoroSid)` call, same as the current catch block. Keep the existing `clean`/`chosenVoice`/`kokoroSid` computation, the existing empty-text guard, and the existing `KOKORO_GIRL_SIDS` map untouched. Remove the now-unused `execFile`, `fs`, `os`/`path` tmp-file imports and the `EDGE_BIN` constant.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/unit/xomni-voice-edge-tts.test.ts`
Expected: PASS (5/5).

- [ ] **Step 5: Run the full existing voice test suite to check for regressions**

Run: `npx vitest run tests/unit/xomni-voice-stream.test.ts tests/unit/xomni-voice-smart-turn.test.ts`
Expected: PASS (these mock `local-voice.ts` directly so should be unaffected, but confirm).

- [ ] **Step 6: Commit**

```bash
git add src/main/xomni-voice/edge-ws-tts.ts tests/unit/xomni-voice-edge-tts.test.ts
git commit -m "perf(xomni-voice): stream TTS via edge-tts-universal, drop Python CLI + tmp files"
```

---

### Task 2: Turn cancellation that actually stops native work + real barge-in

**Files:**
- Modify: `src/main/xomni-voice/stream-turn.ts`
- Modify: `src/renderer/src/components/xomni-voice/useLiveVoiceVad.ts`
- Modify: `src/renderer/src/components/xomni-voice/XomniVoiceControls.tsx`
- Test: `tests/unit/xomni-voice-stream.test.ts` (extend existing file)

**Interfaces:**
- Consumes: Task 1's `synthesizeEdgeWs` (unchanged signature); existing `runStreamingVoiceTurn(store, req, emit, nimProvider, signal, userData)` signature (unchanged).
- Produces: `useLiveVoiceVad` keeps its existing public shape `{ live, speaking, toggleLive, stopLive }` and existing `opts: { isAiActive, onBargeIn, onUtterance, onError }` — behavior changes only (no signature change) so `XomniVoiceControls.tsx`'s call site needs no interface changes beyond what Step 3 below specifies.

- [ ] **Step 1: Write the failing test for native-call abort checks in `stream-turn.ts`**

```ts
// append to tests/unit/xomni-voice-stream.test.ts
it('stops queuing further TTS once aborted mid-stream, even with more ready sentences', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'xv-abort-'))
  temps.push(dir)
  const store = new XomniVoiceStore(dir)
  const events: XomniVoiceStreamEvent[] = []
  const ac = new AbortController()
  const synth = vi.mocked(localVoice.synthesizeSpeech)
  synth.mockClear()

  const resultPromise = runStreamingVoiceTurn(
    store,
    { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-abort' },
    (ev) => { events.push(ev); if (ev.type === 'stt') ac.abort() },
    async () => ({ chat: async () => ({ content: 'One. Two. Three. Four.' }) }),
    ac.signal
  )
  const res = await resultPromise
  expect(res.reply).toBe('')
  expect(events.some((e) => e.type === 'audio')).toBe(false)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/xomni-voice-stream.test.ts`
Expected: FAIL — today the NIM path (`stream-turn.ts:173-182`) ignores `signal?.aborted` when deciding to run `nim.chat` and call `queueSentenceTts`, so `events` still contains `audio` entries and `res.reply` is non-empty.

- [ ] **Step 3: Implement the abort checks in `src/main/xomni-voice/stream-turn.ts`**

In `runStreamingVoiceTurn`, guard the NIM fallback block (currently `if (!fullReply.trim() && !signal?.aborted) { ... }`) so that after `await nim.chat(...)` resolves, re-check `signal?.aborted` before calling `extractReadySentences`/`queueSentenceTts` or assigning to `fullReply` — if aborted, leave `fullReply` as `''` and skip queuing. `queueSentenceTts` already checks `signal?.aborted` at its top; keep that. No change needed to the Groq loop's own `if (signal?.aborted) break` (already correct) beyond this NIM-path fix.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/xomni-voice-stream.test.ts`
Expected: PASS.

- [ ] **Step 5: Fix the stuck barge-in-discard behavior in `useLiveVoiceVad.ts`**

In the `MicVAD.new({...})` options (primary Silero path), change `onSpeechStart` so that when `optsRef.current.isAiActive()` is true, instead of doing nothing, it calls `optsRef.current.onBargeIn()` once (guard with a local `let bargedInThisUtterance = false` reset in `onSpeechEnd`/`onVADMisfire`, so a single utterance only barges in once) and then continues to `setSpeaking(true)` as normal — do not `return` early in that branch anymore. Leave the `Date.now() - lastAiTime < ECHO_COOLDOWN_MS` echo-gate check exactly as-is (it still guards against the AI's own voice re-triggering VAD right after it stops). In the fallback VAD's `processor.onaudioprocess`, change the `if (optsRef.current.isAiActive()) { ... return }` branch at the top: keep resetting `captured`/`speechStart` as today, but call `optsRef.current.onBargeIn()` once per activation edge (i.e., only the first `onaudioprocess` tick after `isAiActive()` became true — track with a local `let wasAiActive = false`, call `onBargeIn()` when it flips `false → true`).

- [ ] **Step 6: Wire barge-in to actually cancel in `XomniVoiceControls.tsx`**

`onBargeIn: abortTurn` is already wired at line 141 — no change needed there. Confirm `abortTurn` (already calls `stopAudio()` + `xomniVoiceAbort`) is sufficient; it is, since Step 5's `onBargeIn()` call plus the existing `abortTurn` callback now actually fires instead of being dead code.

- [ ] **Step 7: Fix orphaned-turn abort when a new utterance starts before the previous one finishes**

In `XomniVoiceControls.tsx`'s `sendBlob`, before setting `activeTurnRef.current = turnId` at the top, check if `activeTurnRef.current` is already set to a different, non-null turn id; if so, call `window.api?.collections?.xomniVoiceAbort?.(activeTurnRef.current).catch(() => undefined)` for that stale id before overwriting the ref (do not call `stopAudio()` here — that's only for explicit user-facing stop/barge-in, and the new turn's own audio will queue normally once it starts).

- [ ] **Step 8: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS, no regressions.

- [ ] **Step 9: Commit**

```bash
git add src/main/xomni-voice/stream-turn.ts src/renderer/src/components/xomni-voice/useLiveVoiceVad.ts src/renderer/src/components/xomni-voice/XomniVoiceControls.tsx tests/unit/xomni-voice-stream.test.ts
git commit -m "fix(xomni-voice): real barge-in, abort stale turns, stop NIM fallback after abort"
```

---

### Task 3: Smart-turn stops blocking IPC and runs on the primary VAD path

**Files:**
- Modify: `src/main/xomni-voice/smart-turn.ts`
- Modify: `src/renderer/src/components/xomni-voice/useLiveVoiceVad.ts`
- Test: `tests/unit/xomni-voice-smart-turn.test.ts` (extend existing file)

**Interfaces:**
- Consumes: existing `decodeWav16k(buf: Buffer): Float32Array | null` from `./sherpa-engine` (unchanged).
- Produces: `predictTurnComplete(audioBuf: Buffer): Promise<{ complete: boolean; probability: number; latencyMs: number }>` — same signature, now yields the event loop periodically while computing and is also called from the Silero `onSpeechEnd` path in `useLiveVoiceVad.ts` via the existing `window.api.collections.xomniVoiceTurnCheck` IPC bridge (already defined, currently only called from the fallback VAD).

- [ ] **Step 1: Write the failing test for non-blocking behavior**

```ts
// append to tests/unit/xomni-voice-smart-turn.test.ts
it('yields the event loop while extracting mel features so other timers can run during inference', async () => {
  const order: string[] = []
  const timer = setTimeout(() => order.push('timer'), 0)
  const resultPromise = predictTurnComplete(makeSilentWav16k(2)).then(() => order.push('predict'))
  await resultPromise
  clearTimeout(timer)
  // With a fully synchronous implementation, 'predict' always finishes before a 0ms timer gets a turn.
  // After adding setImmediate yields inside the mel loop, the timer gets scheduled in between.
  expect(order).toContain('timer')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/xomni-voice-smart-turn.test.ts`
Expected: FAIL — `extractWhisperMel80x800`'s `for (let f = 0; f < nFrames; f++)` loop runs fully synchronously today, so `'predict'` is always pushed before the `setTimeout(0)` callback runs.

- [ ] **Step 3: Implement yielding in `src/main/xomni-voice/smart-turn.ts`**

Make `extractWhisperMel80x800` async (`extractWhisperMel80x800(pcm: Float32Array): Promise<Float32Array>`) and, inside the outer `for (let f = 0; ...)` loop, after every 50 frames (`if (f % 50 === 49) await new Promise((r) => setImmediate(r))`), await a yield before continuing to the next frame. Update `predictTurnComplete` to `await extractWhisperMel80x800(pcm)` instead of calling it synchronously. No other logic changes (same `N_FFT`/`HOP`/`N_MELS`/`MAX_FRAMES` constants, same mel/DFT math).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/xomni-voice-smart-turn.test.ts`
Expected: PASS.

- [ ] **Step 5: Wire smart-turn into the primary Silero VAD path and fix the stuck `checkingTurn` state**

In `useLiveVoiceVad.ts`'s `MicVAD.new({...})` options, change `onSpeechEnd: (audio) => { ... }` so that, after `setSpeaking(false)` and the existing `isAiActive()`/echo-cooldown early-return, instead of immediately calling `optsRef.current.onUtterance(...)`, it: encodes the WAV (existing `utils.encodeWAV(audio)`), calls `window.api?.collections?.xomniVoiceTurnCheck` the same way the fallback path already does (base64-encode, call, `.catch`), and only calls `optsRef.current.onUtterance(wavBlob)` once the check resolves (or on error, falling back to calling it immediately — mirroring the fallback VAD's existing `.catch` behavior at `useLiveVoiceVad.ts:130-132`). This reuses the existing `checkFn`/`blobToBase64` helpers already defined above in the same file — do not duplicate them, hoist `blobToBase64` usage as-is since it's already module-level. Separately, in the fallback VAD's `processor.onaudioprocess`, fix the stuck-state bug: in the branch where `checkFn` resolves with `r?.ok && !r.value.complete && Date.now() - lastVoice < MAX_WAIT_MS` (the "incomplete, still within wait window" case), the current code just `return`s without resetting `checkingTurn`; change it to reset `checkingTurn = false` before returning, so a later silence check can re-fire.

- [ ] **Step 6: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS, no regressions.

- [ ] **Step 7: Commit**

```bash
git add src/main/xomni-voice/smart-turn.ts src/renderer/src/components/xomni-voice/useLiveVoiceVad.ts tests/unit/xomni-voice-smart-turn.test.ts
git commit -m "fix(xomni-voice): non-blocking smart-turn, wire into primary VAD path, fix stuck checkingTurn"
```

---

### Task 4: Gapless sentence-to-sentence playback

**Files:**
- Modify: `src/renderer/src/components/xomni-voice/audio-player.ts`
- Modify: `src/renderer/src/components/xomni-voice/XomniVoiceControls.tsx`
- Test: `tests/unit/xomni-voice-audio-player.test.ts` (new — uses a minimal fake `AudioContext`/`AudioBufferSourceNode`, since `jsdom` has no real Web Audio decode; this test exercises only the pure scheduling-time-tracking logic, extracted into a small testable function)

**Interfaces:**
- Consumes: nothing new.
- Produces: `scheduleGapless(ctx: AudioContext, lastEndTime: number): number` — a small new exported pure-ish helper in `audio-player.ts` that, given the current `AudioContext` and the previously scheduled end time, returns the `when` time to pass to `AudioBufferSourceNode.start(when)` (either `ctx.currentTime` if nothing is scheduled/overdue, or `lastEndTime` if a prior chunk is still scheduled ahead) — exported so the test can check its arithmetic without touching real audio decoding. `decodeVoiceAudioChunk(audioBase64: string, audioMime: string): Promise<AudioBuffer | null>` — new exported function extracted from the existing decode step of `playVoiceAudioChunk`, so chunk N+1 can be decoded while chunk N is still playing. `playVoiceAudioChunk` keeps its existing signature and behavior as the public entry point used by `XomniVoiceControls.tsx`.

- [ ] **Step 1: Write the failing test for the scheduling helper**

```ts
// tests/unit/xomni-voice-audio-player.test.ts
import { describe, expect, it } from 'vitest'
import { scheduleGapless } from '../../src/renderer/src/components/xomni-voice/audio-player'

describe('scheduleGapless', () => {
  it('schedules immediately when nothing is queued ahead of now', () => {
    expect(scheduleGapless({ currentTime: 10 } as AudioContext, 0)).toBe(10)
  })

  it('schedules right after the previous chunk ends when that end time is in the future', () => {
    expect(scheduleGapless({ currentTime: 10 } as AudioContext, 12.5)).toBe(12.5)
  })

  it('falls back to currentTime when the previous end time has already passed', () => {
    expect(scheduleGapless({ currentTime: 10 } as AudioContext, 3)).toBe(10)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/xomni-voice-audio-player.test.ts`
Expected: FAIL (`scheduleGapless` and `decodeVoiceAudioChunk` don't exist yet).

- [ ] **Step 3: Implement `scheduleGapless` and `decodeVoiceAudioChunk` in `src/main/xomni-voice/audio-player.ts`** *(path note: this file is under `src/renderer/...`, keep it there)*

Add `export function scheduleGapless(ctx: AudioContext, lastEndTime: number): number { return lastEndTime > ctx.currentTime ? lastEndTime : ctx.currentTime }`. Extract the existing base64-decode-to-`AudioBuffer` logic (the `atob`/`Uint8Array`/`ctx.decodeAudioData` block currently inline in `playVoiceAudioChunk`) into `export async function decodeVoiceAudioChunk(audioBase64: string, audioMime: string): Promise<AudioBuffer | null>` returning `null` on decode failure instead of throwing (so the caller can fall back to `HTMLAudio` the same way the current `catch` block does). Keep a module-level `let lastScheduledEndTime = 0`, reset it to `0` inside `stopVoiceAudio()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/xomni-voice-audio-player.test.ts`
Expected: PASS.

- [ ] **Step 5: Rewrite `playVoiceAudioChunk` to schedule gaplessly instead of stop-then-start**

Change `playVoiceAudioChunk` so it no longer calls `stopVoiceAudio()` at its own entry (that call stays only in the explicit `abortTurn`/stop-button path in `XomniVoiceControls.tsx`). Use `decodeVoiceAudioChunk`; on `null`, fall back to the existing `HTMLAudio` path unchanged. On success, create the `AudioBufferSourceNode`, compute `const when = scheduleGapless(ctx, lastScheduledEndTime)`, call `src.start(when)`, set `lastScheduledEndTime = when + decoded.duration`, and resolve the returned promise via `src.onended` as today (so `XomniVoiceControls.tsx`'s existing `playNext` chaining logic needs no change — it still awaits one chunk "finishing" before shifting the next off the queue, but now that finish lines up back-to-back instead of leaving a gap). Keep `applyPreferredSink`/`ctx.resume()` calls but only run them once per `live` session rather than on every chunk: cache the resolved sink id in a module-level variable invalidated only by the existing `cosmic:audio-output-changed` listener, instead of calling `resolveBrowserSinkId()` (which calls `enumerateDevices()`) on every chunk.

- [ ] **Step 6: Run full test suite**

Run: `npm run typecheck && npx vitest run`
Expected: PASS, no regressions.

- [ ] **Step 7: Commit**

```bash
git add src/renderer/src/components/xomni-voice/audio-player.ts tests/unit/xomni-voice-audio-player.test.ts
git commit -m "perf(xomni-voice): gapless sentence playback, cache audio sink instead of per-chunk enumerateDevices"
```

---

### Task 5: Groq SSE idle-timeout watchdog

**Files:**
- Modify: `src/main/xomni-voice/stream-turn.ts`
- Test: `tests/unit/xomni-voice-stream.test.ts` (extend existing file)

**Interfaces:**
- Consumes: nothing new.
- Produces: `groqStreamTokens` keeps its existing signature `(apiKey, model, messages, signal?) => AsyncGenerator<string>`; behavior change only — it now also throws/ends if no token arrives within an idle window, instead of hanging forever on a stalled Groq connection. A new exported constant `GROQ_IDLE_TIMEOUT_MS = 5000` so the test can reference the exact value instead of a magic number.

- [ ] **Step 1: Write the failing test**

```ts
// append to tests/unit/xomni-voice-stream.test.ts
it('falls through to NVIDIA NIM when the Groq stream stalls past the idle timeout', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'xv-stall-'))
  temps.push(dir)
  const store = new XomniVoiceStore(dir)
  store.save({ groqApiKey: 'test-key' })
  const events: XomniVoiceStreamEvent[] = []

  const stalledBody = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Hi"}}]}\n\n'))
      // never close, never send [DONE] — simulates a stalled connection
    }
  })
  vi.stubGlobal('fetch', vi.fn(async () => new Response(stalledBody, { status: 200 })))

  const res = await runStreamingVoiceTurn(
    store,
    { audioBase64: Buffer.from('fake-webm').toString('base64'), mimeType: 'audio/webm', turnId: 't-stall' },
    (ev) => events.push(ev),
    async () => ({ chat: async () => ({ content: 'Recovered via NIM fallback.' }) })
  )

  expect(res.llmProvider).toBe('nvidia-nim')
  vi.unstubAllGlobals()
}, 10_000)
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/xomni-voice-stream.test.ts`
Expected: FAIL/timeout — today `groqStreamTokens`'s `while (true) { await reader.read() }` waits forever on a stream that never closes or errors, so the test hangs past the default vitest timeout.

- [ ] **Step 3: Implement the idle-timeout watchdog in `src/main/xomni-voice/stream-turn.ts`**

Add `export const GROQ_IDLE_TIMEOUT_MS = 5000` near the top. Inside `groqStreamTokens`'s `while (true)` loop, replace the bare `await reader.read()` with a race against a timer: `const { done, value } = await Promise.race([reader.read(), new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Groq stream idle timeout')), GROQ_IDLE_TIMEOUT_MS))])`, clearing/resetting that timer on every successful read so the deadline is "since the last token," not a total-call deadline. On the timeout rejection, call `reader.cancel().catch(() => undefined)` and rethrow so the existing `catch { if (!streamedGroq) fullReply = '' }` in `runStreamingVoiceTurn` already routes it into the existing NIM fallback path — no change needed there since that logic already exists; this task only makes the stall actually surface as an error instead of hanging.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/xomni-voice-stream.test.ts`
Expected: PASS.

- [ ] **Step 5: Run full test suite and file-size check**

Run: `npm run typecheck && npx vitest run`
Expected: PASS. If `stream-turn.ts` now exceeds 300 lines, split the timeout-racing helper into a small `withIdleTimeout<T>(promise: Promise<T>, ms: number, onTimeout: () => void): Promise<T>` utility in the same file (it's a ~190-line file with room; only extract to a new file if the 300-line check actually fails).

- [ ] **Step 6: Commit**

```bash
git add src/main/xomni-voice/stream-turn.ts tests/unit/xomni-voice-stream.test.ts
git commit -m "fix(xomni-voice): idle-timeout watchdog on Groq SSE stream so stalls fall through to NIM"
```
