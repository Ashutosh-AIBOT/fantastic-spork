import type { VoiceLang } from '../../shared/xomni-voice'
import { synthesizeEdgeWs } from './edge-ws-tts'
import { prewarmSherpaStt, sherpaWhisperTranscribe } from './sherpa-engine'

/** Pre-warms local offline `sherpa-onnx-whisper-small` in background when no Groq key is set. */
export function prewarmJsWhisper(): void {
  prewarmSherpaStt()
}

/** Pure Node.js/ONNX offline multilingual STT (`sherpa-onnx-whisper-small`, 16kHz WAV). */
export async function localWhisperTranscribe(audioBuf: Buffer, _ext: string, lang: VoiceLang): Promise<{ text: string; language: string }> {
  const sherpaRes = await sherpaWhisperTranscribe(audioBuf, lang)
  if (!sherpaRes) throw new Error('Offline STT supports 16kHz WAV with sherpa-onnx-whisper-small installed.')
  return sherpaRes
}

/** Synthesizes spoken reply with `edge-tts` primary and downloaded local Kokoro offline fallback. */
export async function synthesizeSpeech(
  text: string,
  langHint: string,
  signal?: AbortSignal,
  voice?: string
): Promise<{ provider: 'edge-tts' | 'kokoro' | 'none'; audioBase64?: string; audioMime?: string }> {
  return synthesizeEdgeWs(text, langHint, signal, voice)
}
