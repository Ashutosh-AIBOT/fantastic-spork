import { Communicate } from 'edge-tts-universal'
import { sherpaKokoroSynthesize } from './sherpa-engine'

const DEFAULT_GIRL_VOICE = 'en-US-AvaMultilingualNeural'
const HINDI_GIRL_VOICE = 'hi-IN-SwaraNeural'
const KOKORO_GIRL_SIDS: Record<string, number> = {
  'en-US-AvaMultilingualNeural': 3,
  'en-US-EmmaMultilingualNeural': 2,
  'en-IN-NeerjaExpressiveNeural': 4,
  'hi-IN-SwaraNeural': 9,
  'en-GB-SoniaNeural': 11
}
// edge-tts's websocket can stall indefinitely (no data, no error) on a flaky/blocked network — without a
// bound here that hang is silent and permanent: the turn finishes with text but no audio ever plays, and
// the local Kokoro voice (already on disk) never gets a chance to speak instead.
const EDGE_TTS_TIMEOUT_MS = 4000

type AudioChunk = { type: string; data?: Uint8Array }
type EdgeStream = AsyncGenerator<AudioChunk> | { [Symbol.asyncIterator](): AsyncIterator<AudioChunk>; return?: (v?: unknown) => unknown }

async function collectEdgeAudio(stream: EdgeStream, signal?: AbortSignal): Promise<Buffer[]> {
  const collect = async (): Promise<Buffer[]> => {
    const out: Buffer[] = []
    for await (const chunk of stream as AsyncIterable<AudioChunk>) {
      if (signal?.aborted) return out
      if (chunk.type === 'audio' && chunk.data) out.push(Buffer.from(chunk.data))
    }
    return out
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('edge-tts timed out')), EDGE_TTS_TIMEOUT_MS)
  })
  try {
    return await Promise.race([collect(), timeout])
  } finally {
    clearTimeout(timer)
    try { await (stream as { return?: (v?: unknown) => unknown }).return?.(undefined) } catch { /* best-effort close */ }
  }
}

/** Synthesizes spoken reply with natural female Edge-TTS voices (Ava / Emma / Neerja / Swara / Sonia) and local Kokoro fallback. */
export async function synthesizeEdgeWs(
  text: string,
  _langHint: string,
  signal?: AbortSignal,
  voice?: string
): Promise<{ provider: 'edge-tts' | 'kokoro' | 'none'; audioBase64?: string; audioMime?: string }> {
  const clean = text.replace(/```[\s\S]*?```/g, '').replace(/[*_`#>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1200)
  if (!clean || signal?.aborted) return { provider: 'none' }

  const chosenVoice = voice?.trim() || (/[\u0900-\u097F]/.test(clean) ? HINDI_GIRL_VOICE : DEFAULT_GIRL_VOICE)
  const kokoroSid = KOKORO_GIRL_SIDS[chosenVoice] ?? 3
  try {
    const chunks = await collectEdgeAudio(new Communicate(clean, { voice: chosenVoice }).stream(), signal)
    if (signal?.aborted) return { provider: 'none' }
    if (chunks.length > 0) return { provider: 'edge-tts', audioBase64: Buffer.concat(chunks).toString('base64'), audioMime: 'audio/mpeg' }
  } catch {
    if (!signal?.aborted) return sherpaKokoroSynthesize(clean, kokoroSid)
  }
  return sherpaKokoroSynthesize(clean, kokoroSid)
}
