import type { AgentBridgeStatus, CacheCleanResult, LaptopSecurityReport, LaptopStatus, LaptopStorageReport } from '../../laptop'
import type { SystemTree, SystemUserId } from '../../system'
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
  /** Who a card, profile or workspace agent talks to, and which key each card uses. */
  agentInfo: (req: { scope: AgentScope; id: string }) => Promise<CollectionsResult<AgentInfo>>
  /** The questions this agent was asked, newest first, and one saved answer with everything behind it. */
  agentTraces: (req: { scope: AgentScope; id: string }) => Promise<CollectionsResult<AgentTraceRow[]>>
  agentTrace: (n: number) => Promise<CollectionsResult<{ row: AgentTraceRow; detail: AgentAnswer }>>
  /** A live reading of this laptop and the AI agents found on it (the Smart AI card's Dashboard). */
  laptopStatus: () => Promise<CollectionsResult<LaptopStatus>>
  laptopStorage: (force?: boolean) => Promise<CollectionsResult<LaptopStorageReport>>
  laptopSecurity: () => Promise<CollectionsResult<LaptopSecurityReport>>
  laptopCleanCache: (targetIds?: string[]) => Promise<CollectionsResult<CacheCleanResult>>
  laptopAnalyze: (kind: 'storage' | 'security') => Promise<CollectionsResult<string>>
  /** A2A bridge connection and sync status with Hermes and OpenClaw. */
  agentBridgeStatus: (personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeSet: (agent: 'hermes' | 'openclaw', connected: boolean, personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeSync: (personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeMcpRegister: (agent: 'hermes' | 'openclaw', personId?: string) => Promise<CollectionsResult<AgentBridgeStatus>>
  agentBridgeAskEngine: (req: { engine: 'openclaw' | 'hermes'; message: string }) => Promise<CollectionsResult<string>>
  traceRead: (req: TraceReadRequest) => Promise<CollectionsResult<TraceEvent[]>>
  tabKeysList: (projectId: string) => Promise<CollectionsResult<TabKeyRow[]>>
  tabKeySet: (req: TabKeySetRequest) => Promise<CollectionsResult<TabKeyRow[]>>
  /** Check that every card holds its profile's Google login and that open tabs use the card's session. */
  auditSessions: () => Promise<CollectionsResult<SessionCheck[]>>
}
