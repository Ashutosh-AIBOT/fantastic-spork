import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { ActivityEvent } from '../../../../../shared/card-activity'
import type { CardLevelId } from '../../../../../shared/card-levels'
import { SCOPE_TABLE } from '../../../../../shared/card-scope'
import { CardActivityList } from '../person/CardActivityList'
import { card, muted, primary } from '../person/ui'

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
  if (!child) return <div style={{ padding: 22, color: muted }}>Pick a card from this card&apos;s scope.</div>
  const scope = SCOPE_TABLE[child.level]
  return (
    <div data-testid="child-card-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <section style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 30 }} aria-hidden>{child.icon}</span>
          <span style={{ display: 'grid' }}>
            <strong style={{ fontSize: 20 }}>{child.name}</strong>
            <span style={{ color: muted, fontSize: 12.5 }}>{child.level} · {scope.card}{scope.children ? ` · holds ${scope.children.toLowerCase()}` : ''}{child.subtitle ? ` · ${child.subtitle}` : ''}</span>
          </span>
        </span>
        <button type="button" style={primary} data-testid="child-open-card" onClick={child.open}>Open this card ↗</button>
      </section>
      <section style={card}>
        <strong>Recent activity on {child.name}</strong>
        <CardActivityList events={events} />
      </section>
    </div>
  )
}
