import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import type { EngineType } from '../agents/engine-themes'
import type { ChatMsg } from '../agents/ChatMessageThread'

/** Streams live STT transcript and LLM reply deltas directly into ScopeAgentChat's message list. */
export function applyVoiceStreamUpdate(
  turnMap: MutableRefObject<Map<string, number>>,
  setMessages: Dispatch<SetStateAction<ChatMsg[]>>,
  engine: EngineType,
  turnId: string,
  kind: 'capturing' | 'stt' | 'delta' | 'done' | 'error',
  text: string
): void {
  const userKey = `u:${turnId}`
  const botKey = `b:${turnId}`
  if (kind === 'capturing') {
    setMessages((l) => {
      if (turnMap.current.has(botKey)) return l
      const uid = (l.at(-1)?.id ?? 0) + 1
      const bid = uid + 1
      turnMap.current.set(userKey, uid)
      turnMap.current.set(botKey, bid)
      return [...l, { id: uid, mine: true, text: '🎙️ …' }, { id: bid, mine: false, text: '✨ …', ai: engine }]
    })
  } else if (kind === 'stt') {
    setMessages((l) => {
      const uid = turnMap.current.get(userKey)
      if (uid !== undefined) return l.map((m) => (m.id === uid ? { ...m, text: `🎙️ ${text}` } : m))
      const newUid = (l.at(-1)?.id ?? 0) + 1
      const newBid = newUid + 1
      turnMap.current.set(userKey, newUid)
      turnMap.current.set(botKey, newBid)
      return [...l, { id: newUid, mine: true, text: `🎙️ ${text}` }, { id: newBid, mine: false, text: '✨ …', ai: engine }]
    })
  } else if (kind === 'delta') {
    const bid = turnMap.current.get(botKey) ?? turnMap.current.get(turnId)
    if (bid !== undefined) {
      setMessages((l) => l.map((m) => (m.id === bid ? { ...m, text: m.text === '✨ …' || m.text === '✨ Thinking…' || m.text === 'Thinking…' ? text : m.text + text } : m)))
    }
  } else if (kind === 'done' || kind === 'error') {
    const bid = turnMap.current.get(botKey) ?? turnMap.current.get(turnId)
    if (bid !== undefined) {
      setMessages((l) => l.map((m) => (m.id === bid ? { ...m, text: text || (kind === 'error' ? 'Voice turn failed.' : 'No response.') } : m)))
    }
  }
}
