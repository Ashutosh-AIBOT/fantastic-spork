import type { KeyView } from '../../shared/card-keys'
import type { AiMode, AnswerMode } from '../../shared/answer-modes'
import type { ResearchJob } from '../../shared/research'
import type { KnowledgeNode, SummaryKind, SummaryPeriod } from '../../shared/knowledge'
import type { Cadence, SystemJob, UserSchedule } from '../../shared/schedules'
import type { CardLevelId } from '../../shared/card-levels'
import type { DashboardProject } from '../../shared/dashboard-contract'
import type { EntryKind, LogEntry, LogFilter, PersonData, PersonEntry } from '../../shared/ipc-contract'
import type { ActivityEvent, ActivityPathSegment, ActivityQuery, CardActivitySummary, CombinedActivityQuery } from '../../shared/card-activity'
import type { BackupCleanupRequest, DockerSandboxRunRequest, MalwareScanMode, WorkshopSyncMode } from '../../shared/laptop'

/**
 * Everything the card tools reach, passed in (never imported) so each tool is a plain function that tests
 * can drive with fakes. `wire.ts` fills it with the real stores and laptop modules.
 */
export interface CardControlDeps {
  people: {
    get: (personId: string) => Promise<PersonData>
    setValue: (personId: string, key: string, value: string) => Promise<PersonData>
    addEntry: (personId: string, entry: { kind: EntryKind; way?: string; data: PersonEntry['data'] }) => Promise<PersonData>
    updateEntry: (personId: string, entryId: string, patch: PersonEntry['data']) => Promise<PersonData>
    removeEntry: (personId: string, entryId: string) => Promise<PersonData>
  }
  brief: (personId: string) => Promise<string | null>
  projects: {
    list: () => Promise<DashboardProject[]>
    upsert: (project: DashboardProject) => Promise<DashboardProject>
    remove: (projectId: string) => Promise<void>
  }
  logs: { recent: (filter: LogFilter) => LogEntry[] }
  activity: { read: (q: ActivityQuery) => ActivityEvent[]; cards: () => CardActivitySummary[]; readCombined?: (q: CombinedActivityQuery) => ActivityEvent[]; savePath?: (cardId: string, path: ActivityPathSegment[]) => void; dir?: string }
  listPeople?: () => Promise<Array<{ id: string; name: string; slug?: string; world?: string }>>
  /** P16: the keys granted to cards. `useFor` checks scope, agent and approval, records the use, and returns the value to main only. */
  keys?: {
    listFor: (path: Array<{ level: CardLevelId; id: string; name?: string }>) => KeyView[]
    approveAgent: (keyId: string, agent: string) => KeyView
    useFor: (keyId: string, path: Array<{ level: CardLevelId; id: string; name?: string }>, agent: string, cardId: string, purpose: string) => { value: string; key: KeyView }
    fetch?: typeof fetch
  }
  /** Plan v4 §J: the knowledge store, always inside the session card's level (the tool resolves it from the session). */
  knowledge?: {
    search: (node: KnowledgeNode, text: string, o: { from?: number; to?: number; limit?: number }) => Promise<unknown[]>
    summary: (node: KnowledgeNode, kind: SummaryKind, period: SummaryPeriod) => Promise<unknown>
    tool: (node: KnowledgeNode, name: string, args: Record<string, unknown>) => Promise<unknown>
    feedback: (itemId: number, by: string, signal: 'useful' | 'noise') => void
    ask?: (node: KnowledgeNode, question: string, opts?: { mode?: AnswerMode; budgetSec?: number }) => Promise<unknown>
  }
  /** The research engine, for agents that start a Deep or Timeline job and read it later. */
  research?: { start: (q: string, mode: AnswerMode, budgetSec: number, ctx: { scope: string; id: string }) => ResearchJob; get: (id: string) => ResearchJob | null; cancel: (id: string) => boolean; aiMode: () => AiMode }
  /** Agent Toolbox: the free-API and MCP-server finders (local indexes) and their switches. */
  toolbox?: import('../toolbox').Toolbox
  /** P15 card pack: where a card sits (its saved path) and its schedules; optional so older fakes keep working. */
  cards?: {
    pathOf: (cardId: string) => Array<{ level: CardLevelId; id: string; name?: string }> | null
    schedules: (q: { cardId: string; path?: Array<{ level: CardLevelId; id: string; name?: string }>; includeChildren?: boolean }) => UserSchedule[]
    addSchedule: (q: { cardId: string; cardPath?: Array<{ level: CardLevelId; id: string; name?: string }>; title: string; note?: string; cadence: Cadence }) => UserSchedule
    systemJobs: () => SystemJob[]
    setScheduleEnabled?: (cardId: string, id: string, enabled: boolean) => UserSchedule
  }
  /** Report Centre: the work journal agents read and write. */
  report?: { record: (e: unknown, source: string) => { ok: true; event: import('../../shared/report-centre').WorkEvent } | { ok: false; error: string }; day: (day: string) => import('../../shared/report-centre').WorkEvent[]; days: () => string[]; recent: (days: number) => import('../../shared/report-centre').WorkEvent[]; feed?: (q: import('../../shared/report-feed').FeedQuery) => import('../../shared/report-feed').FeedPage }
  /** Xomni Workspace: what agents make. `remove` is only reached after the owner approves. */
  workspace?: { list: () => import('../../shared/workspace').WorkItemMeta[]; get: (id: string) => import('../../shared/workspace').WorkItem | null; save: (raw: unknown, by: string) => { ok: true; item: import('../../shared/workspace').WorkItem; created: boolean } | { ok: false; error: string }; remove: (id: string) => boolean }
  /** Knowledge Desk: what this profile's agents kept. */
  desk?: { list: (p: string, o: { kind?: import('../../shared/desk').DeskKind; day?: string; limit?: number }) => import('../../shared/desk').DeskItem[]; history: (p: string) => Array<{ day: string; counts: Record<import('../../shared/desk').DeskKind, number> }>; add: (p: string, raw: unknown, by: string) => { ok: true; item: import('../../shared/desk').DeskItem } | { ok: false; error: string; duplicate?: boolean }; learnNow: (p: string) => Promise<import('../../shared/desk').LearnResultView> }
  /** Scraper Controller: a person's switches, and what the scrapers do about them. */
  scraperControl?: { view: (p: string) => import('../../shared/scraper-control').ControlView; get: (p: string) => import('../../shared/scraper-control').ProfileControl; set: (p: string, patch: unknown) => import('../../shared/scraper-control').ProfileControl }
  /** The daily GitHub sync and cleaning. `setSettings` is only reached after the owner approves. */
  sync?: { state: () => import('../../shared/github-sync').SyncView; run: () => Promise<import('../../shared/github-sync').SyncReport>; setSettings: (p: Record<string, unknown>) => import('../../shared/github-sync').SyncSettings }
  /** Orbit Mirror: the analysis of the day and its improvements. */
  mirror?: { state: (p: string, day?: string) => { day: string | null; days: string[]; analysis: import('../../shared/mirror').AnalysisView | null; improvements: import('../../shared/mirror').Improvement[] }; run: (p: string, day: string, agent?: boolean) => Promise<import('../../shared/mirror').AnalysisView>; mark: (p: string, id: string, status: import('../../shared/mirror').ImproveStatus, note: string | undefined, by: string) => import('../../shared/mirror').Improvement }
  laptop: {
    host: () => Promise<unknown>
    toolkit: (force: boolean) => Promise<unknown>
    health: () => Promise<unknown>
    storage: (force: boolean) => Promise<unknown>
    security: () => Promise<unknown>
    cleanCaches: (targetIds?: string[]) => Promise<unknown>
    analyze: (kind: 'storage' | 'security') => Promise<unknown>
  }
  security: {
    agentToolNames: readonly string[]
    scan: (req: { mode: MalwareScanMode; targetPath?: string }) => Promise<unknown>
    categories: () => Promise<unknown>
    categoryScan: (req: { categoryId: string; targetPath?: string }) => Promise<unknown>
    agentTool: (tool: string, targetPath?: string) => Promise<unknown>
    iocUpdate: () => Promise<unknown>
    infectedBranches: () => Promise<unknown>
    sandboxList: () => unknown
    sandboxRun: (req: DockerSandboxRunRequest) => Promise<unknown>
    sandboxPromote: (id: string) => unknown
    sandboxDiscard: (id: string) => unknown
  }
  workshop: {
    list: () => Promise<unknown>
    discover: () => Promise<unknown>
    setMode: (repoName: string, mode: WorkshopSyncMode) => unknown
    sync: (repoName: string) => Promise<unknown>
    cleanupPlan: (force: boolean) => Promise<unknown>
    cleanupExecute: (req: BackupCleanupRequest) => Promise<unknown>
    morningReport: () => unknown
    morningRun: () => Promise<unknown>
    timerStatus: () => Promise<unknown>
  }
  /** Protected items and the Cosmic trash (see security-scanner/cleanup). */
  protection: {
    list: () => unknown[]
    add: (path: string, reason: string) => unknown
    remove: (path: string) => unknown
    check: (path: string) => string | null
    listTrash: () => unknown[]
    restore: (id: string) => unknown
    purge: (ids?: readonly string[]) => unknown[]
  }
  agents: {
    status: (personId: string) => Promise<unknown>
    syncProfile: (personId: string) => Promise<unknown>
  }
  /** A2A delegation from Profile Home (L11) to a specific child L12 project card's own agent. */
  cardAgents?: {
    ask: (projectId: string, question: string, personId: string) => Promise<{ projectId: string; cardName: string; cardType: string; clientName?: string; agent: string; answer: string; contextStats: Record<string, unknown> }>
    act?: (projectId: string, task: string, personId: string, opts?: { channel?: string; persona?: string }) => Promise<{ projectId: string; cardName: string; ok: boolean; reply: string; actionType?: string }>
  }
  /** Content Creation studio pipeline: trending research + LLM script + FFmpeg video/clip creation. */
  contentStudio?: {
    create: (input: { projectId: string; topic: string; niche?: string; format?: 'short' | 'landscape'; createClip?: boolean; personId: string }) => Promise<{ workspaceItemId: string; title: string; clipPath?: string; trendingUsed: number; scenes: number; summary: string }>
  }
  /** Live process registry + trace/scrape log readers for Profile Home full observability & kill controls. */
  processes?: {
    list: (cardId?: string) => Array<{ processId: string; cardId: string; kind: string; label: string; startedAt: string; status: string; killedBy?: string; endedAt?: string }>
    kill: (processId: string, actor?: string) => Promise<{ processId: string; cardId: string; kind: string; label: string; status: string }>
    killAllForCard: (cardId: string, actor?: string) => Promise<Array<{ processId: string; cardId: string; kind: string; label: string; status: string }>>
  }
  traces?: { recent: (cardId?: string, limit?: number) => unknown[] }
  scrapeLogs?: { forCard: (cardId: string, limit?: number) => unknown[] }
  vault?: {
    status: () => Promise<unknown>
    listSnapshots: () => Promise<unknown>
    backup: (label?: string) => Promise<unknown>
    verify: (snapshotId: string) => Promise<unknown>
  }
  myGoals?: {
    get: (personId: string) => Promise<import('../../shared/my-goals').MyGoalsDocument>
    savePlan: (personId: string, plan: import('../../shared/my-goals').YearGoalPlan, author: string, changeNote: string) => Promise<import('../../shared/my-goals').MyGoalsDocument>
    upsertDayResult: (personId: string, date: string, patch: Partial<Omit<import('../../shared/my-goals').DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>, actor: string) => Promise<import('../../shared/my-goals').MyGoalsDocument>
  }
  /** Two-tier scoped verbatim memory (MemPalace bridge, strictly partitioned by `wing = <personId>:<cardId>`). */
  memory?: import('../mempalace-bridge/client').MemPalaceBridge
}
