# Xomni Live Voice — natural conversation flow design (2026-12-05)

Status: derived from an architect review of the existing Xomni Voice pipeline (local Whisper STT → Groq LLM → Edge-TTS/Kokoro TTS, smart-turn detection). Owner asked for a flow that feels like talking to a real human — no long dead gaps, can be interrupted naturally, sorts itself out — preferring free/open-source components already in the repo over new paid services, upgrading a component only when it demonstrably improves the feel.

## Intent

Make the live-voice round trip (user stops talking → AI starts talking, and the reverse) feel natural: short and consistent silence before the AI responds, no stutter between spoken sentences, and the user can cut in while the AI is still talking instead of having to press Stop. None of this should add cost or heavy new dependencies — the fixes mostly use code and packages already in `package.json` but not wired up correctly, plus small amounts of new code (worker thread, scheduling math).

## Goals / non-goals / anti-goals

- Goals: real barge-in (interrupting the AI by speaking); eliminate the per-sentence TTS process-spawn latency; stop the voice pipeline from getting permanently stuck; gapless playback between spoken sentences; keep everything free/local/already-installed.
- Non-goals (now): switching STT or LLM providers; redesigning the UI; new paid APIs; perfecting the smart-turn ML model's accuracy (we just make it not block the main thread and actually run).
- Anti-goals: adding a heavy new runtime dependency (another Python process, a GPU-only model) for a marginal gain; breaking the existing Kokoro/Piper offline fallback path; silently regressing non-English voices (Hindi `hi-IN-SwaraNeural` must keep working).

## Decisions

1. **TTS transport**: replace the `edge-tts` Python CLI + tmp-file round trip (`edge-ws-tts.ts`) with the already-installed `edge-tts-universal` npm package's native Node `Communicate(...).stream()` API. This removes Python startup cost and disk I/O for free — it's already a dependency, just unused. Kokoro stays as the offline fallback, called the same way as today on stream failure/empty result.
2. **Turn cancellation**: a new in-flight utterance (or explicit barge-in) must abort the previous turn's `AbortController` before starting, and that abort must actually stop native Whisper/Kokoro calls (checked right before each native call, not just at the fetch/exec level).
3. **Barge-in**: wire `onBargeIn` (already declared, never called) to fire when `MicVAD`/fallback detects speech-start while `isAiActive()` is true, instead of discarding mic input during AI speech.
4. **Smart-turn**: keep the existing DFT-based model but (a) make the per-frame DFT loop yield the event loop every few frames (`setImmediate`) instead of running ~64M trig calls in one synchronous stretch, so it stops blocking the main process's other IPC traffic for hundreds of ms, and (b) actually call it from the primary Silero VAD path, not only the RMS fallback path. Fix the `checkingTurn` flag so an "incomplete" verdict doesn't permanently wedge the VAD. (A `worker_thread` would isolate this fully but needs new electron-vite build entries; yielding gets most of the latency win for near-zero build risk — revisit a worker only if profiling still shows a problem.)
5. **Gapless playback**: pre-decode the next queued audio chunk while the current one is still playing, and schedule playback at the previous chunk's end time (Web Audio `AudioBufferSourceNode.start(when)`) instead of calling `stopVoiceAudio()`/re-enumerating devices on every chunk boundary.
6. **Stream robustness**: add an idle-timeout watchdog on the Groq SSE read loop (if no token arrives for N seconds, abort and fall through to NIM) so voice mode cannot die silently and stay dead until the user restarts it.

## Approaches considered

A. Rewrite TTS as a raw Edge-TTS websocket client from scratch. Rejected: `edge-tts-universal` already does this, already installed, MIT-licensed, maintained — writing our own duplicates it for no benefit.
B. Replace smart-turn's naive DFT with a real FFT library. Considered for later; rejected *for now* because the main-thread-blocking and not-wired-in-primary-path bugs are the actual cause of the bad feel — moving the existing DFT to a worker thread captures most of the win with far less change risk. Swap to a real FFT later if profiling still shows it's slow inside the worker.
C. Full barge-in with echo cancellation (AEC). Rejected for this pass: no audio echo-cancellation library is in the repo and adding one is a heavier dependency; instead keep the existing `ECHO_COOLDOWN_MS` energy-gate approach and tune it, revisit AEC only if false-triggering turns out to be a real problem after real-world testing.

## Stages (each shippable alone)

1. Native streaming TTS via `edge-tts-universal` (removes the single biggest latency source).
2. Turn cancellation that actually stops native STT/TTS work + real barge-in wiring.
3. Smart-turn off the main thread, wired into the primary VAD path, with the stuck-state bug fixed.
4. Gapless sentence-to-sentence playback scheduling.
5. Groq SSE idle-timeout watchdog with fallthrough to NIM.
