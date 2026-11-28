import type { SuiteGroup } from '../../collections'
import type { PowerState } from '../../powers'
import type { TraceEvent, TraceOutcome } from '../../trace'
import type { AiMode, AnswerMode, ToolHint } from '../../answer-modes'
import type { TimelineEntry } from '../../research'

export type CollectionsResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** The section of the Add Power page a power belongs to: a suite group, the 100 domains, or a field of world leaders. */
export type PowerGroup = SuiteGroup | 'domains' | 'world-leaders' | 'jobs' | 'leads' | 'world'

/** One suite, domain or field of leaders as the Add Power page shows it. */
export interface PowerRow {
  id: string
  name: string
  icon: string
  group: PowerGroup
  state: PowerState
  /** Why a power is degraded or in error, in plain words. */
  reason?: string
  addedAt?: string
  /** For a field of world leaders: how many people it has. For a domain: how many sources. */
  count?: number
  /** The domain's own group (for example Technology), used to arrange the 100 domains. */
  section?: string
}

export interface PowersView {
  projectId: string
  /** False on older cards: they have no powers record and every site works as before. */
  gated: boolean
  powers: PowerRow[]
}

export interface PowerSetRequest {
  projectId: string
  suiteId: string
  enabled: boolean
}

/** Read the last 15 minutes of the trace: one card, or everything of the company (Global). */
export interface TraceReadRequest {
  scope: 'card' | 'global'
  /** Required for scope "card"; the company is taken from the card. */
  projectId?: string
  /** Required for scope "global". */
  companyId?: string
  outcome?: TraceOutcome
  suiteId?: string
}

export interface TabKeyRow {
  tabId: string
  mask: string | null
  updatedAt: string
}

export interface TabKeySetRequest {
  projectId: string
  tabId: string
  /** null or blank removes the key. */
  key: string | null
}

export type { TraceEvent }

/** One website in a domain, with whether this card follows it. */
export interface ScrapingSite {
  id: string; name: string; host: string; status: string; on: boolean
  /** How many links the website has in the sources, and whether one of them is an India source. */
  links?: number; india?: boolean
  /** System cards: the address of the website's link inside the card's own section, so a tab opens that page. */
  url?: string
  /** The key to switch it with (`r:<row id>` for a row of the sources, `s:<id>` for a whole website); default `s:<id>`. */
  key?: string
  /** The section of the sources it is under (for example "News and magazines"). */
  section?: string
  /** Only on the global page: how the last read went, when the next is due, how many items are kept. */
  /** Global page only: the rule this website follows and where it comes from. */
  rule?: { timesPerDay: number; windowStartHour: number; windowEndHour: number; from: 'default' | 'group' | 'domain' | 'site' }
  /** What the website really gives (one line), or why it is not read (blocked, tool only). */
  note?: string; reason?: string
  mode?: 'daily' | 'weekly'
  ladder?: { kind: string; reason: string; round?: number; by?: string }
  run?: { at: number | null; outcome: string | null; items: number; health: string; reason?: string; nextRunAt: number; running: boolean }
}

/** The on/off picture of a card's websites: the choices, and on/total for every domain (key = domain number) and group (key = group number). */
export interface ScrapingView {
  projectId: string
  overrides: Record<string, 'on' | 'off'>
  /** Global page only: every website is paused (nothing is read) until this is switched off. */
  paused?: boolean
  /** Global page only: the schedule rules a person set (`g:`, `d:`, `s:` keys); everything else follows the default. */
  schedules?: Record<string, { timesPerDay: number; windowStartHour: number; windowEndHour: number }>
  groups: Record<number, { on: number; total: number }>
  domains: Record<number, { on: number; total: number }>
}

/** Switch a group (`g:03`), a domain (`d:031`) or a website (`s:<id>`) on or off for one card. */
export interface ScrapingToggleRequest { projectId: string; key: string; on: boolean }

