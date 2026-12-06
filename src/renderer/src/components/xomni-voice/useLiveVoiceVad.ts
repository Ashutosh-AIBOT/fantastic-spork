import { useCallback, useEffect, useRef, useState } from 'react'

const SPEECH_THRESHOLD = 0.018
const SILENCE_MS = 650
const MAX_WAIT_MS = 1200
const MIN_SPEECH_MS = 260
const PRE_ROLL_FRAMES = 6
const ECHO_COOLDOWN_MS = 250

function encodeWav16k(chunks: Float32Array[], srcRate: number): Blob {
  let total = 0
  for (const c of chunks) total += c.length
  const ratio = srcRate / 16000
  const outLen = Math.max(1, Math.floor(total / ratio))
  const pcm = new Int16Array(outLen)
  let inPos = 0
  let chunkIdx = 0
  const getSample = (idx: number): number => {
    while (chunkIdx < chunks.length && inPos + chunks[chunkIdx].length <= idx) {
      inPos += chunks[chunkIdx].length
      chunkIdx++
    }
    return chunkIdx >= chunks.length ? 0 : (chunks[chunkIdx][idx - inPos] ?? 0)
  }
  for (let i = 0; i < outLen; i++) {
    const s = Math.max(-1, Math.min(1, getSample(Math.floor(i * ratio))))
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  const buf = new ArrayBuffer(44 + pcm.byteLength)
  const v = new DataView(buf)
  const str = (off: number, s: string): void => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)) }
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); str(8, 'WAVE'); str(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  str(36, 'data'); v.setUint32(40, pcm.byteLength, true)
  new Uint8Array(buf, 44).set(new Uint8Array(pcm.buffer))
  return new Blob([buf], { type: 'audio/wav' })
}

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onloadend = () => resolve(String(r.result || '').split(',')[1] || '')
    r.onerror = reject
    r.readAsDataURL(blob)
  })

