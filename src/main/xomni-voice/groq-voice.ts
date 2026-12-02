import type { VoiceLang, VoiceLlmModel, XomniVoiceTurnReq, XomniVoiceTurnRes } from '../../shared/xomni-voice'
import { localWhisperTranscribe, synthesizeSpeech } from './local-voice'
import type { XomniVoiceStore } from './store'

export type NimProviderFn = (projectId?: string) => Promise<{ chat: (m: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, o?: { maxTokens?: number; temperature?: number }) => Promise<{ content: string }> } | null>

const GROQ_BASE = 'https://api.groq.com/openai/v1'

async function groqTranscribe(apiKey: string, audioBuf: Buffer, ext: string, lang: VoiceLang): Promise<{ text: string; language: string }> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(audioBuf)]), `voice.${ext}`)
  form.append('model', 'whisper-large-v3-turbo')
  if (lang === 'en' || lang === 'hi') form.append('language', lang)
  const r = await fetch(`${GROQ_BASE}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form })
  if (!r.ok) throw new Error(`Groq STT ${r.status}`)
  const data = (await r.json()) as { text?: string; language?: string }
  return { text: (data.text ?? '').trim(), language: data.language || (lang === 'hi' ? 'hi' : 'en') }
}

async function groqChat(apiKey: string, model: VoiceLlmModel, messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>): Promise<string> {
  const r = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens: 280, temperature: 0.4 })
  })
  if (!r.ok) throw new Error(`Groq LLM ${r.status}`)
  const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> }
  return (data.choices?.[0]?.message?.content ?? '').trim()
}

export async function runVoiceTurn(
  store: XomniVoiceStore,
  req: XomniVoiceTurnReq,
  nimProvider?: NimProviderFn
): Promise<XomniVoiceTurnRes> {
  const cfg = store.readRaw()
  const ext = req.mimeType.includes('wav') ? 'wav' : req.mimeType.includes('mp4') ? 'mp4' : 'webm'
  const buf = Buffer.from(req.audioBase64, 'base64')
  if (!buf.length) throw new Error('Empty audio recording.')

  let sttProvider: 'groq' | 'local-whisper' = 'local-whisper'
  let stt: { text: string; language: string }
  if (cfg.groqApiKey) {
    try { stt = await groqTranscribe(cfg.groqApiKey, buf, ext, cfg.language); sttProvider = 'groq' }
    catch { stt = await localWhisperTranscribe(buf, ext, cfg.language) }
  } else {
    stt = await localWhisperTranscribe(buf, ext, cfg.language)
  }
  if (!stt.text) throw new Error('Could not hear speech in the recording.')

  const sys = `You are Xomni Voice inside Cosmic Browser (${req.cardLabel || 'Profile Home'}). Reply naturally in 2-4 crisp spoken sentences (no markdown tables or code fences). Match the user's language (English, Hindi, or Hinglish).`
  const msgs: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: sys },
    ...(req.history ?? []).slice(-6),
    { role: 'user', content: stt.text }
  ]

  let llmProvider: 'groq' | 'nvidia-nim' = 'groq'
  let reply = ''
  if (cfg.groqApiKey) {
    try { reply = await groqChat(cfg.groqApiKey, cfg.groqModel, msgs) } catch { reply = '' }
  }
  if (!reply) {
    const nim = await nimProvider?.(req.cardId)
    if (!nim) throw new Error('Set a Groq API key or global NVIDIA NIM API key in Settings.')
    llmProvider = 'nvidia-nim'
    reply = (await nim.chat(msgs, { maxTokens: 280, temperature: 0.4 })).content.trim()
  }

  const tts = cfg.autoSpeak ? await synthesizeSpeech(reply, stt.language) : { provider: 'none' as const }
  return { transcript: stt.text, language: stt.language, reply, llmProvider, sttProvider, ttsProvider: tts.provider, audioBase64: tts.audioBase64, audioMime: tts.audioMime }
}
