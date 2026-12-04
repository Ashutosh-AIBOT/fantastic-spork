import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { cpus } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
import type { VoiceLang } from '../../shared/xomni-voice'
import { resolveVoiceModelsDir } from './model-downloader'

const MODELS_DIR = resolveVoiceModelsDir()
const WHISPER_DIR = join(MODELS_DIR, 'sherpa-onnx-whisper-small')
const KOKORO_DIR = join(MODELS_DIR, 'kokoro-multi-lang-v1_0')

type SherpaRec = {
  createStream: () => { acceptWaveform: (w: { samples: Float32Array; sampleRate: number }) => void }
  decodeAsync: (stream: unknown) => Promise<void>
  getResult: (stream: unknown) => { text?: string; lang?: string }
}
type SherpaTts = {
  generateAsync: (req: { text: string; sid: number; speed: number }) => Promise<{ samples: Float32Array; sampleRate: number }>
}

let recPromise: Promise<SherpaRec | null> | null = null
let ttsPromise: Promise<SherpaTts | null> | null = null

export function decodeWav16k(buf: Buffer): Float32Array | null {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF') return null
  const channels = buf.readUInt16LE(22)
  const sampleRate = buf.readUInt32LE(24)
  const bits = buf.readUInt16LE(34)
  if (channels !== 1 || sampleRate !== 16000 || bits !== 16) return null
  const pcm = new Int16Array(buf.buffer, buf.byteOffset + 44, Math.floor((buf.length - 44) / 2))
  const out = new Float32Array(pcm.length)
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 32768
  return out
}

function encodeWavFromFloat(samples: Float32Array, sampleRate: number): Buffer {
  const pcm = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  const buf = Buffer.alloc(44 + pcm.byteLength)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + pcm.byteLength, 4); buf.write('WAVE', 8); buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(pcm.byteLength, 40)
  Buffer.from(pcm.buffer).copy(buf, 44)
  return buf
}

async function getSherpaRecognizer(): Promise<SherpaRec | null> {
  const enc = join(WHISPER_DIR, 'small-encoder.int8.onnx')
  const dec = join(WHISPER_DIR, 'small-decoder.int8.onnx')
  const tok = join(WHISPER_DIR, 'small-tokens.txt')
  if (!existsSync(enc) || !existsSync(dec) || !existsSync(tok)) return null
  if (!recPromise) {
    recPromise = (async () => {
      const sherpa = require('sherpa-onnx-node') as { OfflineRecognizer: { createAsync: (c: unknown) => Promise<SherpaRec> } }
      return sherpa.OfflineRecognizer.createAsync({
        featConfig: { sampleRate: 16000, featureDim: 80 },
        modelConfig: {
          whisper: { encoder: enc, decoder: dec, language: '', task: 'transcribe' },
          tokens: tok,
          numThreads: Math.min(4, Math.max(2, cpus().length)),
          provider: 'cpu',
          debug: 0
        }
      })
    })().catch(() => null)
  }
  return recPromise
}

async function getSherpaKokoro(): Promise<SherpaTts | null> {
  const model = join(KOKORO_DIR, 'model.onnx')
  const voices = join(KOKORO_DIR, 'voices.bin')
  const tokens = join(KOKORO_DIR, 'tokens.txt')
  if (!existsSync(model) || !existsSync(voices) || !existsSync(tokens)) return null
  if (!ttsPromise) {
    ttsPromise = (async () => {
      const sherpa = require('sherpa-onnx-node') as { OfflineTts: { createAsync: (c: unknown) => Promise<SherpaTts> } }
      return sherpa.OfflineTts.createAsync({
        model: {
          kokoro: {
            model,
            voices,
            tokens,
            lexicon: `${join(KOKORO_DIR, 'lexicon-us-en.txt')},${join(KOKORO_DIR, 'lexicon-zh.txt')}`
          },
          numThreads: 2,
          provider: 'cpu',
          debug: 0
        }
      })
    })().catch(() => null)
  }
  return ttsPromise
}

/** Transcribes 16 kHz WAV using offline `sherpa-onnx-whisper-small` (`int8`, English/Hindi/Hinglish). */
export async function sherpaWhisperTranscribe(audioBuf: Buffer, lang: VoiceLang): Promise<{ text: string; language: string } | null> {
  const pcm = decodeWav16k(audioBuf)
  if (!pcm) return null
  const rec = await getSherpaRecognizer()
  if (!rec) return null
  const stream = rec.createStream()
  stream.acceptWaveform({ samples: pcm, sampleRate: 16000 })
  await rec.decodeAsync(stream)
  const res = rec.getResult(stream)
  const text = (res.text ?? '').trim()
  const detected = res.lang || (/[\u0900-\u097F]/.test(text) || lang === 'hi' ? 'hi' : 'en')
  return { text, language: detected }
}

/** Offline local fallback TTS using downloaded `kokoro-multi-lang-v1_0` (`sherpa-onnx-node`) with female speaker IDs. */
export async function sherpaKokoroSynthesize(text: string, sid = 3): Promise<{ provider: 'kokoro' | 'none'; audioBase64?: string; audioMime?: string }> {
  const tts = await getSherpaKokoro()
  if (!tts) return { provider: 'none' }
  try {
    const audio = await tts.generateAsync({ text, sid, speed: 1.03 })
    if (!audio.samples?.length) return { provider: 'none' }
    const wav = encodeWavFromFloat(audio.samples, audio.sampleRate || 24000)
    return { provider: 'kokoro', audioBase64: wav.toString('base64'), audioMime: 'audio/wav' }
  } catch {
    return { provider: 'none' }
  }
}

export function prewarmSherpaStt(): void {
  void getSherpaRecognizer().catch(() => undefined)
}
