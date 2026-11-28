import React, { useEffect, useState } from 'react'
import type { MorningRoutineReport } from '../../../../../shared/laptop-routine'
import { cadenceText, nextRunOf, type UserSchedule } from '../../../../../shared/schedules'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { useCardBadges } from './card-common'

const DASH_TABS = new Set(['dashboard', 'overview', ''])
const localDay = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The next firing among a card's own schedules (and the cards inside it), or null. */
export function nextSchedule(list: readonly UserSchedule[], now = new Date()): { title: string; at: Date; cadence: string } | null {
  let best: { title: string; at: Date; cadence: string } | null = null
  for (const s of list) {
    if (!s.enabled) continue
    const at = nextRunOf(s.cadence, now)
    if (at && (!best || at < best.at)) best = { title: s.title, at, cadence: cadenceText(s.cadence) }
  }
  return best
}

const chip: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 99, border: '1px solid var(--border)', background: 'var(--surface-1)', fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }

/**
 * P17 "Today" strip on every card's Dashboard: next schedule, open requests, errors today (this card and the cards
 * inside it), and on cards that cover the laptop (The Void, Identity, Profile Home) the last morning verdict.
 */
export function CardTodayStrip(): React.JSX.Element | null {
  const ctx = useCurrentCard((s) => s.ctx)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialTab = useSpecialCardUi((s) => s.activeTab)
  const basicTab = useDashboardStore((s) => s.basicActiveTab)
  const onDashboard = specialKind ? DASH_TABS.has(specialTab ?? '') : DASH_TABS.has(basicTab ?? 'dashboard')
  const badges = useCardBadges()
  const [next, setNext] = useState<ReturnType<typeof nextSchedule>>(null)
  const [morning, setMorning] = useState<MorningRoutineReport | null>(null)
  const laptopCard = ctx.level === 'L1' || ctx.level === 'L8' || ctx.level === 'L11'

  useEffect(() => {
    if (!onDashboard || ctx.cardId === 'app') return
    let live = true
    const api = window.api?.collections
    void api?.schedulesList?.({ cardId: ctx.cardId, path: ctx.path?.map((p) => ({ level: p.level, id: p.id, name: p.name })), includeChildren: true }).then((r) => { if (live && r?.ok) setNext(nextSchedule(r.value)) }).catch(() => undefined)
    if (laptopCard) void api?.laptopMorningReport?.().then((r) => { if (live && r?.ok) setMorning(r.value) }).catch(() => undefined)
    return () => { live = false }
  }, [onDashboard, ctx, laptopCard])

  if (!onDashboard || ctx.cardId === 'app') return null
  const today = localDay(new Date())
  return (
    <div data-testid="card-today-strip" aria-label="Today on this card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '8px 22px 0', flex: '0 0 auto' }}>
      <span style={chip}>📅 Today · {ctx.label}</span>
      <span style={chip} data-testid="today-next">⏰ {next ? `${next.title} · ${next.at.toLocaleString([], localDay(next.at) === today ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : 'no schedules'}</span>
      <span style={{ ...chip, ...(badges.pending ? { color: 'var(--danger)', borderColor: 'color-mix(in srgb, var(--danger) 40%, transparent)' } : {}) }} data-testid="today-pending">🛂 {badges.pending ? `${badges.pending} waiting for you` : 'nothing waiting'}</span>
      <span style={{ ...chip, ...(badges.errorsToday ? { color: 'var(--danger)', borderColor: 'color-mix(in srgb, var(--danger) 40%, transparent)' } : {}) }} data-testid="today-errors">⚠ {badges.errorsToday ? `${badges.errorsToday} error(s) today` : 'no errors today'}</span>
      {laptopCard && morning?.verdict ? <span style={{ ...chip, color: morning.verdict.allGood ? 'var(--success)' : 'var(--warning)' }} data-testid="today-morning">🌅 {morning.verdict.headline}</span> : null}
    </div>
  )
}
