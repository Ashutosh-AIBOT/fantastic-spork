import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { resolveVoiceModelsDir } from './model-downloader'
import { decodeWav16k } from './sherpa-engine'

const SMART_TURN_MODEL = join(resolveVoiceModelsDir(), 'smart-turn', 'smart-turn-v3.2-cpu.onnx')

type OrtSession = {
  run: (feeds: Record<string, unknown>) => Promise<Record<string, { data: Float32Array }>>
}
let ortModPromise: Promise<{ Tensor: new (t: string, d: Float32Array, dims: number[]) => unknown; InferenceSession: { create: (p: string) => Promise<OrtSession> } }> | null = null
let sessionPromise: Promise<OrtSession | null> | null = null

const N_FFT = 400
const HOP = 160
const N_MELS = 80
const MAX_FRAMES = 800
const MAX_SAMPLES = 16000 * 8

const hann = new Float32Array(N_FFT)
for (let i = 0; i < N_FFT; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / N_FFT))

const melBins = (() => {
  const hzToMel = (hz: number): number => 2595 * Math.log10(1 + hz / 700)
  const melToHz = (mel: number): number => 700 * (10 ** (mel / 2595) - 1)
  const lo = hzToMel(0); const hi = hzToMel(8000)
  const pts: number[] = []
  for (let i = 0; i <= N_MELS + 1; i++) {
    const hz = melToHz(lo + ((hi - lo) * i) / (N_MELS + 1))
    pts.push(Math.floor(((N_FFT + 1) * hz) / 16000))
  }
  return pts
})()

export async function extractWhisperMel80x800(pcm: Float32Array): Promise<Float32Array> {
  const tail = pcm.length > MAX_SAMPLES ? pcm.subarray(pcm.length - MAX_SAMPLES) : pcm
  const out = new Float32Array(N_MELS * MAX_FRAMES)
  const nFrames = Math.min(MAX_FRAMES, Math.max(1, Math.floor((tail.length - N_FFT) / HOP) + 1))
  const padOffset = MAX_FRAMES - nFrames
  const halfFft = N_FFT / 2 + 1
  const power = new Float32Array(halfFft)

  for (let f = 0; f < nFrames; f++) {
    if (f % 50 === 49) await new Promise((r) => setImmediate(r))
    const start = f * HOP
    for (let k = 0; k < halfFft; k++) {
      let re = 0; let im = 0
      const freq = (2 * Math.PI * k) / N_FFT
      for (let n = 0; n < N_FFT; n++) {
        const s = (tail[start + n] ?? 0) * hann[n]
        re += s * Math.cos(freq * n)
        im -= s * Math.sin(freq * n)
      }
      power[k] = re * re + im * im
    }
    for (let m = 0; m < N_MELS; m++) {
      let sum = 1e-10
      const a = melBins[m]; const b = melBins[m + 1]; const c = melBins[m + 2]
      for (let k = a; k < b; k++) sum += power[k] * ((k - a) / Math.max(1, b - a))
      for (let k = b; k <= c; k++) sum += power[k] * ((c - k) / Math.max(1, c - b))
      out[m * MAX_FRAMES + padOffset + f] = (Math.log10(sum) + 4) / 4
    }
  }
  return out
}

async function getSession(): Promise<OrtSession | null> {
  if (!existsSync(SMART_TURN_MODEL)) return null
  if (!ortModPromise) ortModPromise = import('onnxruntime-node') as never
  if (!sessionPromise) {
    sessionPromise = ortModPromise
      .then((ort) => ort.InferenceSession.create(SMART_TURN_MODEL))
      .catch(() => null)
  }
  return sessionPromise
}

/**
 * Predicts whether a human pause is a completed turn (`complete: true`) or mid-thought hesitation (`complete: false`)
 * using `pipecat-ai/smart-turn` (`8 MB` int8 ONNX).
 */
export async function predictTurnComplete(audioBuf: Buffer): Promise<{ complete: boolean; probability: number; latencyMs: number }> {
  const t0 = Date.now()
  const pcm = decodeWav16k(audioBuf)
  const sess = await getSession()
  if (!pcm || !sess || !ortModPromise) {
    return { complete: true, probability: 1, latencyMs: Date.now() - t0 }
  }
  try {
    const ort = await ortModPromise
    const features = await extractWhisperMel80x800(pcm)
    const tensor = new ort.Tensor('float32', features, [1, N_MELS, MAX_FRAMES])
    const res = await sess.run({ input_features: tensor })
    const logit = res.logits?.data?.[0] ?? 1
    const prob = 1 / (1 + Math.exp(-logit))
    return { complete: prob >= 0.5, probability: Math.round(prob * 1000) / 1000, latencyMs: Date.now() - t0 }
  } catch {
    return { complete: true, probability: 1, latencyMs: Date.now() - t0 }
  }
}
