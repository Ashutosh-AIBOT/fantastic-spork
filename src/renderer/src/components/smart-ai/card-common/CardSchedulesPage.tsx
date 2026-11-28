import React, { useCallback, useEffect, useState } from 'react'
import { cadenceText, type Cadence, type ScheduleOutcome, type SystemJob, type UserSchedule } from '../../../../../shared/schedules'
import type { CardContext } from '../../../lib/activity/capture'
import { card, ghost, input, muted, primary } from '../person/ui'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const when = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleString() : '—')
const PILL: Record<ScheduleOutcome, [string, string]> = { ok: ['ok', 'var(--success)'], warn: ['needs a look', 'var(--warning)'], error: ['failed', 'var(--danger)'], never: ['not run yet', 'var(--text-muted)'] }

/** System jobs a card shows: laptop jobs on The Void, the person's Identity and Profile Home; all-card jobs everywhere. */
export function systemJobsFor(ctx: Pick<CardContext, 'level'>, jobs: readonly SystemJob[]): SystemJob[] {
  return jobs.filter((j) => j.scope === 'all-cards' || ctx.level === 'L1' || ctx.level === 'L8' || ctx.level === 'L11')
}

function Outcome({ o }: { o: ScheduleOutcome }): React.JSX.Element {
  const [label, color] = PILL[o]
  return <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 8px', borderRadius: 99, border: `1px solid ${color}55`, color }}>{label}</span>
}

function AddForm({ onAdd }: { onAdd: (title: string, cadence: Cadence, note: string) => Promise<string | null> }): React.JSX.Element {
  const [title, setTitle] = useState(''); const [note, setNote] = useState('')
  const [type, setType] = useState<Cadence['type']>('daily'); const [time, setTime] = useState('09:00'); const [day, setDay] = useState(1); const [at, setAt] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const submit = async (): Promise<void> => {
    const cadence: Cadence = type === 'daily' ? { type, time } : type === 'weekly' ? { type, day, time } : { type, at: at ? new Date(at).toISOString() : '' }
    const e = await onAdd(title, cadence, note)
    setErr(e)
    if (!e) { setTitle(''); setNote('') }
  }
  return (
    <div data-testid="schedule-add" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <input aria-label="Schedule name" placeholder="What to do or check" value={title} onChange={(e) => setTitle(e.target.value)} style={{ ...input, width: 220 }} />
      <select aria-label="How often" value={type} onChange={(e) => setType(e.target.value as Cadence['type'])} style={{ ...input, width: 'auto' }}>
        <option value="daily">Every day</option><option value="weekly">Every week</option><option value="once">Once</option>
      </select>
      {type === 'weekly' ? <select aria-label="Day" value={day} onChange={(e) => setDay(Number(e.target.value))} style={{ ...input, width: 'auto' }}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select> : null}
      {type === 'once' ? <input aria-label="Date and time" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} style={{ ...input, width: 'auto' }} /> : <input aria-label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} style={{ ...input, width: 'auto' }} />}
      <input aria-label="Note" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} style={{ ...input, width: 200 }} />
      <button type="button" style={primary} onClick={() => void submit()}>Add</button>
      {err ? <span role="alert" style={{ color: 'var(--danger)', fontSize: 12 }}>{err}</span> : null}
    </div>
  )
}

