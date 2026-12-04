// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { ProjectAgentPromptSettings } from '../../agent-audit-types'
import type { CardPowers } from '../../powers'
import type { PersonRole } from './metrics'
import type { DashboardAppId, DashboardMonitor, DashboardTokenSource, ProjectSource, ProjectWorkflowStatus } from './sources'

export type ProjectCardType =
  | 'freelance'
  | 'content_creation'
  | 'knowledge_scraper'
  | 'auto_job_apply'
  | 'domain_scraper'
  | 'social_media'
  | 'website_scraping'
  | 'blog_writing'
  | 'business'
  | 'company_creation'
  | 'youtube_channel'
  | 'affiliate_marketing'
  | 'ecommerce_store'
  | 'online_courses'
  | 'lead_generation'
  | 'seo_agency'
  | 'newsletter'
  | 'saas_startup'
  | 'auto_trading'
  | 'crypto_trading'
  | 'dropshipping'
  | 'print_on_demand'
  | 'tutoring_coaching'
  | 'web_agency'
  | 'virtual_assistant'
  | 'bug_bounty'
  | 'podcast'
  | 'smart_ai'
  | 'domain_flipping'
  | 'exam_prep'
  | 'language_learning'
  | 'coding_skills'
  | 'research_study'
  | 'personal_study_goal'

export interface ContentPostDraft {
  id: string
  title: string
  content: string
  platform: 'youtube' | 'x' | 'linkedin' | 'substack' | 'custom'
  status: 'idea' | 'draft' | 'review' | 'scheduled' | 'published'
  scheduledFor?: string
  mediaUrls?: string[]
  createdAt: string
  updatedAt: string
}

export interface ContentCreationConfig {
  channels: Array<{
    platform: 'youtube' | 'x' | 'linkedin' | 'substack' | 'custom'
    handle: string
    connected: boolean
  }>
  drafts: ContentPostDraft[]
  defaultTone?: string
}

export interface ScrapedDocument {
  id: string
  url: string
  title: string
  textSnippet: string
  extractedAt: string
  wordCount: number
  tags?: string[]
  contentHash: string
}

export interface TopicDeltaAlert {
  id: string
  topic: string
  summary: string
  sourceUrl: string
  detectedAt: string
  severity: 'info' | 'important' | 'urgent'
}

export interface ProfileHub {
  id: string
  companyId: string
  profileId: string
  name: string
  cardIds: string[]
  allowCrossCardSharing: boolean
  createdAt: string
  updatedAt: string
}

export interface KnowledgeScraperConfig {
  crawlTargets: Array<{
    id: string
    url: string
    label: string
    crawlIntervalMinutes: number
    enabled: boolean
    lastCrawlAt?: string
  }>
  documents: ScrapedDocument[]
  topicDeltas: TopicDeltaAlert[]
  vectorIndexed?: boolean
}

