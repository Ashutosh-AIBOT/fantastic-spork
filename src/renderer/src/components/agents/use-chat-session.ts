import { useState } from 'react'
import { convKey, latestConvId, newConvId, sysDayId } from '../../lib/chats/conversations'
import { readMode, saveMode, type ChatMode } from '../../lib/chats/chat-mode'

/**
 * Which mode and which conversation of one card is open. Each mode has its own chats (like Claude's Chat / Code):
 * switching mode opens that mode's latest chat, System always opens today's (one per day, created on the first message).
 */
export function useChatSession(scope: string, id: string): { mode: ChatMode; setMode: (m: ChatMode) => void; session: string; setSession: (s: string) => void; newChat: () => void } {
  const ck = convKey(scope, id)
  const pick = (m: ChatMode): string => (m === 'system' ? sysDayId() : latestConvId(ck, m) ?? newConvId())
  const [mode, setModeState] = useState<ChatMode>(() => readMode(id))
  const [session, setSession] = useState<string>(() => pick(readMode(id)))
  const setMode = (m: ChatMode): void => { setModeState(m); saveMode(id, m); setSession(pick(m)) }
  const newChat = (): void => setSession(mode === 'system' ? sysDayId() : newConvId())
  return { mode, setMode, session, setSession, newChat }
}
