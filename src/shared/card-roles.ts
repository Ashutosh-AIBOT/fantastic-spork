import type { CardLevelId } from './card-levels'

export type WorkDomain =
  | 'president'
  | 'pm'
  | 'dm'
  | 'research'
  | 'trading'
  | 'jobs'
  | 'security'
  | 'content'
  | 'general'

export interface RolePolicy {
  workDomain: WorkDomain
  allowedTools: readonly string[] | '*'
  deniedTools: readonly string[]
  canReadWorld: boolean
  canReadSiblingCards: boolean
  /** Browser Use is allowed on Profile cards (L10/L11) and Controllers, NEVER on L12 project cards. */
  canUseBrowser: boolean
  /** Computer Use is allowed on L0-L11 cards (up to Profile Home) and the Freelancer Coding Project L12 card. */
  canUseComputerUse: boolean
  /** Freelancer tools are allowed only on President cards (L1/L11/hierarchies) and Freelancer Coding L12 cards. */
  canUseFreelancer?: boolean
}

export interface CardRoleSubject {
  id: string
  level: CardLevelId
  hierarchy?: 'observer' | 'identity'
  role?: WorkDomain | string
  cardType?: string
}

const PM_CARD_TYPES = new Set(['saas_startup', 'company_creation', 'business', 'web_agency', 'seo_agency'])
const DM_CARD_TYPES = new Set(['social_media', 'newsletter', 'content_creation', 'youtube_channel', 'podcast', 'blog_writing'])
const TRADING_CARD_TYPES = new Set(['auto_trading', 'crypto_trading'])
const JOBS_CARD_TYPES = new Set(['auto_job_apply', 'freelancer'])

const PM_DENIED_TOOLS = [
  'clean_laptop_cache',
  'sandbox_test_repo',
  'promote_sandbox_item',
  'discard_sandbox_item',
  'vault_backup',
  'sync_workshop_repo',
  'execute_cleanup',
  'hierarchy_overview',
  'hierarchy_run_all_schedules'
] as const

const DM_DENIED_TOOLS = [
  'ask_card_agent',
  'run_card_agent_task',
  'clean_laptop_cache',
  'sandbox_test_repo',
  'promote_sandbox_item',
  'discard_sandbox_item',
  'vault_backup',
  'hierarchy_overview',
  'hierarchy_run_all_schedules',
  'system_mode_run_queue',
  'system_mode_run_delta',
  'system_mode_set_enabled'
] as const

const LEAF_DENIED_TOOLS = [
  'ask_card_agent',
  'run_card_agent_task',
  'clean_laptop_cache',
  'sandbox_test_repo',
  'promote_sandbox_item',
  'discard_sandbox_item',
  'vault_backup',
  'hierarchy_overview',
  'hierarchy_run_all_schedules',
  'system_mode_run_queue',
  'system_mode_run_delta',
  'system_mode_set_enabled'
] as const

export function inferWorkDomain(card?: CardRoleSubject): WorkDomain {
  if (!card) return 'president'
  if (card.level === 'L1' || card.level === 'L11') return 'president'
  if (card.level === 'L7' && card.hierarchy === 'observer') return 'president'
  if (card.level === 'L8' && card.hierarchy === 'identity') return 'president'

  const explicit = card.role?.toLowerCase().trim()
  if (explicit === 'pm' || explicit === 'dm' || explicit === 'president' || explicit === 'research' || explicit === 'trading' || explicit === 'jobs' || explicit === 'security' || explicit === 'content') {
    return explicit
  }

  const ct = card.cardType?.toLowerCase().trim() ?? ''
  if (PM_CARD_TYPES.has(ct)) return 'pm'
  if (DM_CARD_TYPES.has(ct)) return 'dm'
  if (TRADING_CARD_TYPES.has(ct)) return 'trading'
  if (JOBS_CARD_TYPES.has(ct)) return 'jobs'
  if (ct === 'bug_bounty') return 'security'
  if (ct === 'research_study' || ct === 'knowledge_scraper') return 'research'
  return 'general'
}

const CODING_PROJECT_TYPES = new Set(['freelance', 'freelancer', 'coding_project'])
const isCodingProject = (card?: CardRoleSubject): boolean =>
  Boolean(card && card.level === 'L12' && CODING_PROJECT_TYPES.has((card.cardType ?? '').toLowerCase().trim()))

export function resolveRolePolicy(card?: CardRoleSubject): RolePolicy {
  const workDomain = inferWorkDomain(card)
  const canUseComputerUse = !card || card.level !== 'L12' || isCodingProject(card)
  const canUseBrowser = !card || card.level === 'L1' || card.level === 'L10' || card.level === 'L11' || (card.level === 'L7' && card.hierarchy === 'observer') || (card.level === 'L8' && card.hierarchy === 'identity')
  const isPresident = !card || card.level === 'L1' || card.level === 'L11' || (card.level === 'L7' && card.hierarchy === 'observer') || (card.level === 'L8' && card.hierarchy === 'identity')
  const canUseFreelancer = isPresident || isCodingProject(card)

  if (!card || card.level === 'L1' || card.level === 'L11') {
    return { workDomain: 'president', allowedTools: '*', deniedTools: [], canReadWorld: true, canReadSiblingCards: true, canUseBrowser, canUseComputerUse, canUseFreelancer }
  }
  if ((card.level === 'L7' && card.hierarchy === 'observer') || (card.level === 'L8' && card.hierarchy === 'identity')) {
    return { workDomain: 'president', allowedTools: '*', deniedTools: [], canReadWorld: true, canReadSiblingCards: true, canUseBrowser, canUseComputerUse, canUseFreelancer }
  }
  if (workDomain === 'pm') {
    return { workDomain, allowedTools: '*', deniedTools: PM_DENIED_TOOLS, canReadWorld: true, canReadSiblingCards: false, canUseBrowser, canUseComputerUse, canUseFreelancer }
  }
  if (workDomain === 'dm' || workDomain === 'content') {
    return { workDomain, allowedTools: '*', deniedTools: DM_DENIED_TOOLS, canReadWorld: true, canReadSiblingCards: false, canUseBrowser, canUseComputerUse, canUseFreelancer }
  }
  return { workDomain, allowedTools: '*', deniedTools: LEAF_DENIED_TOOLS, canReadWorld: true, canReadSiblingCards: false, canUseBrowser, canUseComputerUse, canUseFreelancer }
}

export function isToolAllowedByRole(toolName: string | undefined, policy: RolePolicy): boolean {
  if (!toolName) return true
  if (toolName.startsWith('browser_use_') && !policy.canUseBrowser) return false
  if (toolName.startsWith('computer_use_') && !policy.canUseComputerUse) return false
  if (toolName.startsWith('freelancer_') && policy.canUseFreelancer === false) return false
  if (policy.deniedTools.includes(toolName)) return false
  if (policy.allowedTools !== '*' && !policy.allowedTools.includes(toolName)) return false
  return true
}
