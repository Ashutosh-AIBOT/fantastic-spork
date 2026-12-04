import type { CardLevelId } from './card-levels'

/** Canonical AI assistant name per hierarchy level (Xomni is exclusive to L1 The Void; Chérie is under L9 Observer). */
export const LEVEL_AI_NAMES: Record<CardLevelId, string> = {
  L1: 'Xomni',
  L2: 'Aether',
  L3: 'Nebula',
  L4: 'Orion',
  L5: 'Solis',
  L6: 'Gaia',
  L7: 'Astra',
  L8: 'Lyra',
  L9: 'Observer',
  L10: 'Chérie',
  L11: 'Chérie',
  L12: 'Chérie'
}

export const CARD_AI_NAME_EVENT = 'cosmic:card-ai-name-changed'
const STORAGE_PREFIX = 'cosmic:card-ai-name:'

export function readCustomAiName(cardId?: string): string | undefined {
  if (!cardId || typeof localStorage === 'undefined') return undefined
  try {
    const v = localStorage.getItem(`${STORAGE_PREFIX}${cardId}`)?.trim()
    return v || undefined
  } catch {
    return undefined
  }
}

export function saveCustomAiName(cardId: string, name: string): void {
  if (!cardId || typeof localStorage === 'undefined') return
  const clean = name.trim().slice(0, 32)
  try {
    if (clean) localStorage.setItem(`${STORAGE_PREFIX}${cardId}`, clean)
    else localStorage.removeItem(`${STORAGE_PREFIX}${cardId}`)
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CARD_AI_NAME_EVENT, { detail: { cardId, name: clean } }))
  } catch { /* ignore */ }
}

/** Resolves the display & voice AI name for a card level or custom override. */
export function resolveCardAiName(opts: { level?: CardLevelId | 'app'; cardId?: string; customName?: string }): string {
  const custom = opts.customName?.trim() || readCustomAiName(opts.cardId)
  if (custom) return custom
  if (!opts.level || opts.level === 'app') return 'Xomni'
  if (opts.level in LEVEL_AI_NAMES) return LEVEL_AI_NAMES[opts.level]
  return 'Chérie'
}

