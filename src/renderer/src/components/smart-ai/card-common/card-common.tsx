import React, { useEffect, useState } from 'react'
import type { PendingApproval } from '../../../../../shared/card-control'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { approvalBelongsTo } from '../../../lib/cards/card-permissions'
import { AgentApprovalsPage } from '../person/AgentApprovalsPage'
import { CardLogsPage } from './CardLogsPage'
import { CardSchedulesPage, systemJobsFor } from './CardSchedulesPage'
import { CardMcpPage } from './CardMcpPage'
import { ComputerUseHubPage } from '../pages/ComputerUseHubPage'
import { CardKeysPage } from './CardKeysPage'
import { ChildCardPage } from './ChildCardPage'
import { XomniStatsPage } from '../stats/XomniStatsPage'
import { AgentLanePage } from '../lane/AgentLanePage'
import { ReportWorkPage } from '../report/ReportWorkPage'
import { ReportGoalsPage } from '../report/ReportGoalsPage'
import { ReportFeedPage } from '../report/ReportFeedPage'
import { WorkspaceHomePage, WorkspaceItemPage } from '../report/WorkspacePages'
import { WorkspaceSkillsPage } from '../report/WorkspaceSkillsPage'
import { WorkspaceIssuesPage } from '../report/WorkspaceIssuesPage'
import { WorkspaceFilesPage } from '../report/WorkspaceFilesPage'
import { MirrorTodayPage, MirrorHistoryPage } from '../mirror/MirrorPages'
import { GithubSyncPage } from '../sync/GithubSyncPage'
import { DeskPage } from '../desk/DeskPage'
import { DeskHistoryPage } from '../desk/DeskHistoryPage'
import { ScraperControlPage } from '../scraper/ScraperControlPage'
import { ScraperFamilyPage } from '../scraper/ScraperFamilyPage'
import { useWorkspaceRows, type WorkRow } from '../../../lib/workspace/use-workspace'
import { KnowledgePage } from '../../knowledge'
import { ToolboxConnectorsPage, ToolboxListPage } from '../../toolbox'
import type { SidebarGroup, SidebarRowItem } from '../../cards/LevelCardSidebar'

/** The tabs every L1–L11 card has (P13); L12 has Logs. The same ids on every level so one page serves all. */
export const COMMON_TABS = { knowledge: 'card-knowledge', permissions: 'card-permissions', schedules: 'card-schedules', logs: 'card-logs', mcp: 'card-mcp', cuaHub: 'card-cua-hub', tbApis: 'card-toolbox-apis', tbMcp: 'card-toolbox-mcp', tbConnectors: 'card-toolbox-connectors', keys: 'card-keys', child: 'card-child', stats: 'card-xomni-stats', lane: 'card-agent-lane', rWork: 'card-report-work', rGoals: 'card-report-goals', rJobs: 'card-report-jobs', rLeads: 'card-report-leads', wsHome: 'card-workspace', wsSkills: 'card-workspace-skills', wsIssues: 'card-workspace-issues', wsFiles: 'card-workspace-files', scControl: 'card-sc-control', scJobs: 'card-sc-jobs', scCompanies: 'card-sc-companies', scEvents: 'card-sc-events', scLeads: 'card-sc-leads', scNews: 'card-sc-news', scGithub: 'card-sc-github', dNews: 'card-desk-news', dImportant: 'card-desk-important', dCritical: 'card-desk-critical', dHistory: 'card-desk-history', mToday: 'card-mirror-today', mHistory: 'card-mirror-history' } as const
const ALL = new Set<string>(Object.values(COMMON_TABS))
/** A workspace item's own page: `card-ws:<id>`. */
export const WS_PREFIX = 'card-ws:'
export const isCommonTab = (tab: string | null | undefined): boolean => Boolean(tab && (ALL.has(tab) || tab.startsWith(WS_PREFIX)))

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

