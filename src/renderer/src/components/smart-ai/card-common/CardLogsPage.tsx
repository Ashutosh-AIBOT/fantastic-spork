import React, { useCallback, useEffect, useState } from 'react'
import type { ActivityEvent } from '../../../../../shared/card-activity'
import type { CardContext } from '../../../lib/activity/capture'
import { CardActivityList } from '../person/CardActivityList'
import { card, ghost, muted } from '../person/ui'

/**
 * LOGS of one card (P13): its own log, or with "Include children" every card below it (read by hierarchy path,
 * so a sibling's or a parent's events never appear). Refreshes every 5 s while following.
 */
export function CardLogsPage({ ctx }: { ctx: CardContext }): React.JSX.Element {
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [children, setChildren] = useState(false)
  const [errorsOnly, setErrorsOnly] = useState(false)
  const [following, setFollowing] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const api = window.api?.collections

  const load = useCallback(async (): Promise<void> => {
    if (ctx.cardId === 'app') { setEvents([]); return }
    const kinds = errorsOnly ? (['error'] as const) : undefined
    const r = children && ctx.path?.length
      ? await api?.activityCombined?.({ scope: ctx.path.map((p) => ({ level: p.level, id: p.id })), kinds: kinds ? [...kinds] : undefined, limit: 2000 })
      : await api?.activityRead?.({ cardId: ctx.cardId, kinds: kinds ? [...kinds] : undefined, limit: 2000 })
    if (!r) return
    if (r.ok) { setEvents(r.value); setErr(null) } else setErr(r.error)
  }, [api, ctx.cardId, ctx.path, children, errorsOnly])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    if (!following) return
    const t = setInterval(() => { void load() }, 5000)
    return () => clearInterval(t)
  }, [following, load])

  return (
    <div data-testid="card-logs-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <header>
        <h1 style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>📜 Logs · {ctx.label}</h1>
        <p style={{ margin: '4px 0 0', color: muted }}>Everything done on this card, newest first: the real time, where it happened, what was done, by which method, and any error. Only this card{children ? ' and the cards inside it' : ''}; never another card.</p>
      </header>
      <section style={{ ...card, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
          <input type="checkbox" data-testid="logs-include-children" checked={children} disabled={!ctx.path?.length} onChange={(e) => setChildren(e.target.checked)} /> Include the cards inside it
        </label>
        <button type="button" data-testid="logs-errors-only" style={{ ...ghost, borderColor: errorsOnly ? 'color-mix(in srgb, var(--danger) 80%, transparent)' : undefined, color: errorsOnly ? 'var(--danger)' : undefined }} onClick={() => setErrorsOnly((v) => !v)}>Errors only</button>
        <button type="button" data-testid="logs-follow" style={ghost} onClick={() => setFollowing((f) => !f)}>{following ? '⏸ Pause' : '▶ Follow'}</button>
        <span style={{ color: muted, fontSize: 12 }}>{events.length} event(s)</span>
      </section>
      {err ? <div role="alert" style={{ color: 'var(--danger)' }}>{err}</div> : null}
      <section data-testid="card-logs-events" style={{ display: 'grid', gap: 4 }}>
        <CardActivityList events={events} />
      </section>
    </div>
  )
}