/** Local Silero VAD WASM (`./vad/`) + `smart-turn` time-gap check + speaker-echo gating. */
export function useLiveVoiceVad(opts: {
  isAiActive: () => boolean
  onBargeIn: () => void
  onUtterance: (blob: Blob) => void
  onError: (msg: string) => void
}): { live: boolean; speaking: boolean; toggleLive: () => Promise<boolean>; stopLive: () => void } {
  const [live, setLive] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const vadRef = useRef<{ destroy: () => void } | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const procRef = useRef<ScriptProcessorNode | null>(null)
  const optsRef = useRef(opts)
  optsRef.current = opts

  const stopLive = useCallback(() => {
    try { vadRef.current?.destroy() } catch { /* ignore */ }
    vadRef.current = null
    procRef.current?.disconnect()
    procRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    void ctxRef.current?.close().catch(() => undefined)
    ctxRef.current = null
    setSpeaking(false)
    setLive(false)
  }, [])

  useEffect(() => () => stopLive(), [stopLive])

  const startFallbackVad = async (): Promise<void> => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    })
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const audioCtx = new AudioCtx()
    const src = audioCtx.createMediaStreamSource(stream)
    const processor = audioCtx.createScriptProcessor(2048, 1, 1)

    const preRoll: Float32Array[] = []
    let captured: Float32Array[] = []
    let speechStart = 0
    let lastVoice = 0
    let lastAiActive = 0
    let checkingTurn = false
    let wasAiActive = false

    processor.onaudioprocess = (ev) => {
      const now = Date.now()
      const input = ev.inputBuffer.getChannelData(0)
      const copy = new Float32Array(input)
      let sum = 0
      for (let i = 0; i < copy.length; i++) sum += copy[i] * copy[i]
      const rms = Math.sqrt(sum / copy.length)

      if (optsRef.current.isAiActive()) {
        // Only a genuine barge-in (real speech-level sound) should ever abort the in-flight turn —
        // firing on the very next processing tick regardless of sound used to self-abort every turn
        // the instant it started "thinking", before it could ever finish.
        if (rms > SPEECH_THRESHOLD && !wasAiActive) { wasAiActive = true; optsRef.current.onBargeIn() }
        lastAiActive = now; speechStart = 0; captured = []; setSpeaking(false); return
      }
      wasAiActive = false
      if (now - lastAiActive < ECHO_COOLDOWN_MS) return

      if (rms > SPEECH_THRESHOLD) {
        if (!speechStart) { speechStart = now; captured = [...preRoll]; setSpeaking(true) }
        captured.push(copy)
        lastVoice = now
        checkingTurn = false
      } else if (speechStart) {
        captured.push(copy)
        const silenceDur = now - lastVoice
        if (silenceDur >= SILENCE_MS && !checkingTurn) {
          checkingTurn = true
          const dur = now - speechStart
          const wav = encodeWav16k(captured, audioCtx.sampleRate)
          if (dur < MIN_SPEECH_MS) { captured = []; speechStart = 0; setSpeaking(false); return }
          const checkFn = window.api?.collections?.xomniVoiceTurnCheck
          if (typeof checkFn === 'function' && silenceDur < MAX_WAIT_MS) {
            void blobToBase64(wav).then((b64) => checkFn(b64)).then((r) => {
              if (r?.ok && !r.value.complete && Date.now() - lastVoice < MAX_WAIT_MS) { checkingTurn = false; return }
              if (speechStart) {
                const finalWav = encodeWav16k(captured, audioCtx.sampleRate)
                captured = []; speechStart = 0; setSpeaking(false)
                optsRef.current.onUtterance(finalWav)
              }
            }).catch(() => {
              if (speechStart) { captured = []; speechStart = 0; setSpeaking(false); optsRef.current.onUtterance(wav) }
            })
          } else {
            captured = []; speechStart = 0; setSpeaking(false)
            optsRef.current.onUtterance(wav)
          }
        }
      } else {
        preRoll.push(copy)
        if (preRoll.length > PRE_ROLL_FRAMES) preRoll.shift()
      }
    }

    src.connect(processor)
    processor.connect(audioCtx.destination)
    streamRef.current = stream
    ctxRef.current = audioCtx
    procRef.current = processor
  }

  const toggleLive = useCallback(async (): Promise<boolean> => {
    if (live) { stopLive(); return false }
    let initPromise: Promise<{ start: () => void; destroy: () => void }> | null = null
    try {
      try {
        const { MicVAD, utils } = await import('@ricky0123/vad-web')
        let lastAiTime = 0
        let bargedInThisUtterance = false
        initPromise = MicVAD.new({
            baseAssetPath: './vad/',
            onnxWASMBasePath: './vad/',
            processorType: 'ScriptProcessor',
            redemptionMs: 750,
            minSpeechMs: 220,
            onFrameProcessed: () => { if (optsRef.current.isAiActive()) lastAiTime = Date.now() },
            onSpeechStart: () => {
              if (Date.now() - lastAiTime < ECHO_COOLDOWN_MS) return
              if (optsRef.current.isAiActive()) {
                if (!bargedInThisUtterance) { bargedInThisUtterance = true; optsRef.current.onBargeIn() }
              }
              setSpeaking(true)
            },
            onSpeechEnd: (audio) => {
              setSpeaking(false)
              bargedInThisUtterance = false
              if (optsRef.current.isAiActive() || Date.now() - lastAiTime < ECHO_COOLDOWN_MS) return
              const wavBlob = new Blob([utils.encodeWAV(audio)], { type: 'audio/wav' })
              const checkFn = window.api?.collections?.xomniVoiceTurnCheck
              if (typeof checkFn === 'function') {
                void blobToBase64(wavBlob).then((b64) => checkFn(b64)).then(() => optsRef.current.onUtterance(wavBlob)).catch(() => optsRef.current.onUtterance(wavBlob))
              } else {
                optsRef.current.onUtterance(wavBlob)
              }
            },
            onVADMisfire: () => { setSpeaking(false); bargedInThisUtterance = false }
          })
        const vad = await Promise.race([
          initPromise,
          new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error('VAD timeout')), 1500))
        ])
        vad.start()
        vadRef.current = vad
        setLive(true)
        return true
      } catch {
        // The race may have been lost to the timeout while MicVAD.new() keeps loading: if it resolves later,
        // destroy it immediately — it was never assigned to vadRef, so stopLive() could never reach it otherwise.
        void initPromise?.then((v) => { try { v.destroy() } catch { /* ignore */ } }).catch(() => undefined)
        await startFallbackVad()
        setLive(true)
        return true
      }
    } catch {
      optsRef.current.onError('Microphone permission denied or unavailable.')
      stopLive()
      return false
    }
  }, [live, stopLive])

  return { live, speaking, toggleLive, stopLive }
}