/** P17: counts shown only when something needs the person: waiting requests, failed jobs, errors logged today. */
export interface CardBadges { pending: number; failedJobs: number; errorsToday: number; /** Xomni Workspace items pinned to this card (own rows in the sidebar). */ workspace?: WorkRow[] }
const NO_BADGES: CardBadges = { pending: 0, failedJobs: 0, errorsToday: 0 }
const asBadges = (b: number | CardBadges): CardBadges => (typeof b === 'number' ? { ...NO_BADGES, pending: b } : b)
const alert = (n: number): Pick<SidebarRowItem, 'badge' | 'badgeTone'> => (n > 0 ? { badge: n, badgeTone: 'alert' } : {})
const localDay = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** All three badges for the card on screen (refreshed every 30 s). */
export function useCardBadges(): CardBadges {
  const ctx = useCurrentCard((s) => s.ctx)
  const pending = usePendingInScope()
  const [rest, setRest] = useState({ failedJobs: 0, errorsToday: 0 })
  useEffect(() => {
    const api = window.api?.collections
    if (!api || ctx.cardId === 'app') { setRest({ failedJobs: 0, errorsToday: 0 }); return }
    let live = true
    const load = (): void => {
      void Promise.all([api.schedulesSystem?.(), api.activityRead?.({ cardId: ctx.cardId, kinds: ['error'], day: localDay(), limit: 999 })]).then(([jobs, errs]) => {
        if (!live) return
        const shown = jobs?.ok ? systemJobsFor(ctx, jobs.value) : []
        setRest({ failedJobs: shown.filter((j) => j.lastOutcome === 'error').length, errorsToday: errs?.ok ? errs.value.length : 0 })
      }).catch(() => undefined)
    }
    load()
    const t = setInterval(load, 30_000)
    return () => { live = false; clearInterval(t) }
  }, [ctx])
  const workspace = useWorkspaceRows()
  return { pending, ...rest, workspace }
}

/** START rows every card gets after About (Knowledge — the 3 summaries and search of this level, Permissions with its count, Schedules & checks with failed jobs). */
export function commonStartRows(activeTab: string | null | undefined, setTab: (t: string) => void, badges: number | CardBadges, prefix: string): SidebarRowItem[] {
  const b = asBadges(badges)
  return [
    { id: COMMON_TABS.knowledge, icon: '📚', label: 'Knowledge', active: activeTab === COMMON_TABS.knowledge, testId: `${prefix}-row-knowledge`, onClick: () => setTab(COMMON_TABS.knowledge) },
    { id: COMMON_TABS.permissions, icon: '🛂', label: 'Permissions', ...alert(b.pending), active: activeTab === COMMON_TABS.permissions, testId: `${prefix}-row-permissions`, onClick: () => setTab(COMMON_TABS.permissions) },
    { id: COMMON_TABS.schedules, icon: '⏰', label: 'Schedules & checks', ...alert(b.failedJobs), active: activeTab === COMMON_TABS.schedules, testId: `${prefix}-row-schedules`, onClick: () => setTab(COMMON_TABS.schedules) }
  ]
}

/**
 * Adds the common rows to a level's sidebar without changing its look: Permissions and Schedules & checks
 * go into START right after About (or at its end), KEYS & ACCESS comes next to last, and LOGS is always the last group.
 */
