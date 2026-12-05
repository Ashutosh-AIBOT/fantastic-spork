import type { VoiceLlmModel, XomniVoiceStreamEvent, XomniVoiceTurnReq, XomniVoiceTurnRes } from '../../shared/xomni-voice'
import { goalCardFacts } from '../../shared/chat-prompts'
import { setAudioOutput, syncStreamsToDefaultSink } from './audio-devices'
import type { NimProviderFn } from './groq-voice'
import { localWhisperTranscribe, synthesizeSpeech } from './local-voice'
import { getSystemModeService } from '../system-mode'
import type { XomniVoiceStore } from './store'
import { buildVoiceCardContext } from './voice-context'

/** Short spoken-friendly facts for System mode, read directly from the already-running SystemModeService. */
function systemStatusFacts(cardId?: string): string {
  const svc = getSystemModeService()
  if (!svc) return 'No status available right now.'
  const state = svc.getState(cardId || 'vp-person-ashutosh')
  const lines: string[] = []
  if (state.earthScan?.summary) lines.push(`Latest scan: ${state.earthScan.summary}`)
  for (const t of state.queue.filter((q) => q.enabled).slice(0, 8)) lines.push(`- ${t.title}: ${t.status}`)
  return lines.join('\n') || 'Nothing scheduled yet.'
}

/** Mode-specific addition to the spoken system prompt: Goals gets card routing + a silent fenced plan; System gets a short status brief. */
function modeAddition(mode: XomniVoiceTurnReq['mode'], cardId?: string): string {
  if (mode === 'goals') {
    return `\n\nGOALS MODE: the owner is stating something he wants to reach for a card. Card routing (which card owns which kind of work):\n${goalCardFacts()}\nSpeak 1-2 short natural spoken sentences about the plan, then on a new line end with exactly one fenced \`\`\`json block: [{"title":"...","minutes":30,"priority":1,"card":"<card id>"}] (priority 1 = most important, minutes 5 to 480, at most 8 tasks). Nothing after the block. The json block is read silently, never spoken.`
  }
  if (mode === 'system') {
    return `\n\nSYSTEM MODE: the owner is asking about the laptop's own routines and today's checks. Current status:\n${systemStatusFacts(cardId)}\nAnswer in 1-2 short spoken sentences using only these facts; say what's missing if they don't answer the question.`
  }
  return ''
}

const GROQ_BASE = 'https://api.groq.com/openai/v1'
export const GROQ_IDLE_TIMEOUT_MS = 5000

/** Streams Groq chat completions token-by-token (`llama-3.1-8b-instant` default). */
async function* groqStreamTokens(
  apiKey: string,
  model: VoiceLlmModel,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const r = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens: 240, temperature: 0.35, stream: true }),
    signal
  })
  if (!r.ok || !r.body) throw new Error(`Groq LLM ${r.status}`)
  const reader = r.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  while (true) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const { done, value } = await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Groq stream idle timeout')), GROQ_IDLE_TIMEOUT_MS) })
    ]).catch(async (e) => { await reader.cancel().catch(() => undefined); throw e }).finally(() => clearTimeout(timer))
    if (done) break
    buf += dec.decode(value, { stream: true })
    let nl: number
    while ((nl = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (!line.startsWith('data:')) continue
      const payload = line.slice(5).trim()
      if (payload === '[DONE]') return
      try {
        const parsed = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> }
        const tok = parsed.choices?.[0]?.delta?.content
        if (tok) yield tok
      } catch { /* ignore partial JSON */ }
    }
  }
}

/** Chinese, Arabic/Urdu, Korean, Cyrillic — scripts the persona is told never to reply in. */
export const UNSUPPORTED_SCRIPT_RE = /[一-鿿؀-ۿ가-힯Ѐ-ӿ]/

/**
 * Removes any run of unsupported-script characters from text about to be spoken. The LLM can still drift into
 * one mid-reply (long or language-switching Hindi sentences); displayed text keeps the drift so the chat log
 * matches what the model actually said, but TTS must never be handed text it would mispronounce as noise.
 */
export function stripUnsupportedScript(text: string): string {
  return text.replace(new RegExp(UNSUPPORTED_SCRIPT_RE, 'g'), '').replace(/\s{2,}/g, ' ').trim()
}

