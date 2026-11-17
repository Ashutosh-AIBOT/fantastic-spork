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

export function getBaseLayoutItems(layout: BaseAppLayoutKey = DEFAULT_BASE_APP_LAYOUT): BaseAppPresetItem[] {
  return BASE_APP_PRESETS[layout] ?? BASE_APP_PRESETS[DEFAULT_BASE_APP_LAYOUT]
}

