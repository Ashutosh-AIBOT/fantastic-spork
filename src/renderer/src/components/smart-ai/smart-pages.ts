import { PAGES } from '../../../../shared/person-pages'

/** The sidebar of a Smart AI card, in order: Start, Smart AI, Life, Ways to earn, Money, Journey, and My Computer at the end. */
export interface SmartRow { id: string; group: string; title: string; icon: string; kind: 'page' | 'xomni' | 'tab' }
const PAGE_ROWS: readonly SmartRow[] = PAGES.map((p): SmartRow => ({ id: p.id, group: p.group, title: p.title, icon: p.icon, kind: 'page' }))
const SMART_AI_ROWS: readonly SmartRow[] = [
  { id: 'xomni', group: 'Smart AI', title: 'Xomni', icon: '🪐', kind: 'xomni' },
  { id: 'hermes', group: 'Smart AI', title: 'Hermes', icon: '🪽', kind: 'tab' },
  { id: 'paperclip', group: 'Smart AI', title: 'Paperclip', icon: '📎', kind: 'tab' },
  { id: 'openclaw', group: 'Smart AI', title: 'OpenClaw', icon: '🦞', kind: 'tab' }
]
const HUB_ROWS: readonly SmartRow[] = [
  { id: 'profile-cards-hub', group: 'Profile cards hub', title: 'All Profile Cards', icon: '🗂️', kind: 'page' }
]
const MY_COMPUTER_ROWS: readonly SmartRow[] = [
  { id: 'system-health', group: 'My Computer', title: 'System health', icon: '🩺', kind: 'tab' },
  { id: 'computer-storage', group: 'My Computer', title: 'Space & Disk', icon: '💾', kind: 'page' },
  { id: 'computer-security', group: 'My Computer', title: 'Security & Repos', icon: '🛡️', kind: 'page' }
]
/** Order: Start, Smart AI, Life, Individual Profile cards, Profile cards hub, Money, Journey, My Computer. */
export const SMART_ROWS: readonly SmartRow[] = [
  ...PAGE_ROWS.filter((r) => r.group === 'Start'),
  ...SMART_AI_ROWS,
  ...PAGE_ROWS.filter((r) => r.group === 'Life' || r.group === 'Individual Profile cards'),
  ...HUB_ROWS,
  ...PAGE_ROWS.filter((r) => r.group !== 'Start' && r.group !== 'Life' && r.group !== 'Individual Profile cards'),
  ...MY_COMPUTER_ROWS
]
export const PAGE_KEY = 'smart:'
/** The person a Voids Plans Profile Home card belongs to (`vp-thiago-card-profilehome` → `thiago`), or null for any other card. */
export const slugOfCard = (cardId: string): string | null => /^vp-([a-z]+)-card-profilehome/.exec(cardId)?.[1] ?? null
