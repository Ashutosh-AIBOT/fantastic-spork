let sharedCtx: AudioContext | null = null
let activeSource: AudioBufferSourceNode | null = null
let activeHtmlAudio: HTMLAudioElement | null = null
let lastScheduledEndTime = 0
let cachedSinkId: string | null | undefined

/** The `when` to pass to `AudioBufferSourceNode.start(when)` so back-to-back chunks play with no gap. */
export function scheduleGapless(ctx: AudioContext, lastEndTime: number): number {
  return lastEndTime > ctx.currentTime ? lastEndTime : ctx.currentTime
}

type SinkCapable = { setSinkId?: (id: string) => Promise<void>; sinkId?: string }

async function getPreferredHint(): Promise<{ id: string; kind: string; label: string } | null> {
  try {
    const raw = localStorage.getItem('cosmic:voice-output-hint')
    if (raw) return JSON.parse(raw) as { id: string; kind: string; label: string }
  } catch { /* ignore */ }
  try {
    const r = await window.api?.collections?.xomniVoiceAudioOutputs?.()
    const def = r?.ok ? r.value.find((d) => d.isDefault) : undefined
    if (def) return { id: def.id, kind: def.kind, label: def.label }
  } catch { /* ignore */ }
  return null
}

async function resolveBrowserSinkId(): Promise<string | null> {
  if (!navigator.mediaDevices?.enumerateDevices) return null
  const hint = await getPreferredHint()
  if (!hint) return null
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput')
  if (!devices.length) return null
  const cleanLabel = hint.label.replace(/^[🎧🔊]\s*/, '').trim().toLowerCase()
  const byLabel = cleanLabel ? devices.find((d) => d.label.toLowerCase().includes(cleanLabel) || cleanLabel.includes(d.label.toLowerCase())) : undefined
  const byKind =
    hint.kind === 'buds'
      ? devices.find((d) => /bluez|buds|headset|headphone|earbud|airpod|bluetooth|noise/i.test(d.label))
      : hint.kind === 'speaker'
        ? devices.find((d) => /analog|speaker|built-in|internal/i.test(d.label))
        : undefined
  return (byLabel ?? byKind)?.deviceId ?? null
}

async function applyPreferredSink(target: SinkCapable | null): Promise<void> {
  if (!target || typeof target.setSinkId !== 'function') return
  try {
    if (cachedSinkId === undefined) cachedSinkId = await resolveBrowserSinkId()
    if (cachedSinkId && target.sinkId !== cachedSinkId) await target.setSinkId(cachedSinkId)
  } catch { /* ignore sinkId errors */ }
}

if (typeof window !== 'undefined') {
  window.addEventListener('cosmic:audio-output-changed', () => {
    cachedSinkId = undefined
    if (sharedCtx) void applyPreferredSink(sharedCtx as unknown as SinkCapable)
  })
}

/**
 * Records which output device the person (or a voice command) picked, for `resolveBrowserSinkId()` to match
 * against `enumerateDevices()`. Both the sidebar's manual picker and a voice-triggered OS-level switch
 * (`setAudioOutput()` in the main process) must call this — otherwise Chromium's AudioContext sink stays on
 * whatever it was already pinned to, even after the OS default sink changes underneath it.
 */
export function saveVoiceOutputHint(dev?: { id: string; kind: string; label: string }): void {
  if (!dev) return
  try {
    localStorage.setItem('cosmic:voice-output-hint', JSON.stringify({ id: dev.id, kind: dev.kind, label: dev.label }))
    window.dispatchEvent(new CustomEvent('cosmic:audio-output-changed', { detail: dev }))
  } catch { /* ignore */ }
}

function getCtx(): AudioContext {
  if (!sharedCtx || sharedCtx.state === 'closed') {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    sharedCtx = new AC()
  }
  return sharedCtx
}

/** Call synchronously inside a user click handler to unlock audio output (Bluetooth earbuds / Chromium autoplay). */
export function unlockVoiceAudio(): void {
  try {
    const ctx = getCtx()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    void applyPreferredSink(ctx as unknown as SinkCapable)
  } catch { /* ignore */ }
}

/** Stops any currently playing TTS audio immediately. */
export function stopVoiceAudio(): void {
  try { activeSource?.stop(); activeSource?.disconnect() } catch { /* ignore */ }
  activeSource = null
  try { activeHtmlAudio?.pause() } catch { /* ignore */ }
  activeHtmlAudio = null
  lastScheduledEndTime = 0
}

/** Decodes a base64 audio chunk into a Web Audio `AudioBuffer`, or `null` if decoding isn't available/fails. */
export async function decodeVoiceAudioChunk(audioBase64: string, _audioMime: string): Promise<AudioBuffer | null> {
  try {
    const ctx = getCtx()
    const bin = atob(audioBase64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return await ctx.decodeAudioData(bytes.buffer.slice(0))
  } catch {
    return null
  }
}

/** Plays a base64 MP3/WAV chunk via Web Audio API (with HTMLAudio fallback), scheduled gaplessly after any prior chunk. */
export async function playVoiceAudioChunk(audioBase64: string, audioMime: string): Promise<void> {
  const ctx = getCtx()
  await applyPreferredSink(ctx as unknown as SinkCapable)
  if (ctx.state === 'suspended') await ctx.resume()
  const decoded = await decodeVoiceAudioChunk(audioBase64, audioMime)
  if (decoded) {
    await new Promise<void>((resolve) => {
      const src = ctx.createBufferSource()
      src.buffer = decoded
      src.connect(ctx.destination)
      activeSource = src
      const when = scheduleGapless(ctx, lastScheduledEndTime)
      lastScheduledEndTime = when + decoded.duration
      src.onended = () => { if (activeSource === src) activeSource = null; resolve() }
      src.start(when)
    })
    return
  }
  await new Promise<void>((resolve) => {
    const audio = new Audio(`data:${audioMime};base64,${audioBase64}`)
    activeHtmlAudio = audio
    const done = (): void => { if (activeHtmlAudio === audio) activeHtmlAudio = null; resolve() }
    audio.onended = done
    audio.onerror = done
    void applyPreferredSink(audio as unknown as SinkCapable).finally(() => { void audio.play().catch(done) })
  })
}
