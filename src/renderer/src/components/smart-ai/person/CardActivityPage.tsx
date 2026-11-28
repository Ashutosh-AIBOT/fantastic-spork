import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { ActivityEvent, ActivityKind, CardActivitySummary, CombinedActivityQuery } from '../../../../../shared/card-activity'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { ALL_ACTIVITY_KINDS, CardActivityCombinedBar } from './CardActivityCombinedBar'
import { describeActivityEvent } from './CardActivityRow'
import { CardActivityList } from './CardActivityList'
import { card, ghost, input, muted } from './ui'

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
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800 }}>🧾 Card Activity</h1>
          <p style={{ margin: '4px 0 0', color: muted }}>Everything done on each card — clicks, cursor stops, keys, edits (never what was typed), opening and leaving, agent calls, errors. Kept 30 days.</p>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            data-testid="follow-toggle"
            onClick={() => setFollowing((f) => !f)}
            style={{ ...ghost, borderColor: following ? 'color-mix(in srgb, var(--success) 60%, transparent)' : undefined }}
          >
            {following ? '● Live' : 'Paused'}
          </button>
          <button type="button" data-testid="mode-one" onClick={() => setMode('one')} style={{ ...ghost, borderColor: mode === 'one' ? 'color-mix(in srgb, var(--accent) 70%, transparent)' : undefined }}>One card</button>
          <button type="button" data-testid="mode-combined" onClick={() => setMode('combined')} style={{ ...ghost, borderColor: mode === 'combined' ? 'color-mix(in srgb, var(--accent) 70%, transparent)' : undefined }}>Combined</button>
        </div>
      </header>
      {err ? <div role="alert" style={{ color: 'var(--danger)' }}>{err}</div> : null}
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: mode === 'one' ? 'minmax(220px, 300px) minmax(0, 1fr)' : 'minmax(0, 1fr)' }}>
        {mode === 'one' ? (
          <section style={{ ...card, alignContent: 'start' }} data-testid="activity-cards">
            <strong>Cards ({cards.length})</strong>
            {cards.map((c) => (
              <button key={c.cardId} type="button" data-testid={`activity-card-${c.cardId}`} onClick={() => setSel(c.cardId)} style={{ ...ghost, textAlign: 'left', borderColor: c.cardId === sel ? 'color-mix(in srgb, var(--accent) 60%, transparent)' : undefined }}>
                <div style={{ overflowWrap: 'anywhere' }}>{c.cardId}</div>
                <div style={{ color: muted, fontSize: 11 }}>{c.events} events · {c.days.length} day(s)</div>
              </button>
            ))}
          </section>
        ) : null}
        <section style={{ ...card, alignContent: 'start', gap: 10 }}>
          {mode === 'combined' ? (
            <CardActivityCombinedBar cards={cards} selectedCards={selectedCards} levels={levels} from={from} to={to} onToggleCard={(id) => toggle(setSelectedCards, id)} onToggleLevel={(lv) => toggle(setLevels, lv)} onFrom={setFrom} onTo={setTo} onExport={(f) => void handleExport(f)} />
          ) : null}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {mode === 'one' ? (
              <>
                <strong style={{ marginRight: 8 }}>{current?.cardId ?? 'No card yet'}</strong>
                <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} style={{ ...input, width: 'auto', padding: '4px 8px', fontSize: 12 }}>
                  <option value="">All days</option>
                  {current?.days.slice().reverse().map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </>
            ) : null}
            <button
              type="button"
              data-testid="errors-only-btn"
              onClick={() => setErrorsOnly((v) => !v)}
              style={{ ...ghost, padding: '3px 9px', fontSize: 11, borderColor: errorsOnly ? 'color-mix(in srgb, var(--danger) 80%, transparent)' : undefined, color: errorsOnly ? 'var(--danger)' : undefined }}
            >
              Errors only
            </button>
            <input
              aria-label="Search activity"
              data-testid="activity-search"
              placeholder="Search method, card, detail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...input, width: 220, padding: '4px 8px', fontSize: 12 }}
            />
            {ALL_ACTIVITY_KINDS.map(([k, label]) => (
              <button key={k} type="button" data-testid={`kind-${k}`} onClick={() => toggle(setKinds, k)} style={{ ...ghost, padding: '3px 8px', fontSize: 11, borderColor: kinds.includes(k) ? 'color-mix(in srgb, var(--accent) 70%, transparent)' : undefined }}>{label}</button>
            ))}
          </div>
          <div data-testid="activity-events" style={{ display: 'grid', gap: 4 }}>
            <CardActivityList events={filteredEvents} />
          </div>
        </section>
      </div>
    </div>
  )
}
