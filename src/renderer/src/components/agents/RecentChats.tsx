import React, { useEffect, useState } from 'react'
import type { AgentScope, AgentTraceRow } from '../../../../shared/contracts/collections'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { convKey, convsSince, listConvs, newConvId, removeConv, renameConv, sysDayId, type Conv } from '../../lib/chats/conversations'
import { allEngineTurns, CHAT_SAVED, saveEngine, type PastTurn } from './engine-chat'
import { getEngineTheme } from './engine-themes'

const day = (t: number): string => { const d = new Date(t); const n = new Date(); const diff = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000); return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : 'Earlier' }

/**
 * The chats of one card: each row is a whole conversation (many messages), newest first, with search; click opens it,
 * the pencil renames it, the cross deletes it. Single questions from before conversations existed stay listed below,
 * under "Earlier questions"; picking one brings its answer back into a new chat.
 */
export function RecentChats({ scope, id, version, onOpen, onOpenTurn, activeConv, onPickConv, mode }: {
  scope: AgentScope; id: string; version: number; onOpen: (n: number) => void
  /** Which mode's chats are listed (each mode has its own); all of them when not given. */
  mode?: 'normal' | 'goals' | 'system'
  /** An earlier single turn of OpenClaw, Hermes, Claude Code or AGY on this card. */
  onOpenTurn?: (t: PastTurn) => void
  /** The conversation on screen, and how to open another one (or a new one: a fresh id). */
  activeConv?: string; onPickConv?: (convId: string) => void
}): React.JSX.Element {
  const ck = convKey(scope, id)
  const [rows, setRows] = useState<AgentTraceRow[]>([]); const [q, setQ] = useState('')
  const cardId = useCurrentCard((s) => s.ctx.cardId)
  const [turns, setTurns] = useState<PastTurn[]>([]); const [bump, setBump] = useState(0)
  const [editing, setEditing] = useState<string | null>(null); const [draft, setDraft] = useState('')
  useEffect(() => { const f = (): void => setBump((n) => n + 1); window.addEventListener(CHAT_SAVED, f); return () => window.removeEventListener(CHAT_SAVED, f) }, [])
  const since = convsSince(ck)
  useEffect(() => {
    const fn = window.api?.collections?.agentTraces
    if (!fn) return
    void fn({ scope, id }).then((r) => { if (r.ok) setRows(r.value) }).catch(() => undefined)
  }, [scope, id, version])
  useEffect(() => {
    if (!onOpenTurn || scope !== 'card' || !cardId || cardId === 'app') { setTurns([]); return }
    let live = true
    void window.api?.collections?.activityRead?.({ cardId, kinds: ['agent'], limit: 400 }).then((r) => {
      if (live && r?.ok) setTurns(allEngineTurns(r.value.filter((ev) => !ev.cardId || ev.cardId === cardId)).slice(0, 60))
    }).catch(() => undefined)
    return () => { live = false }
  }, [onOpenTurn, scope, cardId, version])
  void bump
  const needle = q.trim().toLowerCase()
  const convs: Conv[] = listConvs(ck, mode).filter((c) => c.msgs.length && (!needle || c.title.toLowerCase().includes(needle) || c.msgs.some((m) => m.text.toLowerCase().includes(needle))))
  type Old = { key: string; at: number; question: string; open: () => void; badge?: string }
  const old: Old[] = [
    ...rows.map((r): Old => ({ key: `x${r.n}`, at: r.at, question: r.question, open: () => onOpen(r.n) })),
    ...turns.map((t): Old => ({ key: `${t.engine}${t.t}`, at: t.t, question: t.question, badge: getEngineTheme(t.engine).emblem, open: () => { saveEngine(id, t.engine); onOpenTurn?.(t) } }))
  ].filter((r) => (!mode || mode === 'normal') && r.at < since && (!needle || r.question.toLowerCase().includes(needle))).sort((a, b) => b.at - a.at)
  const groups = ['Today', 'Yesterday', 'Earlier'].map((g) => [g, convs.filter((c) => day(c.updatedAt) === g)] as const).filter(([, l]) => l.length)
  const commit = (cid: string): void => { renameConv(ck, cid, draft); setEditing(null); setBump((n) => n + 1) }
  const del = (cid: string): void => { removeConv(ck, cid); setBump((n) => n + 1); if (cid === activeConv) onPickConv?.(mode === 'system' ? sysDayId() : newConvId()) }
  return (
    <div className="cx-recents" data-testid="recent-chats">
      <input className="cx-search" aria-label="Search chats" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} />
      {convs.length === 0 && old.length === 0 ? <p className="pa-empty s-96d3f5f8">Your chats are saved here. Each chat keeps all its messages.</p> : null}
      {groups.map(([g, list]) => (
        <div key={g}>
          <div className="cx-grp">{g}</div>
          {list.map((c) => (
            <div key={c.id} className={`cx-conv${c.id === activeConv ? ' on' : ''}`} data-testid="conv-row">
              {editing === c.id ? (
                <input className="cx-search" autoFocus aria-label="Chat name" data-testid="conv-rename-input" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => commit(c.id)} onKeyDown={(e) => { if (e.key === 'Enter') commit(c.id); if (e.key === 'Escape') setEditing(null) }} />
              ) : (
                <button type="button" className="cx-chat" data-testid="conv-open" aria-current={c.id === activeConv ? 'true' : undefined} title={c.summary ? `${c.title} — ${c.summary}` : c.title} onClick={() => onPickConv?.(c.id)}>{c.title}{c.summary ? <small className="cx-sum">{c.summary}</small> : null}</button>
              )}
              <button type="button" className="cx-conv-act" aria-label="Rename chat" data-testid="conv-rename" onClick={() => { setDraft(c.title); setEditing(c.id) }}>✎</button>
              <button type="button" className="cx-conv-act" aria-label="Delete chat" data-testid="conv-delete" onClick={() => del(c.id)}>✕</button>
            </div>
          ))}
        </div>
      ))}
      {old.length ? <div><div className="cx-grp">Earlier questions</div>{old.map((r) => <button key={r.key} type="button" className="cx-chat" data-testid="past-question" title={r.question} onClick={r.open}>{r.badge ? `${r.badge} ` : ''}{r.question}</button>)}</div> : null}
    </div>
  )
}
