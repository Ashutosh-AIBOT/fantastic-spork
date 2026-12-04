import { PAGES } from '../../../../shared/person-pages'

/** T-40 sidebar order: Home, Smart AI, Cards, Life, Toolbox, (Profile Home: My Computer, Safety, Maintenance), Settings. */
export interface SmartRow { id: string; group: string; title: string; icon: string; kind: 'page' | 'xomni' | 'tab' }
export const HOME_GROUP = 'Home'
export const SMART_AI_GROUP = 'Smart AI'
export const CARDS_GROUP = 'Cards'
export const SCOPE_GROUP = CARDS_GROUP
export const LIFE_GROUP = 'Life'
export const TOOLBOX_GROUP = 'Toolbox'
export const SETTINGS_GROUP = 'Settings'
export const REPORT_GROUP = 'Report Centre'
export const WORKSPACE_GROUP = 'Xomni Workspace'

// In the sidebar the About row stays "About" like on every card (the page itself keeps its title "About me").
const PAGE_ROWS: readonly SmartRow[] = PAGES.map((p): SmartRow => ({
  id: p.id,
  group: p.group === 'Start' ? HOME_GROUP : p.group === 'Life' ? CARDS_GROUP : p.group === 'Money' || p.group === 'Journey' ? LIFE_GROUP : p.group,
  title: p.id === 'about' && p.group === 'Start' ? 'About' : p.title,
  icon: p.icon,
  kind: 'page'
}))
const SMART_AI_ROWS: readonly SmartRow[] = [
  { id: 'xomni', group: SMART_AI_GROUP, title: 'Xomni', icon: '🪐', kind: 'xomni' },
  { id: 'hermes', group: SMART_AI_GROUP, title: 'Hermes', icon: '🪽', kind: 'tab' },
  { id: 'openclaw', group: SMART_AI_GROUP, title: 'OpenClaw', icon: '🦞', kind: 'tab' },
  { id: 'openfang', group: SMART_AI_GROUP, title: 'OpenFang', icon: '🐍', kind: 'tab' },
  { id: 'paperclip', group: SMART_AI_GROUP, title: 'Paperclip', icon: '📎', kind: 'tab' },
  { id: 'code-server', group: SMART_AI_GROUP, title: 'VS Code', icon: '💻', kind: 'tab' },
  { id: 'card-mcp', group: SMART_AI_GROUP, title: 'MCP', icon: '🧩', kind: 'page' },
  { id: 'card-cua-hub', group: SMART_AI_GROUP, title: 'Computer Use Hub', icon: '🖥️', kind: 'page' },
  { id: 'card-xomni-stats', group: SMART_AI_GROUP, title: 'Xomni stats', icon: '📊', kind: 'page' },
  { id: 'card-agent-lane', group: SMART_AI_GROUP, title: 'Code lane', icon: '🧬', kind: 'page' }
]
/** The Report Centre group of every card (Profile Home too): what Xomni did, goals progress, best jobs, leads. */
const REPORT_ROWS: readonly SmartRow[] = [
  { id: 'card-report-work', group: REPORT_GROUP, title: 'Xomni Work', icon: '🤖', kind: 'page' },
  { id: 'card-report-goals', group: REPORT_GROUP, title: 'Goals progress', icon: '🎯', kind: 'page' },
  { id: 'card-report-jobs', group: REPORT_GROUP, title: 'Best jobs', icon: '💼', kind: 'page' },
  { id: 'card-report-leads', group: REPORT_GROUP, title: 'Leads', icon: '🧲', kind: 'page' }
]
/** The Knowledge Desk group: what this profile's agents kept. */
export const DESK_GROUP = 'Knowledge Desk'
/** Orbit Mirror: the last dropdown, pinned under the Toolbox. */
export const MIRROR_GROUP = 'Orbit Mirror'
const MIRROR_ROWS: readonly SmartRow[] = [
  { id: 'card-mirror-today', group: MIRROR_GROUP, title: 'Today analysis', icon: '📈', kind: 'page' },
  { id: 'card-mirror-history', group: MIRROR_GROUP, title: 'History', icon: '🗓️', kind: 'page' }
]
const DESK_ROWS: readonly SmartRow[] = [
  { id: 'card-desk-news', group: DESK_GROUP, title: 'Today news', icon: '📰', kind: 'page' },
  { id: 'card-desk-important', group: DESK_GROUP, title: 'Important info', icon: '⭐', kind: 'page' },
  { id: 'card-desk-critical', group: DESK_GROUP, title: 'Critical learning', icon: '🚨', kind: 'page' },
  { id: 'card-desk-history', group: DESK_GROUP, title: 'History', icon: '🗓️', kind: 'page' }
]
/** The Scraper Controller group: Control first, then one page per family. */
export const SCRAPER_GROUP = 'Scraper Controller'
const SCRAPER_ROWS: readonly SmartRow[] = [
  { id: 'card-sc-control', group: SCRAPER_GROUP, title: 'Control', icon: '🎛️', kind: 'page' },
  { id: 'card-sc-jobs', group: SCRAPER_GROUP, title: 'Jobs scrapers', icon: '💼', kind: 'page' },
  { id: 'card-sc-companies', group: SCRAPER_GROUP, title: 'Company info', icon: '🏢', kind: 'page' },
  { id: 'card-sc-events', group: SCRAPER_GROUP, title: 'Events info', icon: '📅', kind: 'page' },
  { id: 'card-sc-leads', group: SCRAPER_GROUP, title: 'Leads', icon: '🧲', kind: 'page' },
  { id: 'card-sc-news', group: SCRAPER_GROUP, title: 'News & domains', icon: '📰', kind: 'page' },
  { id: 'card-sc-github', group: SCRAPER_GROUP, title: 'GitHub & cleaning', icon: '☁️', kind: 'page' }
]
/** The Xomni Workspace group: "All items"; each item pinned to the card adds its own row (SmartAiRows). */
const WORKSPACE_ROWS: readonly SmartRow[] = [
  { id: 'card-workspace', group: WORKSPACE_GROUP, title: 'All items', icon: '🗂️', kind: 'page' },
  { id: 'card-workspace-skills', group: WORKSPACE_GROUP, title: 'Skills & Evolution', icon: '🧬', kind: 'page' },
  { id: 'card-workspace-issues', group: WORKSPACE_GROUP, title: 'Issues & Improvements', icon: '🩺', kind: 'page' },
  { id: 'card-workspace-files', group: WORKSPACE_GROUP, title: 'Agent Files', icon: '📁', kind: 'page' }
]
/** The Toolbox group of every card: what Xomni of this card may use (free APIs, MCP servers, connectors). */
const TOOLBOX_ROWS: readonly SmartRow[] = [
  { id: 'card-toolbox-apis', group: TOOLBOX_GROUP, title: 'Free APIs', icon: '🔌', kind: 'page' },
  { id: 'card-toolbox-mcp', group: TOOLBOX_GROUP, title: 'MCP servers', icon: '🧩', kind: 'page' },
  { id: 'card-toolbox-connectors', group: TOOLBOX_GROUP, title: 'Connectors', icon: '🐙', kind: 'page' }
]
const COMMON_START: readonly SmartRow[] = [
  { id: 'card-permissions', group: HOME_GROUP, title: 'Permissions', icon: '🛂', kind: 'page' },
  { id: 'card-schedules', group: HOME_GROUP, title: 'Schedules & checks', icon: '⏰', kind: 'page' }
]
const CARDS_HUB_ROWS: readonly SmartRow[] = [
  { id: 'profile-cards-hub', group: CARDS_GROUP, title: 'All Profile Cards', icon: '🗂️', kind: 'page' }
]
const SETTINGS_ROWS: readonly SmartRow[] = [
  { id: 'card-keys', group: SETTINGS_GROUP, title: 'Keys & access', icon: '🔑', kind: 'page' },
  { id: 'card-logs', group: SETTINGS_GROUP, title: 'Card logs', icon: '📜', kind: 'page' }
]
export const SMART_ROWS: readonly SmartRow[] = [
  ...PAGE_ROWS.filter((r) => r.group === HOME_GROUP),
  ...COMMON_START,
  ...SMART_AI_ROWS,
  ...REPORT_ROWS,
  ...DESK_ROWS,
  ...SCRAPER_ROWS,
  ...WORKSPACE_ROWS,
  ...CARDS_HUB_ROWS,
  ...PAGE_ROWS.filter((r) => r.group === CARDS_GROUP),
  ...PAGE_ROWS.filter((r) => r.group === LIFE_GROUP),
  ...TOOLBOX_ROWS,
  ...SETTINGS_ROWS,
  ...MIRROR_ROWS
]
export const PAGE_KEY = 'smart:'
/** The person a Voids Plans Profile Home card belongs to (`vp-thiago-card-profilehome` → `thiago`), or null for any other card. */
export const slugOfCard = (cardId: string): string | null => /^vp-([a-z]+)-card-profilehome/.exec(cardId)?.[1] ?? null