/** One stored item from a website a card follows. */
export interface FeedItem { title: string; url: string; site: string; siteId: string; domain: number; at: string; isNew: boolean; /** What the website gives with the item ("10000+ searches"). */ metric?: { label: string; value: string }; rank?: number; tag?: string }
export interface ScrapingFeed { items: FeedItem[]; total: number; newToday: number; followed: number }
/** `ranked`: only the items a website ranks (the newest list of each website and group), in their own order. */
export interface ScrapingFeedRequest { projectId: string; domain?: number; q?: string; newOnly?: boolean; limit?: number; ranked?: boolean }
export interface ScrapingAskRequest { projectId: string; message: string }

/** The levels of agents: a card's agent, a profile's agent (all its cards), a workspace's agent (the Observer: all its profiles) and the planet's agent (all the workspaces). */
export type AgentScope = 'card' | 'profile' | 'workspace' | 'planet'
export interface AgentAskRequest { scope: AgentScope; id: string; message: string; /** How to answer (default `fast`). */ mode?: AnswerMode; /** Seconds a Deep or Timeline answer may research. */ budgetSec?: number; /** A tool the person asked for with /api, /mcp or /connect. */ toolHint?: ToolHint }
/** One agent that was asked: the question it got, what it knew itself, what it answered and the agents it asked in turn. */
export interface AgentStep { /** Fast: the stored evidence under this agent was thin. */ weak?: boolean; scope: AgentScope; id: string; name: string; /** The short code of the agent: X0 for the planet, O11, O12 ... for the Observers, P21, P22 ... for profiles, C31, C32 ... for cards. */ code?: string; answer: string; ok: boolean; ms: number; /** The question it was given. */ asked?: string; /** How well its knowledge matched the question when it was chosen. */ score?: number; /** What the agent knows about itself and what is under it (the facts it answers counts and structure from). */ knows?: string; ai?: boolean; /** Set when the agent answered with a tool (a direct count, no AI): which tool and how it was called. */ tool?: { name: string; call: string }; children?: AgentStep[] }
export interface AgentAnswer { answer: string; /** The mode that produced it. */ mode?: AnswerMode; /** Fast only: the stored evidence was thin, so "Research deeper" is offered. */ weak?: boolean; /** A budget ended before the job finished: the answer is what was found until then. */ partial?: { reason: string; at: number }; timeline?: TimelineEntry[]; /** The research job behind it. */ research?: string; steps: AgentStep[]; /** True when the answer was written with the AI key; false when it is the plain joined answers. */ ai: boolean; /** The saved record of this answer (who was asked what, and what each said). */ traceId?: number; question?: string; /** Set when this is an earlier turn of another agent (OpenClaw, Hermes, Claude Code, AGY) reopened from the chat list. */ engine?: string }
export interface AgentTraceRow { n: number; at: number; scope: AgentScope; id: string; question: string; answer: string }
export interface AgentCardInfo { id: string; name: string; code?: string; /** The part of the name after the profile ("News", "Numbers and official data"). */ section: string; /** How many websites the card follows. */ sites: number; /** Names of the websites the card follows (the first 40). */ websites: string[]; profile: string; /** Which key the card's agent uses: its own (card), the global one, or none. */ key: 'tab' | 'card' | 'global' | 'none' }
export interface AgentInfo { scope: AgentScope; id: string; name: string; code?: string; workspace: string; /** The workspaces under the planet agent. */ workspaces?: Array<{ id: string; name: string; code?: string; profiles: number; cards: number }>; /** Counts day by day. */ history?: Array<Record<string, number | string>>; /** What the profile is about, in a sentence or two. */ about: string; profiles: Array<{ id: string; name: string; code?: string; cards: number }>; cards: AgentCardInfo[] }

/** One link of a website, as listed in the sources. */
export interface ScrapingLink { name: string; url: string; use: string; section: string; india: boolean }

/** What Toolkit, Deep and Timeline return to the agent hub (Fast never uses it). */
export interface ModeResult { answer: string; ai: boolean; research?: string; timeline?: AgentAnswer['timeline']; partial?: AgentAnswer['partial']; children?: AgentStep[] }
export interface ModeRunner { answer: (req: { scope: AgentScope; id: string; question: string; mode: AnswerMode; budgetSec?: number; toolHint?: AgentAskRequest['toolHint']; aiMode: AiMode }) => Promise<ModeResult> }
