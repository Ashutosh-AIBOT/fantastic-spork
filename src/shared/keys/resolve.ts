/** The API key a tab, card or the whole app can set. The most specific one wins. */
export type KeyLevel = 'tab' | 'card' | 'global' | 'none'

export interface KeyCandidates {
  tab?: string | null
  card?: string | null
  global?: string | null
}

export interface ResolvedKey {
  level: KeyLevel
  key: string | null
}

const clean = (v: string | null | undefined): string | null => {
  const t = typeof v === 'string' ? v.replace(/[\r\n]/g, '').trim() : ''
  return t ? t : null
}

/** Tab key first, then the card's key, then the global key. Blank values count as not set. */
export function resolveKeyLevel(c: KeyCandidates): ResolvedKey {
  const tab = clean(c.tab)
  if (tab) return { level: 'tab', key: tab }
  const card = clean(c.card)
  if (card) return { level: 'card', key: card }
  const global = clean(c.global)
  if (global) return { level: 'global', key: global }
  return { level: 'none', key: null }
}

export const KEY_LEVEL_LABEL: Record<KeyLevel, string> = {
  tab: 'This tab',
  card: 'This project card',
  global: 'Global settings',
  none: 'Not configured'
}
