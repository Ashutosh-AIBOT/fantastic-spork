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

export function resolveRolePolicy(card?: CardRoleSubject): RolePolicy {
  const workDomain = inferWorkDomain(card)
  if (!card || card.level === 'L1' || card.level === 'L11') {
    return {
      workDomain: 'president',
      allowedTools: '*',
      deniedTools: [],
      canReadWorld: true,
      canReadSiblingCards: true
    }
  }
  if ((card.level === 'L7' && card.hierarchy === 'observer') || (card.level === 'L8' && card.hierarchy === 'identity')) {
    return {
      workDomain: 'president',
      allowedTools: '*',
      deniedTools: [],
      canReadWorld: true,
      canReadSiblingCards: true
    }
  }
  if (workDomain === 'pm') {
    return {
      workDomain,
      allowedTools: '*',
      deniedTools: PM_DENIED_TOOLS,
      canReadWorld: true,
      canReadSiblingCards: false
    }
  }
  if (workDomain === 'dm' || workDomain === 'content') {
    return {
      workDomain,
      allowedTools: '*',
      deniedTools: DM_DENIED_TOOLS,
      canReadWorld: true,
      canReadSiblingCards: false
    }
  }
  return {
    workDomain,
    allowedTools: '*',
    deniedTools: LEAF_DENIED_TOOLS,
    canReadWorld: true,
    canReadSiblingCards: false
  }
}

export function isToolAllowedByRole(toolName: string | undefined, policy: RolePolicy): boolean {
  if (!toolName) return true
  if (policy.deniedTools.includes(toolName)) return false
  if (policy.allowedTools !== '*' && !policy.allowedTools.includes(toolName)) return false
  return true
}
