import { PAGES } from '../../../../shared/person-pages'

/** The sidebar of a Smart AI card, in order: the pages of the old profile Home (Start, Life, Ways to earn, Money, Journey), with Smart AI (Xomni and the four tabs that are live pages) right after Start. `kind: 'page'` shows in the card middle (key `smart:<id>`), `kind: 'xomni'` is the card agent, `kind: 'tab'` is a live page at its own address (key `c:preset:<id>`). */
export interface SmartRow { id: string; group: string; title: string; icon: string; kind: 'page' | 'xomni' | 'tab' }
const PAGE_ROWS: readonly SmartRow[] = PAGES.map((p): SmartRow => ({ id: p.id, group: p.group, title: p.title, icon: p.icon, kind: 'page' }))
const SMART_AI_ROWS: readonly SmartRow[] = [
  { id: 'xomni', group: 'Smart AI', title: 'Xomni', icon: '🪐', kind: 'xomni' },
  { id: 'hermes', group: 'Smart AI', title: 'Hermes', icon: '🪽', kind: 'tab' },
  { id: 'paperclip', group: 'Smart AI', title: 'Paperclip', icon: '📎', kind: 'tab' },
  { id: 'openclaw', group: 'Smart AI', title: 'OpenClaw', icon: '🦞', kind: 'tab' },
  { id: 'system-health', group: 'Smart AI', title: 'System health', icon: '🩺', kind: 'tab' }
]
/** Order: Start, then Smart AI, then Life, Ways to earn, Money, Journey. */
export const SMART_ROWS: readonly SmartRow[] = [...PAGE_ROWS.filter((r) => r.group === 'Start'), ...SMART_AI_ROWS, ...PAGE_ROWS.filter((r) => r.group !== 'Start')]
export const PAGE_KEY = 'smart:'
/** The person a Voids Plans Profile Home card belongs to (`vp-thiago-card-profilehome` → `thiago`), or null for any other card. */
export const slugOfCard = (cardId: string): string | null => /^vp-([a-z]+)-card-profilehome/.exec(cardId)?.[1] ?? null
