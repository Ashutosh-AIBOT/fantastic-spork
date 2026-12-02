import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { VoiceLang } from '../../shared/xomni-voice'

const execFileAsync = promisify(execFile)
const HOME = homedir()
const VOICE_PY = join(HOME, '.local/share/cosmic-voice-venv/bin/python')
const PIPER_DIR = join(HOME, '.local/share/cosmic-voice-models/piper')
const EDGE_BIN = existsSync(join(HOME, '.local/bin/edge-tts')) ? join(HOME, '.local/bin/edge-tts') : 'edge-tts'
const hasHindi = (s: string): boolean => /[\u0900-\u097F]/.test(s)

/** Offline multilingual STT using local faster-whisper (base, int8, CPU). */
export async function localWhisperTranscribe(audioBuf: Buffer, ext: string, lang: VoiceLang): Promise<{ text: string; language: string }> {
  if (!existsSync(VOICE_PY)) throw new Error('Local voice venv not found and no Groq key configured.')
  const tmpIn = join(tmpdir(), `xv_in_${Date.now()}.${ext}`)
  writeFileSync(tmpIn, audioBuf)
  try {
    const pyCode = [
      'import json, subprocess, sys, numpy as np',
      'from faster_whisper import WhisperModel',
      'pcm = subprocess.check_output(["ffmpeg", "-y", "-v", "error", "-i", sys.argv[1], "-ar", "16000", "-ac", "1", "-f", "f32le", "pipe:1"])',
      'audio = np.frombuffer(pcm, dtype=np.float32)',
      'm = WhisperModel("base", device="cpu", compute_type="int8")',
      'kw = {"vad_filter": True}',
      'if sys.argv[2] in ("en", "hi"): kw["language"] = sys.argv[2]',
      'segs, info = m.transcribe(audio, **kw)',
      'print(json.dumps({"text": " ".join(s.text.strip() for s in segs).strip(), "language": info.language or "en"}))'
    ].join('\n')
    const { stdout } = await execFileAsync(VOICE_PY, ['-c', pyCode, tmpIn, lang], { timeout: 60_000 })
    const parsed = JSON.parse(stdout.trim().split('\n').pop() || '{}') as { text?: string; language?: string }
    return { text: (parsed.text ?? '').trim(), language: parsed.language || 'en' }
  } finally { try { unlinkSync(tmpIn) } catch { /* ignore */ } }
}

/** Synthesizes spoken reply with edge-tts (EN/HI) and falls back to offline Piper TTS. */
export async function synthesizeSpeech(text: string, langHint: string): Promise<{ provider: 'edge-tts' | 'piper' | 'none'; audioBase64?: string; audioMime?: string }> {
  const clean = text.replace(/```[\s\S]*?```/g, '').replace(/[*_`#>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1200)
  if (!clean) return { provider: 'none' }
  const isHi = hasHindi(clean) || langHint === 'hi'
  const outMp3 = join(tmpdir(), `xv_tts_${Date.now()}.mp3`)
  try {
    await execFileAsync(EDGE_BIN, ['--voice', isHi ? 'hi-IN-MadhurNeural' : 'en-IN-PrabhatNeural', '--text', clean, '--write-media', outMp3], { timeout: 20_000 })
    const buf = readFileSync(outMp3)
    if (buf.length > 0) return { provider: 'edge-tts', audioBase64: buf.toString('base64'), audioMime: 'audio/mpeg' }
  } catch { /* fall through to offline Piper */ } finally { try { unlinkSync(outMp3) } catch { /* ignore */ } }

  if (existsSync(VOICE_PY)) {
    const model = join(PIPER_DIR, isHi ? 'hi_IN-pratham-medium.onnx' : 'en_US-lessac-medium.onnx')
    if (existsSync(model)) {
      const outWav = join(tmpdir(), `xv_piper_${Date.now()}.wav`)
      mkdirSync(PIPER_DIR, { recursive: true })
      try {
        await execFileAsync(VOICE_PY, ['-m', 'piper', '-m', model, '-f', outWav, '--', clean], { timeout: 25_000 })
        const buf = readFileSync(outWav)
        if (buf.length > 0) return { provider: 'piper', audioBase64: buf.toString('base64'), audioMime: 'audio/wav' }
      } catch { /* ignore */ } finally { try { unlinkSync(outWav) } catch { /* ignore */ } }
    }
  }
  return { provider: 'none' }
}
