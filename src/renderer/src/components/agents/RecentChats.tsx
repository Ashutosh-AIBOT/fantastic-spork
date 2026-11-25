import React, { useEffect, useState } from 'react'
import type { AgentScope, AgentTraceRow } from '../../../../shared/contracts/collections'

const day = (t: number): string => { const d = new Date(t); const n = new Date(); const diff = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000); return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : 'Earlier' }

/** Earlier questions of one agent (saved with how they were answered), newest first, with a search box; picking one brings its answer back. */
export function RecentChats({ scope, id, version, onOpen }: { scope: AgentScope; id: string; version: number; onOpen: (n: number) => void }): React.JSX.Element {
  const [rows, setRows] = useState<AgentTraceRow[]>([]); const [q, setQ] = useState('')
  useEffect(() => {
    const fn = window.api?.collections?.agentTraces
    if (!fn) return
    void fn({ scope, id }).then((r) => { if (r.ok) setRows(r.value) }).catch(() => undefined)
  }, [scope, id, version])
  const shown = rows.filter((r) => !q.trim() || r.question.toLowerCase().includes(q.trim().toLowerCase()))
  const groups = ['Today', 'Yesterday', 'Earlier'].map((g) => [g, shown.filter((r) => day(r.at) === g)] as const).filter(([, l]) => l.length)
  return (
    <div className="cx-recents" data-testid="recent-chats">
      <input className="cx-search" aria-label="Search chats" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} />
      {rows.length === 0 ? <p className="pa-empty" style={{ padding: '6px 10px' }}>Your questions are saved here, with how each was answered.</p> : null}
      {groups.map(([g, list]) => <div key={g}><div className="cx-grp">{g}</div>{list.map((r) => <button key={r.n} type="button" className="cx-chat" data-testid="past-question" title={r.question} onClick={() => onOpen(r.n)}>{r.question}</button>)}</div>)}
    </div>
  )
}