export function withCommonRows(groups: SidebarGroup[], activeTab: string | null | undefined, setTab: (t: string) => void, badges: number | CardBadges, prefix: string): SidebarGroup[] {
  const extra = commonStartRows(activeTab, setTab, badges, prefix)
  const out = groups.map((g) => {
    if (g.id !== 'start') return g
    const at = g.items.findIndex((i) => i.id === 'about')
    const items = [...g.items]
    items.splice(at === -1 ? items.length : at + 1, 0, ...extra)
    return { ...g, items }
  })
  out.push({ id: 'report-centre', title: '📑 Report Centre', items: REPORT_ROWS.map(([id, icon, label, k]) => ({ id, icon, label, active: activeTab === id, testId: `${prefix}-row-report-${k}`, onClick: () => setTab(id) })) })
  out.push({ id: 'knowledge-desk', title: '🧠 Knowledge Desk', items: DESK_ROWS.map(([id, icon, label, k]) => ({ id, icon, label, active: activeTab === id, testId: `${prefix}-row-desk-${k}`, onClick: () => setTab(id) })) })
  out.push({ id: 'scraper-controller', title: '🕸️ Scraper Controller', items: SCRAPER_ROWS.map(([id, icon, label, k]) => ({ id, icon, label, active: activeTab === id, testId: `${prefix}-row-sc-${k}`, onClick: () => setTab(id) })) })
  out.push({ id: 'xomni-workspace', title: '🧪 Xomni Workspace', items: [{ id: COMMON_TABS.wsHome, icon: '🗂️', label: 'All items', active: activeTab === COMMON_TABS.wsHome, testId: `${prefix}-row-workspace`, onClick: () => setTab(COMMON_TABS.wsHome) }, { id: COMMON_TABS.wsSkills, icon: '🧬', label: 'Skills & Evolution', active: activeTab === COMMON_TABS.wsSkills, testId: `${prefix}-row-ws-skills`, onClick: () => setTab(COMMON_TABS.wsSkills) }, { id: COMMON_TABS.wsIssues, icon: '🩺', label: 'Issues & Improvements', active: activeTab === COMMON_TABS.wsIssues, testId: `${prefix}-row-ws-issues`, onClick: () => setTab(COMMON_TABS.wsIssues) }, { id: COMMON_TABS.wsFiles, icon: '📁', label: 'Agent Files', active: activeTab === COMMON_TABS.wsFiles, testId: `${prefix}-row-ws-files`, onClick: () => setTab(COMMON_TABS.wsFiles) }, ...(asBadges(badges).workspace ?? []).map((w) => ({ id: w.id, icon: w.icon, label: w.title, active: activeTab === w.id, testId: `${prefix}-row-ws-${w.id.slice(8)}`, onClick: () => setTab(w.id) }))] })
  out.push({ id: 'toolbox', title: '🧰 Toolbox', items: [[COMMON_TABS.tbApis, '🔌', 'Free APIs', 'apis'], [COMMON_TABS.tbMcp, '🧩', 'MCP servers', 'mcp'], [COMMON_TABS.tbConnectors, '🐙', 'Connectors', 'connectors']].map(([id, icon, label, k]) => ({ id: id!, icon: icon!, label: label!, active: activeTab === id, testId: `${prefix}-row-toolbox-${k}`, onClick: () => setTab(id!) })) })
  out.push({ id: 'keys', title: 'Keys & access', items: [{ id: COMMON_TABS.keys, icon: '🔑', label: 'Keys & access', active: activeTab === COMMON_TABS.keys, testId: `${prefix}-row-keys`, onClick: () => setTab(COMMON_TABS.keys) }] })
  out.push({ id: 'logs', title: 'Logs', items: [{ id: COMMON_TABS.logs, icon: '📜', label: 'Card logs', ...alert(asBadges(badges).errorsToday), active: activeTab === COMMON_TABS.logs, testId: `${prefix}-row-logs`, onClick: () => setTab(COMMON_TABS.logs) }] })
  out.push({ id: 'orbit-mirror', title: '🪞 Orbit Mirror', pinned: true, items: MIRROR_ROWS.map(([id, icon, label, k]) => ({ id, icon, label, active: activeTab === id, testId: `${prefix}-row-mirror-${k}`, onClick: () => setTab(id) })) })
  return out
}

/** The Report Centre dropdown of every card: what Xomni did, and the goals' progress (Jobs and Leads follow). */
export const REPORT_ROWS: ReadonlyArray<readonly [string, string, string, string]> = [[COMMON_TABS.rWork, '🤖', 'Xomni Work', 'work'], [COMMON_TABS.rGoals, '🎯', 'Goals progress', 'goals'], [COMMON_TABS.rJobs, '💼', 'Best jobs', 'jobs'], [COMMON_TABS.rLeads, '🧲', 'Leads', 'leads']]

/** Orbit Mirror, the last dropdown (pinned under the Toolbox): the analysis of the day and its history. */
export const MIRROR_ROWS: ReadonlyArray<readonly [string, string, string, string]> = [[COMMON_TABS.mToday, '📈', 'Today analysis', 'today'], [COMMON_TABS.mHistory, '🗓️', 'History', 'history']]

/** The Knowledge Desk dropdown: what this profile's agents kept. */
export const DESK_ROWS: ReadonlyArray<readonly [string, string, string, string]> = [[COMMON_TABS.dNews, '📰', 'Today news', 'news'], [COMMON_TABS.dImportant, '⭐', 'Important info', 'important'], [COMMON_TABS.dCritical, '🚨', 'Critical learning', 'critical'], [COMMON_TABS.dHistory, '🗓️', 'History', 'history']]

