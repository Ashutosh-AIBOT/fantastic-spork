import { execFile } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { sherpaKokoroSynthesize } from './sherpa-engine'

const execFileAsync = promisify(execFile)
const HOME = homedir()
const EDGE_BIN = existsSync(join(HOME, '.local/bin/edge-tts')) ? join(HOME, '.local/bin/edge-tts') : 'edge-tts'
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
  const outMp3 = join(tmpdir(), `xv_tts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.mp3`)
  try {
    await execFileAsync(EDGE_BIN, ['--voice', chosenVoice, '--text', clean, '--write-media', outMp3], {
      timeout: 15_000,
      signal
    })
    if (signal?.aborted) return { provider: 'none' }
    const buf = readFileSync(outMp3)
    if (buf.length > 0) return { provider: 'edge-tts', audioBase64: buf.toString('base64'), audioMime: 'audio/mpeg' }
  } catch {
    if (!signal?.aborted) return sherpaKokoroSynthesize(clean, kokoroSid)
  } finally {
    try { unlinkSync(outMp3) } catch { /* ignore */ }
  }
  return sherpaKokoroSynthesize(clean, kokoroSid)
}
