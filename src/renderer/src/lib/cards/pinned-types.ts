import { useState } from 'react'

/** P17: the card types a Profile Home pinned, in the person's order (browser storage; guarded, a convenience only). */
const KEY = (cardId: string): string => `cosmic:pinned-types:${cardId}`
const read = (cardId: string): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY(cardId)) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] } }

/** Pinned first (in order), then the types in use, then the rest ("More"). Nothing is ever removed. */
export function orderTypes<T extends { id: string }>(types: readonly T[], pinned: readonly string[], used: (id: string) => boolean): { pinned: T[]; used: T[]; more: T[] } {
  const byId = new Map(types.map((t) => [t.id, t]))
  const p = pinned.map((id) => byId.get(id)).filter((t): t is T => Boolean(t))
  const rest = types.filter((t) => !pinned.includes(t.id))
  return { pinned: p, used: rest.filter((t) => used(t.id)), more: rest.filter((t) => !used(t.id)) }
}

/** Moves `id` to where `before` is (drag and drop); returns the new order. */
export function moveBefore(order: readonly string[], id: string, before: string): string[] {
  if (id === before) return [...order]
  const without = order.filter((x) => x !== id)
  const at = without.indexOf(before)
  return at === -1 ? [...without, id] : [...without.slice(0, at), id, ...without.slice(at)]
}

export function usePinnedTypes(cardId: string): { pinned: string[]; togglePin: (id: string) => void; move: (id: string, before: string) => void } {
  const [pinned, setPinned] = useState<string[]>(() => read(cardId))
  const save = (next: string[]): void => { setPinned(next); try { localStorage.setItem(KEY(cardId), JSON.stringify(next)) } catch { /* convenience only */ } }
  return {
    pinned,
    togglePin: (id) => save(pinned.includes(id) ? pinned.filter((x) => x !== id) : [...pinned, id]),
    move: (id, before) => save(moveBefore(pinned, id, before))
  }
}
