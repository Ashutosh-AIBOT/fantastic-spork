import { useEffect, type Dispatch, type SetStateAction } from 'react'
import { markInterrupted } from '../../lib/chats/jobs'
import { mirrorChats } from '../../lib/chats/mirror'
import type { ChatMsg } from '../agents/ChatMessageThread'
import { CHAT_SAVED } from '../agents/engine-chat'

/** Keeps localStorage chats mirrored to ~/.cosmic/chats and applies live updates from the Web Companion. */
export function useWebCompanionSync(
  ck: string,
  session: string,
  setMessages: Dispatch<SetStateAction<ChatMsg[]>>
): void {
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(`cosmic:convs:${ck}`) ?? '[]') as unknown
      if (Array.isArray(raw) && raw.length > 0) mirrorChats(ck, raw)
    } catch { /* ignore */ }
  }, [ck])

  useEffect(() => {
    const unsub = window.api?.collections?.onWebCompanionSync?.((ev) => {
      if (ev.key !== ck || !Array.isArray(ev.convs)) return
      try { localStorage.setItem(`cosmic:convs:${ck}`, JSON.stringify(ev.convs)) } catch { /* ignore */ }
      window.dispatchEvent(new Event(CHAT_SAVED))
      const matched = (ev.convs as Array<{ id?: string; msgs?: ChatMsg[] }>).find((c) => c.id === session)
      if (matched?.msgs) setMessages(markInterrupted(matched.msgs as never) as ChatMsg[])
    })
    return () => { unsub?.() }
  }, [ck, session, setMessages])
}
