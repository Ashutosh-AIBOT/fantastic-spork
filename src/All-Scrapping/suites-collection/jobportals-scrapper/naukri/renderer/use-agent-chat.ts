import { useCallback, useEffect, useState } from 'react'
import type { NaukriAgentTurn } from '../../../../../shared/contracts/ipc/naukri-api'

const key = (projectId: string): string => `naukri-agent:${projectId}`

/** The Naukri agent chat of one card: the turns (kept in this browser per card), sending, and the busy flag. */
export function useAgentChat(projectId: string): { turns: NaukriAgentTurn[]; busy: boolean; send: (text: string) => Promise<void>; clear: () => void } {
  const [turns, setTurns] = useState<NaukriAgentTurn[]>(() => { try { return JSON.parse(localStorage.getItem(key(projectId)) ?? '[]') as NaukriAgentTurn[] } catch { return [] } })
  const [busy, setBusy] = useState(false)
  useEffect(() => { try { localStorage.setItem(key(projectId), JSON.stringify(turns.slice(-40))) } catch { /* private window */ } }, [projectId, turns])
  const send = useCallback(async (text: string) => {
    const clean = text.trim(); if (!clean || busy) return
    const history = turns; setTurns([...history, { role: 'user', text: clean }]); setBusy(true)
    try {
      const r = await window.api?.naukri?.agent(clean, history)
      setTurns((t) => [...t, { role: 'agent', text: r ? (r.ok ? r.value.reply : `Sorry, that failed: ${r.error}`) : 'The Naukri agent is not available.' }])
    } finally { setBusy(false) }
  }, [busy, turns])
  return { turns, busy, send, clear: () => setTurns([]) }
}