export interface DashboardProject {
  id: string
  level?: 'L11' | 'L12'
  baseId?: 'L11' | 'L12'
  customFields?: Record<string, string>
  /** A card made by the system (Domains-Lord): shown only while that user is chosen, never created, renamed or deleted by a person. */
  system?: boolean
  /** Root multi-organization company ID this project card belongs to */
  companyId?: string
  /** Owning person ID for dynamically created people.json users */
  personId?: string
  /** Specialized card discriminator: freelance (default), content_creation, or knowledge_scraper */
  cardType?: ProjectCardType
  /** 'v2' cards use company-scoped session names from the factory; missing means the old names (kept so logins survive). */
  sessionScheme?: 'v1' | 'v2'
  /** Display name, e.g. "Acme redesign". */
  name: string
  /** Optional project description / scope summary shown on tiles and given to the card agent. */
  description?: string
  /** Client person/company shown on the card. */
  clientName: string
  profileId: string
  teamId: string
  /** Slack app the project reads from (Phase 1: slack only). */
  appId: DashboardAppId
  tokenSource: DashboardTokenSource
  /** Used when tokenSource = manual (vault key, not raw token). */
  manualTokenKey?: string
  /** Workspace display name (v2.2) — stamped at create, drives card header. */
  teamName?: string
  /** Slack user id of the token owner (= the freelancer, not the client). */
  selfUserId?: string
  monitors: DashboardMonitor[]
  contentCreationConfig?: ContentCreationConfig
  knowledgeScraperConfig?: KnowledgeScraperConfig
  /** Project lifecycle/workflow status (Active, Stopped, Removed/Cancelled, Completed) */
  workflowStatus?: ProjectWorkflowStatus
  /** When true, desktop notifications are silenced for this project card */
  muted?: boolean
  /** When true, this project card is hidden from the sidebar view */
  hiddenInSidebar?: boolean
  /** Additive multi-source model (SLK-1) */
  sources?: ProjectSource[]
  /** Suites switched on for this card. Absent on older cards, which keep working unchanged (see shared/powers). */
  powers?: CardPowers
  /** Which websites, domains and groups of All-Scrapping this card follows (see shared/scraping). Only the choices made are stored. */
  scraping?: { overrides: Record<string, 'on' | 'off'> }
  sourcePreference?: 'token_first' | 'browser_only'
  /** Automation mode: per_approval = confirm dialog before scrape, autonomous = direct, scheduled = cron */
  scrapeMode?: 'per_approval' | 'autonomous' | 'scheduled'
  /** Cron or human string when scrapeMode === 'scheduled' */
  scrapeSchedule?: string
  /** Per-card visual automation overlay settings override */
  automationOverride?: {
    showLiveBorder?: boolean
    borderStyle?: 'thin' | 'glow'
    showCursorOverlay?: boolean
    showMessageHighlight?: boolean
  }
  /**
   * Our Slack channels this project reads. Empty means none; per-project
   * mapping replaces the legacy global pin set.
   */
  ourSlackChannels?: DashboardMonitor[]
  /** Vault key for a project-specific Our Slack token (advanced override). */
  ourSlackTokenKey?: string
  ourSlackTeamId?: string
  ourSlackTeamName?: string
  /** User-set dates (ISO yyyy-mm-dd) — win over extractedDates. */
  startDate?: string
  endDate?: string
  /** User-set completion 0–100 — wins over auto estimate. */
  manualCompletion?: number
  /** When true, exposes advanced participant role tagging and manual target management in UI. Default false. */
  advanceDashboardControl?: boolean
  /** Explicit participant role mapping: 'me' | 'client' | 'team' | 'bot' */
  personRoles?: Record<string, PersonRole>
  /** Uploaded client requirements documents and project specifications */
  documents?: ProjectDocument[]
  /** Project dashboard rules & overrides (inherit from global, force on, or force off) */
  dashboardRules?: ProjectDashboardRules
  /** ISO timestamp when the card was moved to 7-day Trash. */
  deletedAt?: string
  /** ISO timestamp when the trashed card will be auto-deleted permanently (7 days after deletedAt). */
  purgeAt?: string
  /** Actor who moved the card to Trash ('user', 'mcp:...', 'xomni', etc.). */
  deletedBy?: string
  /** Workflow status prior to moving to Trash, restored on recovery. */
  previousWorkflowStatus?: ProjectWorkflowStatus
  createdAt: string
}

export type DashboardRuleSetting = 'inherit' | 'on' | 'off'

export interface ProjectDashboardRules {
  platforms?: {
    slack?: DashboardRuleSetting
    teams?: DashboardRuleSetting
    whatsapp?: DashboardRuleSetting
  }
  cards?: {
    agentControl?: DashboardRuleSetting
    activityFeed?: DashboardRuleSetting
    attention?: DashboardRuleSetting
    decisionVault?: DashboardRuleSetting
    clientAsk?: DashboardRuleSetting
  }
  agentPrompts?: Record<string, ProjectAgentPromptSettings>
  hideFromDashboard?: boolean
}

export interface ProjectDocument {
  id: string
  name: string
  mimeType: string
  sizeBytes: number
  uploadedAt: string
  extractedText: string
  summary?: string
}