/** The Scraper Controller dropdown: the Control page first, then one page per family. */
export const SCRAPER_ROWS: ReadonlyArray<readonly [string, string, string, string]> = [[COMMON_TABS.scControl, '🎛️', 'Control', 'control'], [COMMON_TABS.scJobs, '💼', 'Jobs scrapers', 'jobs'], [COMMON_TABS.scCompanies, '🏢', 'Company info', 'companies'], [COMMON_TABS.scEvents, '📅', 'Events info', 'events'], [COMMON_TABS.scLeads, '🧲', 'Leads', 'leads'], [COMMON_TABS.scNews, '📰', 'News & domains', 'news'], [COMMON_TABS.scGithub, '☁️', 'GitHub & cleaning', 'github']]

/** The page of a common tab for the card on screen. */
export function CardCommonPage({ tab }: { tab: string }): React.JSX.Element | null {
  const ctx = useCurrentCard((s) => s.ctx)
  if (tab === COMMON_TABS.knowledge) return <KnowledgePage ctx={ctx} />
  if (tab === COMMON_TABS.logs) return <CardLogsPage ctx={ctx} />
  if (tab === COMMON_TABS.mcp) return <CardMcpPage ctx={ctx} />
  if (tab === COMMON_TABS.cuaHub) return <ComputerUseHubPage ctx={ctx} />
  if (tab === COMMON_TABS.stats) return <XomniStatsPage />
  if (tab === COMMON_TABS.lane) return <AgentLanePage />
  if (tab === COMMON_TABS.rWork) return <ReportWorkPage />
  if (tab === COMMON_TABS.rGoals) return <ReportGoalsPage />
  if (tab === COMMON_TABS.rJobs) return <ReportFeedPage kind="jobs" />
  if (tab === COMMON_TABS.rLeads) return <ReportFeedPage kind="leads" />
  if (tab === COMMON_TABS.mToday) return <MirrorTodayPage />
  if (tab === COMMON_TABS.mHistory) return <MirrorHistoryPage />
  if (tab === COMMON_TABS.dNews) return <DeskPage kind="news" />
  if (tab === COMMON_TABS.dImportant) return <DeskPage kind="important" />
  if (tab === COMMON_TABS.dCritical) return <DeskPage kind="critical" />
  if (tab === COMMON_TABS.dHistory) return <DeskHistoryPage />
  if (tab === COMMON_TABS.scGithub) return <GithubSyncPage />
  if (tab === COMMON_TABS.scControl) return <ScraperControlPage />
  if (tab === COMMON_TABS.scJobs) return <ScraperFamilyPage family="jobs" />
  if (tab === COMMON_TABS.scCompanies) return <ScraperFamilyPage family="companies" />
  if (tab === COMMON_TABS.scEvents) return <ScraperFamilyPage family="events" />
  if (tab === COMMON_TABS.scLeads) return <ScraperFamilyPage family="leads" />
  if (tab === COMMON_TABS.scNews) return <ScraperFamilyPage family="news" />
  if (tab === COMMON_TABS.wsHome) return <WorkspaceHomePage />
  if (tab === COMMON_TABS.wsSkills) return <WorkspaceSkillsPage />
  if (tab === COMMON_TABS.wsIssues) return <WorkspaceIssuesPage />
  if (tab === COMMON_TABS.wsFiles) return <WorkspaceFilesPage />
  if (tab?.startsWith(WS_PREFIX)) return <WorkspaceItemPage id={tab.slice(WS_PREFIX.length)} />
  if (tab === COMMON_TABS.tbApis) return <ToolboxListPage kind="api" />
  if (tab === COMMON_TABS.tbMcp) return <ToolboxListPage kind="mcp" />
  if (tab === COMMON_TABS.tbConnectors) return <ToolboxConnectorsPage />
  if (tab === COMMON_TABS.keys) return <CardKeysPage ctx={ctx} />
  if (tab === COMMON_TABS.child) return <ChildCardPage />
  if (tab === COMMON_TABS.schedules) return <CardSchedulesPage ctx={ctx} />
  if (tab === COMMON_TABS.permissions) {
    return (
      <div className="s-c192bdd1" data-testid="card-permissions-page">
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
