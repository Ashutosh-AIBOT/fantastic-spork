import React, { useCallback, useEffect, useState } from 'react'
import type { ActivityEvent, ActivityKind, CardActivitySummary } from '../../../../../shared/card-activity'
import { card, ghost, input, muted } from './ui'

const KINDS: ReadonlyArray<[ActivityKind, string]> = [['click', 'Clicks'], ['dblclick', 'Double-clicks'], ['contextmenu', 'Right-clicks'], ['dwell', 'Cursor stops'], ['key', 'Keys'], ['edit', 'Edits'], ['open', 'Opened'], ['close', 'Left'], ['agent', 'Agent'], ['log', 'Log']]
const time = (t: number): string => new Date(t).toLocaleTimeString()
const what = (e: ActivityEvent): string => {
  const tg = e.target
  const name = tg?.label || tg?.text || tg?.testId || tg?.tag || ''
  if (e.kind === 'key') return `${e.key}${name ? ` on ${name}` : ''}`
  if (e.detail) return e.detail
  return name + (e.x !== undefined ? ` @ ${e.x},${e.y}` : '')
}

/** Every card's activity log: pick a card, filter by kind and day. */
export function CardActivityPage(): React.JSX.Element {
  const [cards, setCards] = useState<CardActivitySummary[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [kinds, setKinds] = useState<ActivityKind[]>([])
  const [day, setDay] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const api = window.api?.collections

  useEffect(() => {
    void api?.activityCards?.().then((r) => { if (r.ok) { setCards(r.value); setSel((s) => s ?? r.value[0]?.cardId ?? null) } else setErr(r.error) })
  }, [api])
  const load = useCallback(async (): Promise<void> => {
    if (!sel || typeof api?.activityRead !== 'function') return
    const r = await api.activityRead({ cardId: sel, ...(day ? { day } : {}), ...(kinds.length ? { kinds } : {}), limit: 1000 })
    if (r.ok) setEvents(r.value); else setErr(r.error)
  }, [api, sel, day, kinds])
  useEffect(() => { void load() }, [load])

  const toggle = (k: ActivityKind): void => setKinds((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))
  const current = cards.find((c) => c.cardId === sel)
  return (
    <div data-testid="card-activity-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header>
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800 }}>🧾 Card Activity</h1>
        <p style={{ margin: '4px 0 0', color: muted }}>Everything done on each card — clicks, cursor stops, keys, edits (never what was typed), opening and leaving, agent calls. Kept 30 days.</p>
      </header>
      {err ? <div role="alert" style={{ color: '#fca5a5' }}>{err}</div> : null}
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'minmax(220px, 300px) minmax(0, 1fr)' }}>
        <section style={{ ...card, alignContent: 'start' }} data-testid="activity-cards">
          <strong>Cards ({cards.length})</strong>
          {cards.map((c) => (
            <button key={c.cardId} type="button" data-testid={`activity-card-${c.cardId}`} onClick={() => setSel(c.cardId)} style={{ ...ghost, textAlign: 'left', borderColor: c.cardId === sel ? 'rgba(167,139,250,.6)' : undefined }}>
              <div style={{ overflowWrap: 'anywhere' }}>{c.cardId}</div>
              <div style={{ color: muted, fontSize: 11 }}>{c.events} events · {c.days.length} day(s)</div>
            </button>
          ))}
        </section>
        <section style={{ ...card, alignContent: 'start' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <strong style={{ marginRight: 8 }}>{current?.cardId ?? 'No card yet'}</strong>
            <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} style={{ ...input, width: 'auto', padding: '4px 8px', fontSize: 12 }}>
              <option value="">All days</option>
              {current?.days.slice().reverse().map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            {KINDS.map(([k, label]) => <button key={k} type="button" data-testid={`kind-${k}`} onClick={() => toggle(k)} style={{ ...ghost, padding: '3px 8px', fontSize: 11, borderColor: kinds.includes(k) ? 'rgba(167,139,250,.7)' : undefined }}>{label}</button>)}
          </div>
          <div data-testid="activity-events" style={{ display: 'grid', gap: 2, fontSize: 12.5, fontFamily: 'ui-monospace, monospace' }}>
            {events.length === 0 ? <span style={{ color: muted, fontFamily: 'inherit' }}>Nothing recorded for this filter.</span> : null}
            {events.slice().reverse().map((e, i) => (
              <div key={`${e.t}-${i}`} style={{ display: 'grid', gridTemplateColumns: '80px 90px minmax(0, 1fr)', gap: 8 }}>
                <span style={{ color: muted }}>{time(e.t)}</span><span>{e.kind}</span><span style={{ overflowWrap: 'anywhere' }}>{what(e)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
