import type { XomniVoiceGreetReq, XomniVoiceGreetRes } from '../../shared/xomni-voice'
import { slugOfCard } from '../../shared/profile-home'
import { personBySlug } from '../../voidsplan'
import { synthesizeEdgeWs } from './edge-ws-tts'

const greetCache = new Map<string, XomniVoiceGreetRes>()

/** Resolves the spoken greeting name: 'Creator' for The Void / system cards, or the person's name (e.g. 'Ashutosh') for Profile Home / person cards. */
export function resolveGreetingName(req: XomniVoiceGreetReq): string {
  const cardId = (req.cardId ?? '').trim()
  const level = (req.level ?? '').trim().toUpperCase()
  const label = (req.cardLabel ?? '').trim()

  if (!cardId || cardId === 'app' || level === 'L1' || /^void[-_:]/i.test(cardId) || /the void/i.test(label)) {
    return 'Creator'
  }

  const slug = slugOfCard(cardId)
  if (slug) {
    const person = personBySlug(slug)
    if (person?.name) return person.name
    return slug.charAt(0).toUpperCase() + slug.slice(1)
  }

  if (cardId.startsWith('profile-home') || cardId.startsWith('profile:') || cardId.startsWith('proj-') || level === 'L10' || level === 'L11' || level === 'L12') {
    if (label && !/profile home/i.test(label) && !/freelancer|project/i.test(label) && label.split(/\s+/).length <= 3) {
      return label
    }
    return 'Ashutosh'
  }

  return 'Creator'
}

/** Returns and caches the spoken greeting ("Hey Creator, how are you?" or "Hey Ashutosh, how are you?"). */
export async function buildLiveGreeting(req: XomniVoiceGreetReq, autoSpeak = true): Promise<XomniVoiceGreetRes> {
  const name = resolveGreetingName(req)
  const text = `Hey ${name}, how are you?`
  if (!autoSpeak) return { text }

  const cacheKey = `${name}:${req.voice || 'default'}`
  const cached = greetCache.get(cacheKey)
  if (cached?.audioBase64) return cached

  const tts = await synthesizeEdgeWs(text, 'en', undefined, req.voice)
  const res: XomniVoiceGreetRes = {
    text,
    ...(tts.audioBase64 && tts.audioMime ? { audioBase64: tts.audioBase64, audioMime: tts.audioMime } : {})
  }
  if (res.audioBase64) greetCache.set(cacheKey, res)
  return res
}
