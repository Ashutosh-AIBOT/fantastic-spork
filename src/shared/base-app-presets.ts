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

/** NotebookLM, opened as a tab of a Content Creation card; the NotebookLM Studio suite attaches its desk to this address. */
/** The agents of a Smart AI card: each is a tab at the agent's own address on this laptop. */
export const HERMES_ITEM: BaseAppPresetItem = { id: 'hermes', name: 'Hermes', type: 'link', url: 'http://127.0.0.1:9119/', icon: '🪽' }
export const PAPERCLIP_ITEM: BaseAppPresetItem = { id: 'paperclip', name: 'Paperclip', type: 'link', url: 'http://127.0.0.1:3100/', icon: '📎' }
export const OPENCLAW_ITEM: BaseAppPresetItem = { id: 'openclaw', name: 'OpenClaw', type: 'link', url: 'http://127.0.0.1:18789/', icon: '🦞' }
export const OPENFANG_ITEM: BaseAppPresetItem = { id: 'openfang', name: 'OpenFang', type: 'link', url: 'http://127.0.0.1:4200/', icon: '🐍' }
export const CODE_SERVER_ITEM: BaseAppPresetItem = { id: 'code-server', name: 'VS Code', type: 'link', url: 'http://127.0.0.1:8080/', icon: '💻' }
/** The System health page of this laptop (served by the app itself, to this laptop only). */
export const HEALTH_ITEM: BaseAppPresetItem = { id: 'system-health', name: 'System health', type: 'link', url: 'http://127.0.0.1:47321/health', icon: '🩺' }
export const NOTEBOOKLM_ITEM: BaseAppPresetItem = { id: 'notebooklm', name: suiteName('notebooklm'), type: 'link', url: 'https://notebooklm.google.com', icon: suiteIcon('notebooklm') }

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

/** Every job portal the Auto Job Apply card can show as a tab. */
export const JOB_PORTAL_ITEMS: BaseAppPresetItem[] = [
  { id: 'naukri', name: 'Naukri', type: 'link', url: 'https://www.naukri.com', icon: '💼' },
  { id: 'linkedin', name: 'LinkedIn Jobs', type: 'link', url: 'https://www.linkedin.com/jobs', icon: '🔗' },
  { id: 'indeed', name: 'Indeed', type: 'link', url: 'https://in.indeed.com', icon: '🔎' },
  { id: 'unstop', name: 'Unstop', type: 'link', url: 'https://unstop.com/jobs', icon: '🚀' },
  { id: 'internshala', name: 'Internshala', type: 'link', url: 'https://internshala.com/jobs/', icon: '🎓' },
  { id: 'foundit', name: 'Foundit', type: 'link', url: 'https://www.foundit.in', icon: '🕵️' },
  { id: 'shine', name: 'Shine', type: 'link', url: 'https://www.shine.com', icon: '✨' },
  { id: 'timesjobs', name: 'TimesJobs', type: 'link', url: 'https://www.timesjobs.com', icon: '📰' },
  { id: 'instahyre', name: 'Instahyre', type: 'link', url: 'https://www.instahyre.com', icon: '🤝' }
]

/** The five starting layouts of an Auto Job Apply card (the same keys as the Freelancer options). The Dashboard and the Agent are always there. */
export type JobLayoutKey = BaseAppLayoutKey
export const DEFAULT_JOB_LAYOUT: JobLayoutKey = 'extended'
const portals = (...ids: string[]): BaseAppPresetItem[] => ids.map((id) => JOB_PORTAL_ITEMS.find((p) => p.id === id)!)
const AI_TOOLS: BaseAppPresetItem[] = [
  { id: 'claude', name: 'Claude', type: 'link', url: 'https://claude.ai', icon: '🤖' },
  { id: 'chatgpt', name: 'ChatGPT', type: 'link', url: 'https://chatgpt.com', icon: '✨' }
]
export const JOB_LAYOUTS: Record<JobLayoutKey, BaseAppPresetItem[]> = {
  none: [],
  standard: portals('naukri', 'linkedin', 'indeed'),
  extended: [...JOB_PORTAL_ITEMS],
  full: [...JOB_PORTAL_ITEMS, ...AI_TOOLS],
  focus: portals('internshala', 'unstop', 'naukri', 'indeed')
}
export const JOB_LAYOUT_OPTIONS: ReadonlyArray<{ value: JobLayoutKey; label: string }> = [
  { value: 'none', label: 'Option 0: Minimal (Dashboard + Agent only, no portal tabs)' },
  { value: 'standard', label: 'Option 1: Top 3 (Naukri, LinkedIn Jobs, Indeed)' },
  { value: 'extended', label: 'Option 2 (Default): All portals (Naukri, LinkedIn, Indeed, Unstop, Internshala, Foundit, Shine, TimesJobs, Instahyre)' },
  { value: 'full', label: 'Option 3: All portals + AI tools (Claude, ChatGPT)' },
  { value: 'focus', label: 'Option 4: Fresher Focus (Internshala, Unstop, Naukri, Indeed)' }
]

/** The tabs a card shows: an Auto Job Apply card uses its own job layout, other cards the chosen layout. */
export function layoutItemsFor(layout: BaseAppLayoutKey | undefined, cardType?: string | null, jobLayout?: JobLayoutKey): BaseAppPresetItem[] {
  if (cardType === 'smart_ai') return layout === 'none' ? [] : [HERMES_ITEM, OPENCLAW_ITEM, OPENFANG_ITEM, PAPERCLIP_ITEM, CODE_SERVER_ITEM, HEALTH_ITEM] // a Smart AI card: Hermes, OpenClaw, OpenFang, Paperclip, VS Code (code-server) and System health
  if (layout === 'none') return []
  const base =
    cardType === 'content_creation'
      ? [...getBaseLayoutItems(layout), NOTEBOOKLM_ITEM]
      : cardType === 'auto_job_apply'
        ? JOB_LAYOUTS[jobLayout ?? DEFAULT_JOB_LAYOUT] ?? JOB_LAYOUTS[DEFAULT_JOB_LAYOUT]
        : getBaseLayoutItems(layout)
  const seen = new Set(base.map((i) => i.id))
  const agents = [HERMES_ITEM, PAPERCLIP_ITEM, OPENCLAW_ITEM].filter((a) => !seen.has(a.id))
  return [...base, ...agents]
}

/** Any built-in tab by id: found in every layout and in the job portals. */
export function findPresetItem(id: string): BaseAppPresetItem | undefined {
  return [...Object.values(BASE_APP_PRESETS).flat(), ...JOB_PORTAL_ITEMS, NOTEBOOKLM_ITEM, HERMES_ITEM, PAPERCLIP_ITEM, OPENCLAW_ITEM, OPENFANG_ITEM, CODE_SERVER_ITEM, HEALTH_ITEM].find((p) => p.id === id)
}

export function getBaseLayoutItems(layout: BaseAppLayoutKey = DEFAULT_BASE_APP_LAYOUT): BaseAppPresetItem[] {
  return BASE_APP_PRESETS[layout] ?? BASE_APP_PRESETS[DEFAULT_BASE_APP_LAYOUT]
}

