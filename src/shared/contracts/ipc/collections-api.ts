import type { ArchivePackView, ArchiveSettingsView, ArchiveView, KnowledgeHit, KnowledgeNode, KnowledgeStats, SummaryKind, SummaryPeriod, SummaryView } from '../../knowledge'
import type { AiMode, AiPoolKeyView, AiPoolResult, AiPoolView, LocalAiView, LocalModelId, WorkFolderView } from '../../ai-pool'
import type { LaneAct, LaneState } from '../../agent-lane'
import type { DayBrainActReq, DayBrainView } from '../../day-brain'
import type {
  AgentBridgeStatus,
  BackupCleanupPlan,
  BackupCleanupRequest,
  BackupCleanupResult,
  CacheCleanResult,
  CategoryCatalogItem,
  CategoryScanReport,
  DockerSandboxItem,
  DockerSandboxRunRequest,
  IocFeedUpdateResult,
  InfectedBranchTriageItem,
  LaptopSecurityReport,
  LaptopStatus,
  LaptopStorageReport,
  MalwareAgentToolResult,
  MalwareAiAnalysis,
  MalwareScanMode,
  MalwareScanReport,
  MorningRoutineReport,
  MorningTimerStatus,
  WorkshopDiscoverResult,
  WorkshopRepoEntry,
  WorkshopSyncMode,
  WorkshopSyncResult
} from '../../laptop'
import type { SystemTree, SystemUserId } from '../../system'
import type { ApprovalsState, CardToolInfo, DecidedApproval, McpCardStatus, ProtectedItemView, TrashItemView } from '../../card-control'
import type { ToolkitReport } from '../../toolkit'
import type { ActivityEvent, ActivityQuery, CardActivitySummary, CombinedActivityQuery } from '../../card-activity'
import type {
  VaultBackendConfig,
  VaultBackupRunResult,
  VaultConfigFile,
  VaultRestoreRunResult,
  VaultStatus,
  VaultVerifyRunResult
} from '../../data-vault'
import type { Cadence, SystemJob, UserSchedule } from '../../schedules'
import type { CardLevelId } from '../../card-levels'
import type { KeyGrant, KeyView } from '../../card-keys'
import type {
  AgentAnswer, AgentAskRequest, AgentInfo, AgentScope, AgentTraceRow, CollectionsResult, CountryRefreshResult, CountryView, PowerSetRequest, PowersView, ScrapingAskRequest, ScrapingFeed, ScrapingFeedRequest, ScrapingLink, ScrapingSite, ScrapingToggleRequest, ScrapingView, TabKeyRow, TabKeySetRequest, TraceEvent, TraceReadRequest
} from '../collections'

/** One line of the Google session check: what was checked, whether it passed, and the plain detail (counts only, never cookie values or accounts). */
export interface SessionCheck { name: string; ok: boolean; detail: string }

