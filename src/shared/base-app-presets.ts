import type { AppId } from './contracts/profiles'
import { suiteIcon, suiteName } from './suites'
export interface BaseAppPresetItem {
  id: string
  name: string
  type: 'app' | 'link'
  appId?: AppId
  url?: string
  icon?: string
}

export type BaseAppLayoutKey = 'none' | 'standard' | 'extended' | 'full' | 'focus'

/** Layout a new install starts with (Option 2: Extended). Code that needs a literal fallback must equal this. */
export const DEFAULT_BASE_APP_LAYOUT: BaseAppLayoutKey = 'extended'

/** A built-in chat app entry; name and icon come from the suite registry. */
const appItem = (id: AppId): BaseAppPresetItem => ({ id, name: suiteName(id), type: 'app', appId: id, icon: suiteIcon(id) })

/** The AgentWork portal, opened as a card tab; the AgentWork suite attaches its controls to this address. */
const AGENTWORK_ITEM: BaseAppPresetItem = {
  id: 'agentwork',
  name: suiteName('agentwork'),
  type: 'link',
  url: 'https://agents.excellencetechnologies.in',
  icon: suiteIcon('agentwork')
}

export const BASE_APP_PRESETS: Record<BaseAppLayoutKey, BaseAppPresetItem[]> = {
  none: [],
  standard: [
    appItem('slack'),
    appItem('teams'),
    appItem('whatsapp')
  ],
  extended: [
    appItem('slack'),
    appItem('teams'),
    appItem('whatsapp'),
    { id: 'claude', name: 'Claude', type: 'link', url: 'https://claude.ai', icon: '🤖' },
    { id: 'chatgpt', name: 'ChatGPT', type: 'link', url: 'https://chatgpt.com', icon: '✨' },
    AGENTWORK_ITEM
  ],
  full: [
    appItem('slack'),
    appItem('teams'),
    appItem('whatsapp'),
    { id: 'claude', name: 'Claude', type: 'link', url: 'https://claude.ai', icon: '🤖' },
    { id: 'chatgpt', name: 'ChatGPT', type: 'link', url: 'https://chatgpt.com', icon: '✨' },
    AGENTWORK_ITEM,
    { id: 'perplexity', name: 'Perplexity', type: 'link', url: 'https://perplexity.ai', icon: '🔍' },
    { id: 'github', name: 'GitHub', type: 'link', url: 'https://github.com', icon: '🐙' },
    { id: 'notion', name: 'Notion', type: 'link', url: 'https://notion.so', icon: '📝' },
    { id: 'linear', name: 'Linear', type: 'link', url: 'https://linear.app', icon: '📐' }
  ],
  /** Option 4: AI tools and notes only, no chat apps. */
  focus: [
    { id: 'claude', name: 'Claude', type: 'link', url: 'https://claude.ai', icon: '🤖' },
    { id: 'chatgpt', name: 'ChatGPT', type: 'link', url: 'https://chatgpt.com', icon: '✨' },
    { id: 'perplexity', name: 'Perplexity', type: 'link', url: 'https://perplexity.ai', icon: '🔍' },
    AGENTWORK_ITEM,
    { id: 'notion', name: 'Notion', type: 'link', url: 'https://notion.so', icon: '📝' }
  ]
}

/** Tabs of an Auto Job Apply card: the job portals only. No Slack, Teams or WhatsApp; the Dashboard and the Agent are always there. */
export const JOB_PORTAL_ITEMS: BaseAppPresetItem[] = [
  { id: 'naukri', name: 'Naukri', type: 'link', url: 'https://www.naukri.com', icon: '💼' },
  { id: 'linkedin', name: 'LinkedIn Jobs', type: 'link', url: 'https://www.linkedin.com/jobs', icon: '🔗' },
  { id: 'unstop', name: 'Unstop', type: 'link', url: 'https://unstop.com/jobs', icon: '🚀' },
  { id: 'internshala', name: 'Internshala', type: 'link', url: 'https://internshala.com/jobs/', icon: '🎓' },
  { id: 'foundit', name: 'Foundit', type: 'link', url: 'https://www.foundit.in', icon: '🔎' },
  { id: 'shine', name: 'Shine', type: 'link', url: 'https://www.shine.com', icon: '✨' },
  { id: 'timesjobs', name: 'TimesJobs', type: 'link', url: 'https://www.timesjobs.com', icon: '📰' },
  { id: 'instahyre', name: 'Instahyre', type: 'link', url: 'https://www.instahyre.com', icon: '🤝' }
]

/** The tabs a card shows: its own set for an Auto Job Apply card, otherwise the chosen layout. */
export function layoutItemsFor(layout: BaseAppLayoutKey | undefined, cardType?: string | null): BaseAppPresetItem[] {
  return cardType === 'auto_job_apply' ? JOB_PORTAL_ITEMS : getBaseLayoutItems(layout)
}

/** Any built-in tab by id: found in every layout and in the job portals. */
export function findPresetItem(id: string): BaseAppPresetItem | undefined {
  return [...Object.values(BASE_APP_PRESETS).flat(), ...JOB_PORTAL_ITEMS].find((p) => p.id === id)
}

export function getBaseLayoutItems(layout: BaseAppLayoutKey = DEFAULT_BASE_APP_LAYOUT): BaseAppPresetItem[] {
  return BASE_APP_PRESETS[layout] ?? BASE_APP_PRESETS[DEFAULT_BASE_APP_LAYOUT]
}

