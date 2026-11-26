import React, { useEffect, useState } from 'react'
import type { PendingApproval } from '../../../../../shared/card-control'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { approvalBelongsTo } from '../../../lib/cards/card-permissions'
import { AgentApprovalsPage } from '../person/AgentApprovalsPage'
import { CardLogsPage } from './CardLogsPage'
import { CardSchedulesPage } from './CardSchedulesPage'
import { CardMcpPage } from './CardMcpPage'
import { CardKeysPage } from './CardKeysPage'
import { ChildCardPage } from './ChildCardPage'
import type { SidebarGroup, SidebarRowItem } from '../../cards/LevelCardSidebar'

/** The tabs every L1–L11 card has (P13); L12 has Logs. The same ids on every level so one page serves all. */
export const COMMON_TABS = { permissions: 'card-permissions', schedules: 'card-schedules', logs: 'card-logs', mcp: 'card-mcp', keys: 'card-keys', child: 'card-child' } as const
const ALL = new Set<string>(Object.values(COMMON_TABS))
export const isCommonTab = (tab: string | null | undefined): tab is (typeof COMMON_TABS)[keyof typeof COMMON_TABS] => Boolean(tab && ALL.has(tab))

/** Pending requests in the scope of the card on screen (refreshed every 10 s): the Permissions badge. */
export function usePendingInScope(): number {
  const ctx = useCurrentCard((s) => s.ctx)
  const [pending, setPending] = useState<PendingApproval[]>([])
  useEffect(() => {
    const fn = window.api?.collections?.cardControlApprovals
    if (typeof fn !== 'function') return
    let live = true
    const load = (): void => { void fn().then((r) => { if (live && r.ok) setPending(r.value.pending) }).catch(() => undefined) }
    load()
    const t = setInterval(load, 10_000)
    return () => { live = false; clearInterval(t) }
  }, [])
  return pending.filter((a) => approvalBelongsTo(ctx, a)).length
}

/** START rows every card gets after About (Permissions with its count, Schedules & checks). */
export function commonStartRows(activeTab: string | null | undefined, setTab: (t: string) => void, pending: number, prefix: string): SidebarRowItem[] {
  return [
    { id: COMMON_TABS.permissions, icon: '🛂', label: 'Permissions', badge: pending > 0 ? pending : undefined, badgeTone: 'alert', active: activeTab === COMMON_TABS.permissions, testId: `${prefix}-row-permissions`, onClick: () => setTab(COMMON_TABS.permissions) },
    { id: COMMON_TABS.schedules, icon: '⏰', label: 'Schedules & checks', active: activeTab === COMMON_TABS.schedules, testId: `${prefix}-row-schedules`, onClick: () => setTab(COMMON_TABS.schedules) }
  ]
}

/**
 * Adds the common rows to a level's sidebar without changing its look: Permissions and Schedules & checks
 * go into START right after About (or at its end), KEYS & ACCESS comes next to last, and LOGS is always the last group.
 */
export function withCommonRows(groups: SidebarGroup[], activeTab: string | null | undefined, setTab: (t: string) => void, pending: number, prefix: string): SidebarGroup[] {
  const extra = commonStartRows(activeTab, setTab, pending, prefix)
  const out = groups.map((g) => {
    if (g.id !== 'start') return g
    const at = g.items.findIndex((i) => i.id === 'about')
    const items = [...g.items]
    items.splice(at === -1 ? items.length : at + 1, 0, ...extra)
    return { ...g, items }
  })
  out.push({ id: 'keys', title: 'Keys & access', items: [{ id: COMMON_TABS.keys, icon: '🔑', label: 'Keys & access', active: activeTab === COMMON_TABS.keys, testId: `${prefix}-row-keys`, onClick: () => setTab(COMMON_TABS.keys) }] })
  out.push({ id: 'logs', title: 'Logs', items: [{ id: COMMON_TABS.logs, icon: '📜', label: 'Card logs', active: activeTab === COMMON_TABS.logs, testId: `${prefix}-row-logs`, onClick: () => setTab(COMMON_TABS.logs) }] })
  return out
}

/** The page of a common tab for the card on screen. */
export function CardCommonPage({ tab }: { tab: string }): React.JSX.Element | null {
  const ctx = useCurrentCard((s) => s.ctx)
  if (tab === COMMON_TABS.logs) return <CardLogsPage ctx={ctx} />
  if (tab === COMMON_TABS.mcp) return <CardMcpPage ctx={ctx} />
  if (tab === COMMON_TABS.keys) return <CardKeysPage ctx={ctx} />
  if (tab === COMMON_TABS.child) return <ChildCardPage />
  if (tab === COMMON_TABS.schedules) return <CardSchedulesPage ctx={ctx} />
  if (tab === COMMON_TABS.permissions) {
    return (
      <div style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%' }} data-testid="card-permissions-page">
        <AgentApprovalsPage
          belongs={(a) => approvalBelongsTo(ctx, a)}
          title={`🛂 Permissions · ${ctx.label}`}
          intro="Everything waiting for your yes or no in this card's scope: deletes, agent actions that change or remove things, and other requests. Nothing here runs until you approve it; a rejected request never runs."
        />
      </div>
    )
  }
  return null
}
