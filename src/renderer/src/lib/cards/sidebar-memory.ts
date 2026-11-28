import { useEffect, useState } from 'react'

/**
 * P17: which sidebar groups the person folded, remembered per card (browser storage; a convenience only, so every
 * read and write is guarded and the sidebar works without it).
 */
const KEY = (cardId: string): string => `cosmic:sidebar-collapsed:${cardId}`

export function readCollapsed(cardId: string): Record<string, boolean> {
  try { const v = JSON.parse(localStorage.getItem(KEY(cardId)) ?? '{}') as unknown; return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, boolean>) : {} } catch { return {} }
}

export function useCollapsedGroups(cardId: string): [Record<string, boolean>, (group: string, defaultCollapsed?: boolean) => void] {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => readCollapsed(cardId))
  useEffect(() => { setCollapsed(readCollapsed(cardId)) }, [cardId])
  const toggle = (group: string, defaultCollapsed = false): void => setCollapsed((prev) => {
    const next = { ...prev, [group]: !(prev[group] ?? defaultCollapsed) }
    try { localStorage.setItem(KEY(cardId), JSON.stringify(next)) } catch { /* convenience only */ }
    return next
  })
  return [collapsed, toggle]
}

/** P17 search inside a card: does a row match what was typed (case- and accent-insensitive, every word)? */
export function matchesQuery(label: string, query: string): boolean {
  const norm = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const words = norm(query).split(/\s+/).filter(Boolean)
  const hay = norm(label)
  return words.every((w) => hay.includes(w))
}