/** Splits streaming text into complete sentences (`>= 14` chars) for pipelined TTS. */
export function extractReadySentences(buffer: string): { sentences: string[]; rest: string } {
  const sentences: string[] = []
  let rest = buffer
  const re = /[.!?।\n]+(?:\s+|$)/
  while (true) {
    const m = re.exec(rest)
    if (!m) break
    const end = m.index + m[0].length
    const cand = rest.slice(0, end).trim()
    if (cand.length < 14) {
      const next = re.exec(rest.slice(end))
      if (!next) break
      const end2 = end + next.index + next[0].length
      sentences.push(rest.slice(0, end2).trim())
      rest = rest.slice(end2)
      continue
    }
    sentences.push(cand)
    rest = rest.slice(end)
  }
  return { sentences, rest }
}

/**
 * Real-time streaming voice turn:
 * 1. Fast local STT (warm local Whisper daemon / sherpa-onnx-whisper-small).
 * 2. Streaming text-gen LLM (Groq `llama-3.1-8b-instant` SSE primary -> NVIDIA NIM fast fallback).
 * 3. Pipelined sentence-by-sentence Edge/Kokoro/Piper TTS synthesis emitted in strict sequence order.
 */
export async function runStreamingVoiceTurn(
  store: XomniVoiceStore,
  req: XomniVoiceTurnReq,
  emit: (ev: XomniVoiceStreamEvent) => void,
  nimProvider?: NimProviderFn,
  signal?: AbortSignal,
  userData?: string
): Promise<XomniVoiceTurnRes> {
  const turnId = req.turnId || `vt_${Date.now()}`
  void syncStreamsToDefaultSink()
  const cfg = store.readRaw()
  const ext = req.mimeType.includes('wav') ? 'wav' : req.mimeType.includes('mp4') ? 'mp4' : 'webm'
  const buf = Buffer.from(req.audioBase64, 'base64')
  if (!buf.length) throw new Error('Empty audio recording.')

  const sttProvider = 'local-whisper' as const
  const stt = await localWhisperTranscribe(buf, ext, cfg.language)
  if (signal?.aborted) throw new Error('Turn aborted')
  const cleanedStt = stt.text
    .replace(/[\[(](?:blank(?:_audio)?|music(?:\s+playing)?|upbeat|silence|noise|static|inaudible|applause|speaking in foreign)[^\])\n]*[\])]?/gi, '')
    .trim()
  const unsupportedScript = UNSUPPORTED_SCRIPT_RE.test(cleanedStt)
  if (!cleanedStt || unsupportedScript) throw new Error('Could not hear speech in the recording.')
  stt.text = cleanedStt
  emit({ turnId, type: 'stt', transcript: stt.text, language: stt.language, sttProvider })

  const wantsBuds = /\b(buds?|earbuds?|headphone|headset|bluetooth)\b/i.test(stt.text) && /\b(talk|speak|use|switch|route|output|voice|bolo|sunao)\b/i.test(stt.text)
  const wantsSpeaker = /\b(speaker|laptop speaker)\b/i.test(stt.text) && /\b(talk|speak|use|switch|route|output|voice|bolo|sunao)\b/i.test(stt.text)
  if (wantsBuds || wantsSpeaker) {
    const target = wantsBuds ? 'buds' : 'speaker'
    const sw = await setAudioOutput(target)
    const reply = sw.switched
      ? `Switched audio output to ${sw.device?.label ?? target}.`
      : `Could not find a connected ${target === 'buds' ? 'Bluetooth earbuds' : 'laptop speaker'} output device.`
    emit({ turnId, type: 'delta', text: reply })
    if (sw.switched && sw.device) emit({ turnId, type: 'device', device: sw.device })
    const tts = cfg.autoSpeak ? await synthesizeSpeech(reply, stt.language, signal, req.voice) : { provider: 'none' as const }
    if (tts.audioBase64 && tts.audioMime && !signal?.aborted) {
      emit({ turnId, type: 'audio', seq: 0, text: reply, audioBase64: tts.audioBase64, audioMime: tts.audioMime, ttsProvider: tts.provider })
    }
    const result: XomniVoiceTurnRes = { transcript: stt.text, language: stt.language, reply, llmProvider: 'groq', sttProvider, ttsProvider: tts.provider }
    emit({ turnId, type: 'done', result })
    return result
  }

  const liveContext = userData ? await buildVoiceCardContext(userData, req.cardId, stt.text).catch(() => '') : ''
  const persona = req.aiName?.trim() || 'Chérie'
  const nowStr = new Date().toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })
  const sys = `You are ${persona}, talking live with Ashutosh inside ${req.cardLabel || 'Profile Home'}. Current local date and time: ${nowStr}. Sound like a warm, natural, friendly human companion—never robotic or formal, and avoid cliché assistant lines like "How can I assist you today?" or "I'm ready to help with whatever you need." Reply ONLY in English, Hindi (Devanagari), or Hinglish (never Chinese, Urdu, Portuguese, or other languages). Use natural contractions and keep casual replies to 1-2 crisp spoken sentences (no markdown, bullets, or code blocks). When asked about reports, news, or work, share the key facts smoothly using the live context below.${liveContext ? `\n\n${liveContext}` : ''}${modeAddition(req.mode, req.cardId)}`
  const msgs: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: sys },
    ...(req.history ?? []).slice(-6),
    { role: 'user', content: stt.text }
  ]

  let llmProvider: 'groq' | 'nvidia-nim' = 'groq'
  let fullReply = ''
  let sentenceBuf = ''
  let seq = 0
  let ttsProvider: 'edge-tts' | 'kokoro' | 'piper' | 'none' = 'none'
  const ttsTasks: Array<Promise<void>> = []
  let emitChain = Promise.resolve()
  let ttsStopped = false

  const queueSentenceTts = (sentence: string): void => {
    const speakable = stripUnsupportedScript(sentence)
    if (ttsStopped || !cfg.autoSpeak || !speakable || signal?.aborted) return
    const mySeq = seq++
    const p = synthesizeSpeech(speakable, stt.language, signal, req.voice)
    const chained = emitChain.then(async () => {
      if (signal?.aborted) return
      const res = await p
      if (res.provider !== 'none') ttsProvider = res.provider
      if (res.audioBase64 && res.audioMime && !signal?.aborted) {
        emit({ turnId, type: 'audio', seq: mySeq, text: speakable, audioBase64: res.audioBase64, audioMime: res.audioMime, ttsProvider: res.provider })
      }
    })
    emitChain = chained
    ttsTasks.push(chained)
  }

  let streamedGroq = false
  if (cfg.groqApiKey) {
    try {
      for await (const tok of groqStreamTokens(cfg.groqApiKey, cfg.groqModel, msgs, signal)) {
        if (signal?.aborted) break
        streamedGroq = true
        fullReply += tok
        emit({ turnId, type: 'delta', text: tok })
        if (ttsStopped) continue
        sentenceBuf += tok
        const fenceIdx = sentenceBuf.indexOf('```')
        if (fenceIdx !== -1) {
          const before = sentenceBuf.slice(0, fenceIdx).trim()
          if (before) queueSentenceTts(before)
          sentenceBuf = ''
          ttsStopped = true
          continue
        }
        const { sentences, rest } = extractReadySentences(sentenceBuf)
        sentenceBuf = rest
        for (const s of sentences) queueSentenceTts(s)
      }
    } catch (e) {
      const stalled = e instanceof Error && e.message === 'Groq stream idle timeout'
      if (!streamedGroq || stalled) fullReply = ''
    }
  }

  if (!fullReply.trim() && !signal?.aborted) {
    const nim = await nimProvider?.(req.cardId)
    if (!nim) throw new Error('Set a Groq API key or global NVIDIA NIM API key in Settings.')
    const nimReply = (await nim.chat(msgs, { maxTokens: 700, temperature: 0.35 })).content.trim()
    if (!signal?.aborted) {
      llmProvider = 'nvidia-nim'
      fullReply = nimReply || 'Sorry, I did not get a response from the model. Please say that again.'
      emit({ turnId, type: 'delta', text: fullReply })
      const fenceIdx = fullReply.indexOf('```')
      const speakable = fenceIdx !== -1 ? fullReply.slice(0, fenceIdx) : fullReply
      const { sentences, rest } = extractReadySentences(speakable)
      for (const s of sentences) queueSentenceTts(s)
      sentenceBuf = fenceIdx !== -1 ? '' : rest
      if (fenceIdx !== -1) { const before = rest.trim(); if (before) queueSentenceTts(before); ttsStopped = true }
    }
  }

  if (sentenceBuf.trim() && !signal?.aborted) queueSentenceTts(sentenceBuf.trim())
  await Promise.allSettled(ttsTasks)

  const result: XomniVoiceTurnRes = { transcript: stt.text, language: stt.language, reply: fullReply.trim(), llmProvider, sttProvider, ttsProvider }
  emit({ turnId, type: 'done', result })
  return result
}
