import { PAGES } from '../../../../shared/person-pages'

/** The sidebar of a Smart AI card, in order: Start, Smart AI, Life, Ways to earn, Money, Journey (Profile Home adds its laptop dropdowns after). */
export interface SmartRow { id: string; group: string; title: string; icon: string; kind: 'page' | 'xomni' | 'tab' }
const PAGE_ROWS: readonly SmartRow[] = PAGES.map((p): SmartRow => ({ id: p.id, group: p.group, title: p.title, icon: p.icon, kind: 'page' }))
const SMART_AI_ROWS: readonly SmartRow[] = [
  { id: 'xomni', group: 'Smart AI', title: 'Xomni', icon: '🪐', kind: 'xomni' },
  { id: 'hermes', group: 'Smart AI', title: 'Hermes', icon: '🪽', kind: 'tab' },
  { id: 'paperclip', group: 'Smart AI', title: 'Paperclip', icon: '📎', kind: 'tab' },
  { id: 'openclaw', group: 'Smart AI', title: 'OpenClaw', icon: '🦞', kind: 'tab' },
  { id: 'card-mcp', group: 'Smart AI', title: 'MCP & access', icon: '🔌', kind: 'page' }
]
/** P13 rows every card has: Permissions and Schedules & checks in Start (after About), Logs as the last group. */
const COMMON_START: readonly SmartRow[] = [
  { id: 'card-permissions', group: 'Start', title: 'Permissions', icon: '🛂', kind: 'page' },
  { id: 'card-schedules', group: 'Start', title: 'Schedules & checks', icon: '⏰', kind: 'page' }
]
const LOGS_ROWS: readonly SmartRow[] = [
  { id: 'card-keys', group: 'Keys & access', title: 'Keys & access', icon: '🔑', kind: 'page' },
  { id: 'card-logs', group: 'Logs', title: 'Card logs', icon: '📜', kind: 'page' }
]
const HUB_ROWS: readonly SmartRow[] = [
  { id: 'profile-cards-hub', group: 'Profile cards hub', title: 'All Profile Cards', icon: '🗂️', kind: 'page' }
]
/** Order: Start, Smart AI, Life, Individual Profile cards, Profile cards hub, Money, Journey, then (Profile Home only) the laptop sections (computer-rows.ts), and Logs last. */
export const SMART_ROWS: readonly SmartRow[] = [
  ...PAGE_ROWS.filter((r) => r.group === 'Start'),
  ...COMMON_START,
  ...SMART_AI_ROWS,
  ...PAGE_ROWS.filter((r) => r.group === 'Life' || r.group === 'Individual Profile cards'),
  ...HUB_ROWS,
  ...PAGE_ROWS.filter((r) => r.group !== 'Start' && r.group !== 'Life' && r.group !== 'Individual Profile cards'),
  ...LOGS_ROWS
]
export const PAGE_KEY = 'smart:'
/** The person a Voids Plans Profile Home card belongs to (`vp-thiago-card-profilehome` → `thiago`), or null for any other card. */
export const slugOfCard = (cardId: string): string | null => /^vp-([a-z]+)-card-profilehome/.exec(cardId)?.[1] ?? null
