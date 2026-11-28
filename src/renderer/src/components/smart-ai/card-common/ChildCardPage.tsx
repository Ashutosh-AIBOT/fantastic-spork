import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { ActivityEvent } from '../../../../../shared/card-activity'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { SCOPE_TABLE } from '../../../../../shared/card-scope'
import { CardActivityList } from '../person/CardActivityList'
import { card, primary } from '../person/ui'

/** A child shown inside its parent card (P13): what it is, and how to open it as its own card. */
export interface ChildPreview {
  /** The child's own card id (its log is kept under it). */
  cardId: string
  level: CardLevelId
  name: string
  icon: string
  subtitle?: string
  /** Moves the top bar to the child: the only place inside a card that does. */
  open: () => void
}

export const CHILD_TAB = 'card-child'

/** P17 health of a child card from its own recent log: when it was last active and how many of those events were errors. */
export function childHealth(events: readonly ActivityEvent[], now = Date.now()): { lastAt: number | null; idleDays: number | null; errors: number; state: 'error' | 'idle' | 'ok' | 'new' } {
  const lastAt = events.reduce<number | null>((m, e) => (m === null || e.t > m ? e.t : m), null)
  const errors = events.filter((e) => e.kind === 'error' || e.outcome === 'error').length
  const idleDays = lastAt === null ? null : Math.floor((now - lastAt) / 86_400_000)
  return { lastAt, idleDays, errors, state: lastAt === null ? 'new' : errors > 0 ? 'error' : (idleDays ?? 0) > 7 ? 'idle' : 'ok' }
}
const HEALTH_TEXT = { error: ['needs a look', 'var(--danger)'], idle: ['quiet for a while', 'var(--warning)'], ok: ['active', 'var(--success)'], new: ['nothing logged yet', 'var(--text-muted)'] } as const
export const useChildPreview = create<{ child: ChildPreview | null; show: (c: ChildPreview) => void }>((set) => ({ child: null, show: (child) => set({ child }) }))

/** The click of an OUR SCOPE row: show the child inside this card (never moves the top bar). */
export const previewChild = (setTab: (t: string) => void, child: ChildPreview) => (): void => { useChildPreview.getState().show(child); setTab(CHILD_TAB) }

export function ChildCardPage(): React.JSX.Element {
  const child = useChildPreview((s) => s.child)
  const [events, setEvents] = useState<ActivityEvent[]>([])
  useEffect(() => {
    if (!child) return
    let live = true
    void window.api?.collections?.activityRead?.({ cardId: child.cardId, limit: 50 }).then((r) => { if (live && r?.ok) setEvents(r.value) }).catch(() => undefined)
    return () => { live = false }
  }, [child])
  if (!child) return <div className="u-muted" style={{ padding: 22 }}>Pick a card from this card&apos;s scope.</div>
  const scope = SCOPE_TABLE[child.level]
  const health = childHealth(events)
  return (
    <div data-testid="child-card-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <section style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 30 }} aria-hidden>{child.icon}</span>
          <span style={{ display: 'grid' }}>
            <strong style={{ fontSize: 20 }}>{child.name}</strong>
            <span className="u-muted" style={{ fontSize: 12.5 }}>{child.level} · {scope.card}{scope.children ? ` · holds ${scope.children.toLowerCase()}` : ''}{child.subtitle ? ` · ${child.subtitle}` : ''}</span>
          </span>
        </span>
        <button type="button" style={primary} data-testid="child-open-card" onClick={child.open}>Open this card ↗</button>
      </section>
      <section style={{ ...card, display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13 }} data-testid="child-health">
        <span className="u-dyn-fg" style={{ '--dyn-fg': HEALTH_TEXT[health.state][1], fontWeight: 700 }}>● {HEALTH_TEXT[health.state][0]}</span>
        <span className="u-muted">last activity: {health.lastAt ? new Date(health.lastAt).toLocaleString() : '—'}{health.idleDays ? ` (${health.idleDays} day(s) ago)` : ''}</span>
        <span className={[(health.errors ? 'u-bad' : 'u-muted')].filter(Boolean).join(' ')}>{health.errors} error(s) in its recent log</span>
      </section>
      <section style={card}>
        <strong>Recent activity on {child.name}</strong>
        <CardActivityList events={events} />
      </section>
    </div>
  )
}
