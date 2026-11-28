import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { ActivityEvent, ActivityKind, CardActivitySummary, CombinedActivityQuery } from '../../../../../shared/card-activity'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { ALL_ACTIVITY_KINDS, CardActivityCombinedBar } from './CardActivityCombinedBar'
import { describeActivityEvent } from './CardActivityRow'
import { CardActivityList } from './CardActivityList'
import { PagedRows } from '../../PagedRows'

function downloadBlob(content: string, filename: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Every card's activity log: One card view or Combined view across levels, cards, and date ranges with JSONL/CSV export. */
export function CardActivityPage(): React.JSX.Element {
  const [mode, setMode] = useState<'one' | 'combined'>('one')
  const [cards, setCards] = useState<CardActivitySummary[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [selectedCards, setSelectedCards] = useState<string[]>([])
  const [levels, setLevels] = useState<Array<CardLevelId | 'app'>>([])
  const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [kinds, setKinds] = useState<ActivityKind[]>([])
  const [errorsOnly, setErrorsOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [following, setFollowing] = useState(true)
  const [day, setDay] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const api = window.api?.collections

  useEffect(() => {
    void api?.activityCards?.().then((r) => {
      if (r.ok) { setCards(r.value); setSel((s) => s ?? r.value[0]?.cardId ?? null) } else setErr(r.error)
    })
  }, [api])

  const effectiveKinds = useMemo<ActivityKind[]>(() => {
    if (errorsOnly) return ['error']
    return kinds
  }, [errorsOnly, kinds])

  const combinedQuery = useCallback((): CombinedActivityQuery => ({
    ...(selectedCards.length ? { cardIds: selectedCards } : {}),
    ...(levels.length ? { levels } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(effectiveKinds.length ? { kinds: effectiveKinds } : {}),
    limit: 1000
  }), [selectedCards, levels, from, to, effectiveKinds])

  const load = useCallback(async (): Promise<void> => {
    if (mode === 'combined') {
      if (typeof api?.activityCombined !== 'function') return
      const r = await api.activityCombined(combinedQuery())
      if (r.ok) setEvents(r.value); else setErr(r.error)
      return
    }
    if (!sel || typeof api?.activityRead !== 'function') return
    const r = await api.activityRead({
      cardId: sel,
      ...(day ? { day } : {}),
      ...(effectiveKinds.length ? { kinds: effectiveKinds } : {}),
      limit: 1000
    })
    if (r.ok) setEvents(r.value); else setErr(r.error)
  }, [api, mode, sel, day, effectiveKinds, combinedQuery])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (!following) return
    const id = setInterval(() => { void load() }, 3000)
    return () => clearInterval(id)
  }, [following, load])

  const handleExport = async (fmt: 'jsonl' | 'csv'): Promise<void> => {
    if (typeof api?.activityExport !== 'function') return
    const r = await api.activityExport(combinedQuery(), fmt)
    if (r.ok) downloadBlob(r.value, `card-activity.${fmt}`, fmt === 'csv' ? 'text/csv;charset=utf-8' : 'application/x-ndjson')
    else setErr(r.error)
  }

  const toggle = <T,>(setter: React.Dispatch<React.SetStateAction<T[]>>, item: T): void =>
    setter((cur) => (cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item]))
  const current = cards.find((c) => c.cardId === sel)

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = errorsOnly
      ? events.filter((e) => e.kind === 'error' || e.outcome === 'error' || !!e.error)
      : events
    if (!q) return base
    return base.filter((e) => {
      const hay = `${e.cardId} ${e.level} ${e.kind} ${e.source?.method ?? ''} ${describeActivityEvent(e)}`.toLowerCase()
      return hay.includes(q)
    })
  }, [events, errorsOnly, search])

  return (
    <div data-testid="card-activity-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
      <header className="page-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" /></svg>
        </span>
        <div style={{ flex: '1 1 240px', minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>Card Activity</h1>
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>Everything done on each card — clicks, cursor stops, keys, edits (never what was typed), opening and leaving, agent calls, errors. Kept 30 days.</p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            data-testid="follow-toggle"
            onClick={() => setFollowing((f) => !f)}
            className={['u-ghost', (following ? 'u-bdc-ok' : '')].filter(Boolean).join(' ')}
          >
            {following ? '● Live' : 'Paused'}
          </button>
          <button type="button" data-testid="mode-one" onClick={() => setMode('one')} className={['u-ghost', (mode === 'one' ? 'u-bdc-accent' : '')].filter(Boolean).join(' ')}>One card</button>
          <button type="button" data-testid="mode-combined" onClick={() => setMode('combined')} className={['u-ghost', (mode === 'combined' ? 'u-bdc-accent' : '')].filter(Boolean).join(' ')}>Combined</button>
        </div>
      </header>
      {err ? <div role="alert" className="u-bad">{err}</div> : null}
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: mode === 'one' ? 'minmax(220px, 300px) minmax(0, 1fr)' : 'minmax(0, 1fr)' }}>
        {mode === 'one' ? (
          <section className="u-card" style={{ alignContent: 'start' }} data-testid="activity-cards">
            <strong>Cards ({cards.length})</strong>
            {cards.map((c) => (
              <button key={c.cardId} type="button" data-testid={`activity-card-${c.cardId}`} onClick={() => setSel(c.cardId)} className={['u-ghost', (c.cardId === sel ? 'u-bdc-accent' : '')].filter(Boolean).join(' ')} style={{ textAlign: 'left' }}>
                <div style={{ overflowWrap: 'anywhere' }}>{c.cardId}</div>
                <div className="u-muted" style={{ fontSize: 11 }}>{c.events} events · {c.days.length} day(s)</div>
              </button>
            ))}
          </section>
        ) : null}
        <section className="u-card" style={{ alignContent: 'start', gap: 10 }}>
          {mode === 'combined' ? (
            <CardActivityCombinedBar cards={cards} selectedCards={selectedCards} levels={levels} from={from} to={to} onToggleCard={(id) => toggle(setSelectedCards, id)} onToggleLevel={(lv) => toggle(setLevels, lv)} onFrom={setFrom} onTo={setTo} onExport={(f) => void handleExport(f)} />
          ) : null}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {mode === 'one' ? (
              <>
                <strong style={{ marginRight: 8 }}>{current?.cardId ?? 'No card yet'}</strong>
                <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} className="u-input" style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}>
                  <option value="">All days</option>
                  {current?.days.slice().reverse().map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </>
            ) : null}
            <button
              type="button"
              data-testid="errors-only-btn"
              onClick={() => setErrorsOnly((v) => !v)}
              className={['u-ghost', (errorsOnly ? 'u-bdc-bad' : ''), (errorsOnly ? 'u-bad' : '')].filter(Boolean).join(' ')} style={{ padding: '3px 9px', fontSize: 11 }}
            >
              Errors only
            </button>
            <input
              aria-label="Search activity"
              data-testid="activity-search"
              placeholder="Search method, card, detail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="u-input" style={{ width: 220, padding: '4px 8px', fontSize: 12 }}
            />
            {ALL_ACTIVITY_KINDS.map(([k, label]) => (
              <button key={k} type="button" data-testid={`kind-${k}`} onClick={() => toggle(setKinds, k)} className={['u-ghost', (kinds.includes(k) ? 'u-bdc-accent' : '')].filter(Boolean).join(' ')} style={{ padding: '3px 8px', fontSize: 11 }}>{label}</button>
            ))}
          </div>
          <div data-testid="activity-events" style={{ display: 'grid', gap: 4 }}>
            <PagedRows items={filteredEvents} pageSize={100} pageSizes={[25, 50, 100]} from="first" renderPage={(pageEvents) => <CardActivityList events={pageEvents} />} />
          </div>
        </section>
      </div>
    </div>
  )
}
