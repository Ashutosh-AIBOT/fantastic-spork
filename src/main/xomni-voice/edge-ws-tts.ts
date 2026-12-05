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
    const chunks: Buffer[] = []
    for await (const chunk of new Communicate(clean, { voice: chosenVoice }).stream()) {
      if (signal?.aborted) return { provider: 'none' }
      if (chunk.type === 'audio' && chunk.data) chunks.push(Buffer.from(chunk.data))
    }
    if (signal?.aborted) return { provider: 'none' }
    if (chunks.length > 0) return { provider: 'edge-tts', audioBase64: Buffer.concat(chunks).toString('base64'), audioMime: 'audio/mpeg' }
  } catch {
    if (!signal?.aborted) return sherpaKokoroSynthesize(clean, kokoroSid)
  }
  return sherpaKokoroSynthesize(clean, kokoroSid)
}