/** START → Schedules & checks (P13): the person's own schedules for this card, and the jobs the app runs by itself. */
export function CardSchedulesPage({ ctx }: { ctx: CardContext }): React.JSX.Element {
  const [tab, setTab] = useState<'user' | 'system'>('user')
  const [mine, setMine] = useState<UserSchedule[]>([]); const [jobs, setJobs] = useState<SystemJob[]>([])
  const [children, setChildren] = useState(false); const [err, setErr] = useState<string | null>(null)
  const api = window.api?.collections
  const path = ctx.path?.map((p) => ({ level: p.level, id: p.id, name: p.name }))

  const load = useCallback(async (): Promise<void> => {
    const [u, s] = await Promise.all([api?.schedulesList?.({ cardId: ctx.cardId, path, includeChildren: children }), api?.schedulesSystem?.()])
    if (u?.ok) setMine(u.value); else if (u) setErr(u.error)
    if (s?.ok) setJobs(s.value)
  }, [api, ctx.cardId, children])
  useEffect(() => { void load() }, [load])

  const add = async (title: string, cadence: Cadence, note: string): Promise<string | null> => {
    const r = await api?.schedulesAdd?.({ cardId: ctx.cardId, cardPath: path, title, note, cadence })
    if (!r) return 'Not available.'
    if (!r.ok) return r.error
    await load(); return null
  }
  const setEnabled = async (s: UserSchedule, enabled: boolean): Promise<void> => { const r = await api?.schedulesSetEnabled?.({ cardId: s.cardId, id: s.id, enabled }); if (r && !r.ok) setErr(r.error); await load() }
  const remove = async (s: UserSchedule): Promise<void> => {
    if (!window.confirm(`Delete the schedule "${s.title}"?`)) return
    const r = await api?.schedulesRemove?.({ cardId: s.cardId, id: s.id }); if (r && !r.ok) setErr(r.error); await load()
  }
  const shownJobs = systemJobsFor(ctx, jobs)

  return (
    <div data-testid="card-schedules-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <header>
        <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>⏰ Schedules &amp; checks · {ctx.label}</h1>
        <p style={{ margin: '4px 0 0', color: muted }}>Your own reminders and checks for this card, and the jobs the app runs by itself that touch it.</p>
      </header>
      <div role="tablist" style={{ display: 'flex', gap: 6 }}>
        {(['user', 'system'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} data-testid={`schedules-tab-${t}`} style={{ ...ghost, borderColor: tab === t ? 'color-mix(in srgb, var(--accent) 80%, transparent)' : undefined }} onClick={() => setTab(t)}>
            {t === 'user' ? `For you (${mine.length})` : `System (${shownJobs.length})`}
          </button>
        ))}
      </div>
      {err ? <div role="alert" style={{ color: 'var(--danger)' }}>{err}</div> : null}
      {tab === 'user' ? (
        <section style={card}>
          <AddForm onAdd={add} />
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: muted }}>
            <input type="checkbox" checked={children} disabled={!path?.length} onChange={(e) => setChildren(e.target.checked)} /> Include the cards inside it
          </label>
          {mine.length === 0 ? <span style={{ color: muted }}>No schedules on this card yet.</span> : null}
          {mine.map((s) => (
            <div key={s.id} data-testid={`user-schedule-${s.id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', opacity: s.enabled ? 1 : 0.6 }}>
              <span><strong>{s.title}</strong> <span style={{ color: muted }}>· {cadenceText(s.cadence)}{s.cardId !== ctx.cardId ? ` · on ${s.cardPath?.at(-1)?.name ?? s.cardId}` : ''}{s.note ? ` · ${s.note}` : ''}</span></span>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: muted }}>
                last: {when(s.lastFiredAt)}
                {s.cardId === ctx.cardId ? <>
                  <button type="button" style={ghost} onClick={() => void setEnabled(s, !s.enabled)}>{s.enabled ? 'Pause' : 'Resume'}</button>
                  <button type="button" style={ghost} onClick={() => void remove(s)}>Delete</button>
                </> : null}
              </span>
            </div>
          ))}
        </section>
      ) : (
        <section style={card} data-testid="system-jobs">
          {shownJobs.map((j) => (
            <div key={j.id} data-testid={`system-job-${j.id}`} style={{ display: 'grid', gap: 2, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><strong>{j.title}</strong><Outcome o={j.lastOutcome} /></span>
              <span style={{ color: muted, fontSize: 12 }}>{j.cadenceText} · next: {when(j.nextRun)} · last: {when(j.lastRun)}{j.detail ? ` · ${j.detail}` : ''}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