/** window.api.collections: powers of a card, the 15-minute trace, and tab keys. */
export interface CollectionsApi {
  powersList: (projectId: string) => Promise<CollectionsResult<PowersView>>
  powersSet: (req: PowerSetRequest) => Promise<CollectionsResult<PowersView>>
  /** The websites, domains and groups a card follows: the choices and on/total counts. */
  scrapingView: (projectId: string) => Promise<CollectionsResult<ScrapingView>>
  /** The websites of one domain with whether the card follows each. */
  scrapingSites: (req: { projectId: string; domain: number }) => Promise<CollectionsResult<ScrapingSite[]>>
  scrapingToggle: (req: ScrapingToggleRequest) => Promise<CollectionsResult<ScrapingView>>
  /** The system users' workspaces and cards (Domains-Lord). */
  systemTree: () => Promise<CollectionsResult<SystemTree>>
  /** Tell main whether the System user is chosen; the company, profile and card lists then show only the system's items. `changed` means the screen must reload its lists. */
  /** A picture of the website page, sent just before the page is hidden for a dropdown or window (and `null` when it is shown again), so the area is not empty meanwhile. */
  onEmbedSnapshot: (callback: (snapshot: { image: string; bounds: { x: number; y: number; width: number; height: number } } | null) => void) => () => void
  /** One country: its facts and the data of the last daily refresh. */
  countryGet: (code: string) => Promise<CollectionsResult<CountryView>>
  /** Fetch the countries' data now (it is also fetched once a day). */
  countryRefresh: () => Promise<CollectionsResult<CountryRefreshResult>>
  systemActive: (on: boolean) => Promise<CollectionsResult<{ changed: boolean }>>
  /** Tell main which world is chosen (Earthly Being, WorldEScrapers or Voids Plans); the lists then show only that world's workspaces, profiles, cards and people, and only those of the chosen space (Working Space or My Companies). `changed` means the screen must reload its lists. */
  setWorld: (world: 'earth' | 'system' | 'void-plans', space?: 'workspace' | 'companies', user?: SystemUserId) => Promise<CollectionsResult<{ changed: boolean }>>
  /** Every link of one website from the sources. */
  scrapingLinks: (siteId: string) => Promise<CollectionsResult<ScrapingLink[]>>
  /** Stored items from the websites a card follows, newest first. */
  scrapingFeed: (req: ScrapingFeedRequest) => Promise<CollectionsResult<ScrapingFeed>>
  /** Ask the card's agent about what it follows. */
  scrapingAsk: (req: ScrapingAskRequest) => Promise<CollectionsResult<string>>
  /** Ask the agent of a card, a profile (all its cards) or a workspace (all its profiles); it asks the agents below it and answers with their replies. */
  agentAsk: (req: AgentAskRequest) => Promise<CollectionsResult<AgentAnswer>>
  /** Stops a Deep or Timeline research job (the job id comes with its progress events). */
  /** The Toolbox of one agent (card id, or scope:id): each tool, whether it is on here, and the list sizes. */
  toolboxView: (cardKey?: string) => Promise<CollectionsResult<import('../../toolbox').ToolboxView>>
  /** Turns one tool on or off for one agent. */
  toolboxSet: (req: { cardKey: string; key: import('../../toolbox').ToolKey; on: boolean }) => Promise<CollectionsResult<import('../../toolbox').ToolboxView>>
  /** Downloads the free-API and MCP-server lists again. */
  toolboxRefresh: () => Promise<CollectionsResult<{ apis: number; mcps: number; errors: string[] }>>
  toolboxSearch: (req: { kind: 'api' | 'mcp' | 'connector'; query: string; category?: string; offset?: number; limit?: number; auth?: string; official?: boolean; runs?: string; language?: string; https?: boolean }) => Promise<CollectionsResult<import('../../toolbox').ToolboxSearchResult>>
  toolboxConnectors: () => Promise<CollectionsResult<import('../../toolbox').ConnectorsView>>
  /** Saves (encrypted, this computer only) or removes the GitHub token; the token is never sent back to the window. */
  toolboxToken: (req: { token?: string; clear?: boolean }) => Promise<CollectionsResult<{ tokenSaved: boolean }>>
  /** The three source repositories of the Toolbox: list their state, download and check the newest, approve (use it), or go back. */
  toolboxUpdate: (req: import('../../toolbox').SourceAction) => Promise<CollectionsResult<import('../../toolbox').SourceView[]>>
  /** The local connector gateway (open-connector in Docker, 127.0.0.1 only): its state, or start / stop / build it from the approved download. */
  toolboxGateway: (req: { action: 'status' | 'start' | 'stop' | 'build' }) => Promise<CollectionsResult<import('../../toolbox').GatewayView>>
  researchCancel: (jobId: string) => Promise<CollectionsResult<boolean>>
  /** Progress of research jobs: each step with its times, and the end state. Returns the unsubscribe function. */
  onResearchProgress: (callback: (e: { jobId: string; scope?: string; id?: string; state: string; partial?: boolean; step?: { n: number; action: string; startedAt: number; endedAt: number; ok: boolean; note: string } }) => void) => () => void
  /** Who a card, profile or workspace agent talks to, and which key each card uses. */
  agentInfo: (req: { scope: AgentScope; id: string }) => Promise<CollectionsResult<AgentInfo>>
  /** The questions this agent was asked, newest first, and one saved answer with everything behind it. */
  agentTraces: (req: { scope: AgentScope; id: string }) => Promise<CollectionsResult<AgentTraceRow[]>>
  agentTrace: (n: number) => Promise<CollectionsResult<{ row: AgentTraceRow; detail: AgentAnswer }>>
  /** A live reading of this laptop and the AI agents found on it (the Smart AI card's Dashboard). */
  laptopStatus: () => Promise<CollectionsResult<LaptopStatus>>
  laptopStorage: (force?: boolean) => Promise<CollectionsResult<LaptopStorageReport>>
  laptopSecurity: () => Promise<CollectionsResult<LaptopSecurityReport>>
  laptopMalwareScan: (req: { mode: MalwareScanMode; targetPath?: string }) => Promise<CollectionsResult<MalwareScanReport>>
  laptopMalwareCategories: () => Promise<CollectionsResult<CategoryCatalogItem[]>>
  laptopMalwareCategoryScan: (req: { categoryId: string; targetPath?: string }) => Promise<CollectionsResult<CategoryScanReport>>
  laptopMalwareAiAnalyze: (report: Pick<MalwareScanReport, 'mode' | 'findings'>) => Promise<CollectionsResult<MalwareAiAnalysis>>
  laptopMalwareAgentTool: (req: { tool: string; targetPath?: string }) => Promise<CollectionsResult<MalwareAgentToolResult>>
  laptopSandboxList: () => Promise<CollectionsResult<DockerSandboxItem[]>>
  laptopSandboxRun: (req: DockerSandboxRunRequest) => Promise<CollectionsResult<DockerSandboxItem>>
  laptopSandboxPromote: (req: { id: string; approved: boolean }) => Promise<CollectionsResult<DockerSandboxItem>>
  laptopSandboxDiscard: (id: string) => Promise<CollectionsResult<{ ok: true; id: string }>>
  laptopIocUpdate: () => Promise<CollectionsResult<IocFeedUpdateResult>>
  laptopWorkshopList: () => Promise<CollectionsResult<WorkshopRepoEntry[]>>
  laptopWorkshopDiscover: () => Promise<CollectionsResult<WorkshopDiscoverResult>>
  laptopWorkshopSetMode: (req: { repoName: string; mode: WorkshopSyncMode }) => Promise<CollectionsResult<WorkshopRepoEntry[]>>
  laptopWorkshopSync: (req: { repoName: string }) => Promise<CollectionsResult<WorkshopSyncResult>>
  laptopBackupCleanupPlan: (force?: boolean) => Promise<CollectionsResult<BackupCleanupPlan>>
  laptopBackupCleanupExecute: (req: BackupCleanupRequest) => Promise<CollectionsResult<BackupCleanupResult>>
  laptopMorningReport: () => Promise<CollectionsResult<MorningRoutineReport | null>>
  laptopMorningRun: (req?: { force?: boolean }) => Promise<CollectionsResult<MorningRoutineReport>>
  laptopMorningTimerStatus: () => Promise<CollectionsResult<MorningTimerStatus>>
  laptopMorningTimerInstall: () => Promise<CollectionsResult<MorningTimerStatus>>
  laptopInfectedBranches: () => Promise<CollectionsResult<InfectedBranchTriageItem[]>>
  laptopCleanCache: (targetIds?: string[]) => Promise<CollectionsResult<CacheCleanResult>>
  /** The tools agents can call on the Profile Home card over MCP. */
  cardControlTools: () => Promise<CollectionsResult<CardToolInfo[]>>
  /** Agent actions waiting for the person's approval, and recent decisions. */
  cardControlApprovals: () => Promise<CollectionsResult<ApprovalsState>>
  /** Approve (runs it now) or reject one waiting action. */
  cardControlDecide: (req: { approvalId: string; approved: boolean }) => Promise<CollectionsResult<DecidedApproval>>
  /** Protected items: never deleted by any cleanup. */
  protectionList: () => Promise<CollectionsResult<ProtectedItemView[]>>
  protectionAdd: (req: { path: string; reason: string }) => Promise<CollectionsResult<ProtectedItemView>>
  protectionRemove: (path: string) => Promise<CollectionsResult<ProtectedItemView>>
  /** The Cosmic trash: what cleanups removed, restorable for 7 days. */
  trashList: () => Promise<CollectionsResult<TrashItemView[]>>
  trashRestore: (id: string) => Promise<CollectionsResult<TrashItemView>>
  trashPurge: (ids: string[]) => Promise<CollectionsResult<TrashItemView[]>>
  /** Every security/health tool for this computer: installed or not, and the exact install command. */
  laptopToolkit: (force?: boolean) => Promise<CollectionsResult<ToolkitReport>>
  /** Card activity log: a batch of what the person did (sent by the capture, never blocking). */
  activityAppend: (batch: ActivityEvent[]) => Promise<CollectionsResult<number>>
  activityRead: (q: ActivityQuery) => Promise<CollectionsResult<ActivityEvent[]>>
  activityCards: () => Promise<CollectionsResult<CardActivitySummary[]>>
  activityCombined: (q: CombinedActivityQuery) => Promise<CollectionsResult<ActivityEvent[]>>
  activityExport: (q: CombinedActivityQuery, format: 'jsonl' | 'csv') => Promise<CollectionsResult<string>>
  schedulesSystem: () => Promise<CollectionsResult<SystemJob[]>>
  systemModeCardPlanGet: (cardId: string) => Promise<CollectionsResult<{ date: string; summary: string; tasks: import('../../day-plan').PlanTask[] } | null>>; onSystemModeCardPlansReady: (callback: (ev: { cardIds: string[]; date: string }) => void) => () => void
  mcpCardStatus: (q: { cardId: string; level: CardLevelId | 'app'; cardType?: string }) => Promise<CollectionsResult<McpCardStatus>>
  mcpCardRotate: (q: { cardId: string }) => Promise<CollectionsResult<boolean>>
  cuaHubState: () => Promise<CollectionsResult<unknown>>
  cuaHubToggle: (q: { cardId: string; cardName?: string; level?: string; cardType?: string; agent?: string; enabled: boolean; task?: string; resource?: string; urgency?: string; estimatedTimeSec?: number }) => Promise<CollectionsResult<unknown>>
  cuaHubUpdateSettings: (q: { ramLimitPercent?: number; autoKillEnabled?: boolean }) => Promise<CollectionsResult<unknown>>
  cuaHubKillSession: (q: { cardId: string }) => Promise<CollectionsResult<unknown>>
  cuaHubForceStart: (q: { cardId: string }) => Promise<CollectionsResult<unknown>>
  freelancerGoalsGet: (q: { cardId: string }) => Promise<CollectionsResult<unknown>>
  freelancerGoalsHandover: (q: { cardId: string; controller: 'Xomni' | 'Hermes' | 'OpenClaw' | 'Antigravity' | 'Claude' }) => Promise<CollectionsResult<unknown>>
  keysList: (q: { path: KeyGrant['cardPath'] }) => Promise<CollectionsResult<KeyView[]>>
  keysAdd: (q: { label: string; service: string; value: string; grant: KeyGrant }) => Promise<CollectionsResult<KeyView>>
  keysGrant: (q: { id: string; grant: KeyGrant }) => Promise<CollectionsResult<KeyView>>
  keysRevoke: (q: { id: string; cardId: string }) => Promise<CollectionsResult<KeyView>>
  keysRemove: (q: { id: string }) => Promise<CollectionsResult<boolean>>
  keysReplace: (q: { id: string; value: string }) => Promise<CollectionsResult<KeyView>>
  keysReveal: (q: { id: string; agent: string; allowed: boolean }) => Promise<CollectionsResult<KeyView>>
  /** Settings → AI: the NVIDIA key pool and the AI mode (plan v4 §S). Never returns a key value. */
  aiPoolView: () => Promise<AiPoolResult<AiPoolView>>
  aiPoolAdd: (q: { label: string; value: string; rpm?: number }) => Promise<AiPoolResult<AiPoolKeyView>>
  aiPoolUpdate: (q: { id: string; rpm?: number; maxConcurrent?: number; enabled?: boolean }) => Promise<AiPoolResult<AiPoolKeyView>>
  aiPoolRemove: (q: { id: string }) => Promise<AiPoolResult<boolean>>
  aiPoolTest: (q: { id: string }) => Promise<AiPoolResult<{ ok: boolean; error?: string; models?: number }>>
  aiPoolSetMode: (q: { mode: AiMode }) => Promise<AiPoolResult<AiMode>>
  aiPoolAcknowledge: () => Promise<AiPoolResult<boolean>>
  /** Settings → AI → Local model (plan v4 §T): downloaded only on your click, started only when used. */
  localAiStatus: () => Promise<AiPoolResult<LocalAiView>>
  localAiInstall: (q: { model: LocalModelId }) => Promise<AiPoolResult<LocalAiView>>
  localAiRemove: (q: { model?: LocalModelId }) => Promise<AiPoolResult<LocalAiView>>
  localAiSelect: (q: { model: LocalModelId }) => Promise<AiPoolResult<LocalAiView>>
  localAiStop: () => Promise<AiPoolResult<LocalAiView>>
  localAiTest: () => Promise<AiPoolResult<{ reply: string; ms: number }>>
  localAiAllowBattery: (q: { allow: boolean }) => Promise<AiPoolResult<LocalAiView>>
  /** The Desktop work folder (plan v4 §V). */
  workFolderGet: () => Promise<AiPoolResult<WorkFolderView>>
  workFolderSet: (q: { root: string }) => Promise<AiPoolResult<WorkFolderView>>
  workFolderCreate: () => Promise<AiPoolResult<WorkFolderView>>
  /** The knowledge store (plan v4): always inside the asking level's scope. */
  knowledgeStats: () => Promise<AiPoolResult<KnowledgeStats>>
  knowledgeSearch: (q: { node: KnowledgeNode; text?: string; from?: number; to?: number; limit?: number }) => Promise<AiPoolResult<KnowledgeHit[]>>
  knowledgeSummary: (q: { node: KnowledgeNode; kind: SummaryKind; period?: SummaryPeriod; force?: boolean; at?: number }) => Promise<AiPoolResult<SummaryView | null>>
  knowledgeHistory: (q: { node: KnowledgeNode; kind: SummaryKind; limit?: number }) => Promise<AiPoolResult<SummaryView[]>>
  knowledgeTool: (q: { node: KnowledgeNode; tool: string; args?: Record<string, unknown> }) => Promise<AiPoolResult<unknown>>
  knowledgeFeedback: (q: { itemId: number; signal: 'useful' | 'noise' }) => Promise<AiPoolResult<boolean>>
  /** The encrypted archive (plan v4 §U): every step is the person's click. */
  archiveView: () => Promise<AiPoolResult<ArchiveView>>
  archiveSettings: (q: Partial<ArchiveSettingsView>) => Promise<AiPoolResult<ArchiveSettingsView>>
  archiveBuild: (q: { source: string; month: string }) => Promise<AiPoolResult<string[]>>
  archiveUpload: (q: { id: string }) => Promise<AiPoolResult<ArchivePackView>>
  archiveRemoveLocal: (q: { id: string }) => Promise<AiPoolResult<number>>
  archiveRestore: (q: { id: string }) => Promise<AiPoolResult<number>>
  /** Work folder W-2 / W-3 and exports (plan v4 §V). */
  workFolderTidyList: () => Promise<AiPoolResult<string[]>>
  workFolderTidyMove: (q: { names: string[] }) => Promise<AiPoolResult<string[]>>
  openSourceList: () => Promise<AiPoolResult<Array<{ name: string; tag: { from: string; when: string; why: string; licence?: string; scan?: { clean: boolean; report?: string } } | null }>>>
  openSourceFetch: (q: { url: string; why: string }) => Promise<AiPoolResult<{ dir: string }>>
  openSourceRelease: (q: { name: string; topic: string }) => Promise<AiPoolResult<string>>
  knowledgeExport: (q: { node: KnowledgeNode; month?: string }) => Promise<AiPoolResult<string>>
  /** Is the local web page of Hermes / OpenClaw / OpenFang / Paperclip / VS Code (code-server) up; start it on the person's click. */
  agentUiStatus: (q: { agent: 'hermes' | 'paperclip' | 'openclaw' | 'openfang' | 'code-server' }) => Promise<AiPoolResult<{ agent: string; up: boolean; installed: boolean; url: string; how: string }>>
  agentUiStart: (q: { agent: 'hermes' | 'paperclip' | 'openclaw' | 'openfang' | 'code-server' }) => Promise<AiPoolResult<string>>
  schedulesList: (q: { cardId: string; path?: UserSchedule['cardPath']; includeChildren?: boolean }) => Promise<CollectionsResult<UserSchedule[]>>
  schedulesAdd: (q: { cardId: string; cardPath?: UserSchedule['cardPath']; title: string; note?: string; cadence: Cadence }) => Promise<CollectionsResult<UserSchedule>>
  schedulesSetEnabled: (q: { cardId: string; id: string; enabled: boolean }) => Promise<CollectionsResult<UserSchedule>>
  schedulesRemove: (q: { cardId: string; id: string }) => Promise<CollectionsResult<boolean>>
  vaultStatus: () => Promise<CollectionsResult<VaultStatus>>
  vaultInit: () => Promise<CollectionsResult<{ recoveryCode: string; keyId: string }>>
  vaultRecover: (code: string) => Promise<CollectionsResult<{ keyId: string }>>
  vaultConfigSave: (backends: VaultBackendConfig[]) => Promise<CollectionsResult<VaultConfigFile>>
  vaultHfTokenSet: (token: string) => Promise<CollectionsResult<{ saved: true }>>
  vaultCreateRepo: (req: { type: 'github' | 'huggingface'; repo: string; account?: string }) => Promise<CollectionsResult<{ repo: string; url: string }>>
  vaultBackup: (label?: string) => Promise<CollectionsResult<VaultBackupRunResult>>
  vaultVerify: (snapshotId: string) => Promise<CollectionsResult<VaultVerifyRunResult>>
  vaultRestore: (req: { snapshotId: string; targetDir: string }) => Promise<CollectionsResult<VaultRestoreRunResult>>
  vaultChooseEmptyDir: () => Promise<CollectionsResult<string | null>>
  laptopAnalyze: (kind: 'storage' | 'security') => Promise<CollectionsResult<string>>
  /** A2A bridge connection and sync status with Hermes and OpenClaw. */
  agentBridgeStatus: (personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeSet: (agent: 'hermes' | 'openclaw', connected: boolean, personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeSync: (personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeMcpRegister: (agent: 'hermes' | 'openclaw' | 'opencode', personId?: string, cardId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  dayBrainState: () => Promise<CollectionsResult<DayBrainView>>
  dayBrainAct: (req: DayBrainActReq) => Promise<CollectionsResult<DayBrainView>>
  reportWorkDay: (day?: string) => Promise<CollectionsResult<import('../../report-centre').WorkDayView>>
  reportWorkDays: () => Promise<CollectionsResult<string[]>>
  scraperControlState: (personId: string) => Promise<CollectionsResult<import('../../scraper-control').ControlView>>
  scraperControlSet: (q: { personId: string; patch: unknown }) => Promise<CollectionsResult<import('../../scraper-control').ControlView>>
  scraperJobsReport: (personId: string) => Promise<CollectionsResult<import('../../scraper-control').JobsReport>>
  deskList: (q: { personId: string; kind?: import('../../desk').DeskKind; day?: string; limit?: number }) => Promise<CollectionsResult<{ items: import('../../desk').DeskItem[]; last: import('../../desk').LearnResultView | null }>>
  deskHistory: (personId: string) => Promise<CollectionsResult<Array<{ day: string; counts: Record<import('../../desk').DeskKind, number> }>>>
  githubSyncState: () => Promise<CollectionsResult<import('../../github-sync').SyncView>>
  githubSyncSet: (p: Record<string, unknown>) => Promise<CollectionsResult<import('../../github-sync').SyncSettings>>
  githubSyncRun: () => Promise<CollectionsResult<import('../../github-sync').SyncReport>>
  githubSyncCreateRepo: (repo: import('../../github-sync').RepoKey) => Promise<CollectionsResult<{ repo: string; created: boolean }>>
  mirrorState: (q: { personId: string; day?: string }) => Promise<CollectionsResult<import('../../mirror').MirrorView>>
  mirrorRun: (q: { personId: string; day?: string; agent?: boolean }) => Promise<CollectionsResult<import('../../mirror').AnalysisView>>
  mirrorMark: (q: { personId: string; id: string; status: import('../../mirror').ImproveStatus; note?: string }) => Promise<CollectionsResult<import('../../mirror').Improvement>>
  mirrorSettings: (p: Record<string, unknown>) => Promise<CollectionsResult<import('../../mirror').MirrorSettingsView>>
  chatMirror: (q: { key: string; convs: unknown[] }) => Promise<CollectionsResult<boolean>>
  deskAdd: (q: { personId: string; item: Partial<import('../../desk').DeskItem> }) => Promise<CollectionsResult<import('../../desk').DeskItem>>
  deskLearnNow: (personId: string) => Promise<CollectionsResult<import('../../desk').LearnResultView>>
  workspaceList: () => Promise<CollectionsResult<import('../../workspace').WorkItemMeta[]>>
  workspaceGet: (id: string) => Promise<CollectionsResult<import('../../workspace').WorkItem>>
  workspaceSave: (item: Partial<import('../../workspace').WorkItem>) => Promise<CollectionsResult<import('../../workspace').WorkItem>>
  workspaceDelete: (id: string) => Promise<CollectionsResult<boolean>>
  reportFeed: (q: import('../../report-feed').FeedQuery) => Promise<CollectionsResult<import('../../report-feed').FeedPage>>
  reportTaskUpdate: (q: { day?: string; taskId: string; status: 'open' | 'done' | 'missed'; note?: string }) => Promise<CollectionsResult<import('../../report-centre').WorkEvent>>
  dataPlaces: () => Promise<CollectionsResult<import('../../data-places').DataPlaceView[]>>
  reportWorkRecent: (days?: number) => Promise<CollectionsResult<import('../../report-centre').WorkEvent[]>>
  contextSaveDigest: (req: { text: string }) => Promise<CollectionsResult<boolean>>
  agentLaneState: () => Promise<CollectionsResult<LaneState>>
  agentLaneAct: (req: LaneAct) => Promise<CollectionsResult<LaneState>>
  agentBridgeAskEngine: (req: { engine: 'openclaw' | 'hermes' | 'claude' | 'agy'; message: string; personId?: string; history?: string; card?: { cardId: string; level: CardLevelId | 'app'; label: string; cardType?: string; workspacePath?: string } }) => Promise<CollectionsResult<string>>
  traceRead: (req: TraceReadRequest) => Promise<CollectionsResult<TraceEvent[]>>
  tabKeysList: (projectId: string) => Promise<CollectionsResult<TabKeyRow[]>>
  tabKeySet: (req: TabKeySetRequest) => Promise<CollectionsResult<TabKeyRow[]>>
  /** Check that every card holds its profile's Google login and that open tabs use the card's session. */
  auditSessions: () => Promise<CollectionsResult<SessionCheck[]>>
  xomniVoiceGet: () => Promise<CollectionsResult<import('../../xomni-voice').XomniVoiceConfigView>>
  xomniVoiceSave: (patch: import('../../xomni-voice').XomniVoiceConfigSave) => Promise<CollectionsResult<import('../../xomni-voice').XomniVoiceConfigView>>
  xomniVoiceTurn: (req: import('../../xomni-voice').XomniVoiceTurnReq) => Promise<CollectionsResult<import('../../xomni-voice').XomniVoiceTurnRes>>
  xomniVoiceTurnStream: (req: import('../../xomni-voice').XomniVoiceTurnReq) => Promise<CollectionsResult<import('../../xomni-voice').XomniVoiceTurnRes>>
  xomniVoiceAbort: (turnId: string) => Promise<CollectionsResult<boolean>>
  xomniVoiceTurnCheck: (audioBase64: string) => Promise<CollectionsResult<{ complete: boolean; probability: number; latencyMs: number }>>
  xomniVoiceGreet: (req: import('../../xomni-voice').XomniVoiceGreetReq) => Promise<CollectionsResult<import('../../xomni-voice').XomniVoiceGreetRes>>
  xomniVoiceAudioOutputs: () => Promise<CollectionsResult<Array<{ id: string; label: string; kind: 'buds' | 'speaker' | 'other'; isDefault: boolean }>>>
  xomniVoiceSetAudioOutput: (target: string) => Promise<CollectionsResult<{ switched: boolean; device?: { id: string; label: string; kind: 'buds' | 'speaker' | 'other'; isDefault: boolean } }>>
  xomniVoiceModelsStatus: () => Promise<CollectionsResult<{ ready: boolean; installed: string[]; missing: string[]; dir: string }>>
  xomniVoiceModelsDownload: () => Promise<CollectionsResult<{ ready: boolean; installed: string[]; missing: string[]; dir: string }>>
  onXomniVoiceDownloadProgress: (callback: (p: { step: string; pct: number; done?: boolean; error?: string }) => void) => () => void
  onXomniVoiceStream: (callback: (ev: import('../../xomni-voice').XomniVoiceStreamEvent) => void) => () => void
  webCompanionStatus: () => Promise<CollectionsResult<import('../../web-companion').WebCompanionStatus>>
  webCompanionToggleCard: (card: Omit<import('../../web-companion').AllowedWebCard, 'addedAt'>) => Promise<CollectionsResult<{ allowed: boolean; cards: import('../../web-companion').AllowedWebCard[] }>>
  webCompanionSetPort: (port: number) => Promise<CollectionsResult<import('../../web-companion').WebCompanionStatus>>
  onWebCompanionSync: (callback: (ev: { key: string; convs: unknown[] }) => void) => () => void
  skillsVaultList: (filter?: { parentScope?: string; cardType?: string; domain?: string; includeRetired?: boolean }) => Promise<CollectionsResult<unknown[]>>
  skillsEvaluateCandidate: (req: { candidate: Record<string, unknown>; targetLayer?: string }) => Promise<CollectionsResult<unknown>>
  skillsProposeToParent: (req: { candidate: Record<string, unknown>; targetLayer?: string }) => Promise<CollectionsResult<unknown>>
  skillsRetireInherited: (req: { skillId: string }) => Promise<CollectionsResult<unknown>>
  skillsFocusSummary: (req: { cardId: string; days?: number }) => Promise<CollectionsResult<unknown>>
  xomniFilesList: (cardId: string) => Promise<CollectionsResult<unknown[]>>
  xomniFileRead: (req: { cardId: string; filename: string }) => Promise<CollectionsResult<{ cardId: string; filename: string; content: string; readOnlyForMcp: boolean; appendOnlyForMcp: boolean }>>
  xomniFileWrite: (req: { cardId: string; filename: string; content: string }) => Promise<CollectionsResult<{ cardId: string; filename: string; bytes: number; updatedAt: string }>>
  eveningIssuesList: (cardId: string) => Promise<CollectionsResult<unknown[]>>
  eveningMcpSuggestionsList: (cardId: string) => Promise<CollectionsResult<unknown[]>>
  eveningMcpSuggestionsReview: (req: { cardId: string; suggestionId: string; adopt: boolean; note?: string }) => Promise<CollectionsResult<unknown>>
}
