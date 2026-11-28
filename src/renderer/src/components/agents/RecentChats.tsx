import React, { useEffect, useState } from 'react'
import type { AgentScope, AgentTraceRow } from '../../../../shared/contracts/collections'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { allEngineTurns, CHAT_SAVED, saveEngine, type PastTurn } from './engine-chat'
import { getEngineTheme } from './engine-themes'

const day = (t: number): string => { const d = new Date(t); const n = new Date(); const diff = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000); return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : 'Earlier' }

/** Earlier questions of one agent (saved with how they were answered), newest first, with a search box; picking one brings its answer back. */
export function RecentChats({ scope, id, version, onOpen, onOpenTurn }: { scope: AgentScope; id: string; version: number; onOpen: (n: number) => void; /** An earlier turn of OpenClaw, Hermes, Claude Code or AGY on this card (listed with the Xomni questions). */ onOpenTurn?: (t: PastTurn) => void }): React.JSX.Element {
  const [rows, setRows] = useState<AgentTraceRow[]>([]); const [q, setQ] = useState('')
  const cardId = useCurrentCard((s) => s.ctx.cardId)
  const [turns, setTurns] = useState<PastTurn[]>([]); const [bump, setBump] = useState(0)
  useEffect(() => { const f = (): void => setBump((n) => n + 1); window.addEventListener(CHAT_SAVED, f); return () => window.removeEventListener(CHAT_SAVED, f) }, [])
  useEffect(() => {
    if (!onOpenTurn || scope !== 'card' || !cardId || cardId === 'app') { setTurns([]); return }
    let live = true
    void window.api?.collections?.activityRead?.({ cardId, kinds: ['agent'], limit: 400 }).then((r) => { if (live && r?.ok) setTurns(allEngineTurns(r.value).slice(0, 60)) }).catch(() => undefined)
    return () => { live = false }
  }, [onOpenTurn, scope, cardId, version, bump])
  useEffect(() => {
    const fn = window.api?.collections?.agentTraces
    if (!fn) return
    void fn({ scope, id }).then((r) => { if (r.ok) setRows(r.value) }).catch(() => undefined)
  }, [scope, id, version])
  type Row = { key: string; at: number; question: string; open: () => void; badge?: string }
  const all: Row[] = [
    ...rows.map((r): Row => ({ key: `x${r.n}`, at: r.at, question: r.question, open: () => onOpen(r.n) })),
    ...turns.map((t): Row => ({ key: `${t.engine}${t.t}`, at: t.t, question: t.question, badge: getEngineTheme(t.engine).emblem, open: () => { saveEngine(id, t.engine); onOpenTurn?.(t) } }))
  ].sort((a, b) => b.at - a.at)
  const shown = all.filter((r) => !q.trim() || r.question.toLowerCase().includes(q.trim().toLowerCase()))
  const groups = ['Today', 'Yesterday', 'Earlier'].map((g) => [g, shown.filter((r) => day(r.at) === g)] as const).filter(([, l]) => l.length)
  return (
    <div className="cx-recents" data-testid="recent-chats">
      <input className="cx-search" aria-label="Search chats" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} />
      {all.length === 0 ? <p className="pa-empty s-96d3f5f8">Your questions are saved here, with how each was answered.</p> : null}
      {groups.map(([g, list]) => <div key={g}><div className="cx-grp">{g}</div>{list.map((r) => <button key={r.key} type="button" className="cx-chat" data-testid="past-question" title={r.question} onClick={r.open}>{r.badge ? `${r.badge} ` : ''}{r.question}</button>)}</div>)}
    </div>
  )
}
