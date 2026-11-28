import type { SearchProvider, SearchResult } from './provider'
export const MAX_QUERY = 300
/** The text that may leave the laptop: the owner's names and other private words removed, spaces collapsed, at most 300 characters cut at a word boundary. */
export function cleanQuery(question: string, privateWords: readonly string[]): string {
  let t = question
  for (const w of [...privateWords].filter((x) => x.trim().length > 1).sort((a, b) => b.length - a.length)) t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:'s)?(?![\\p{L}\\p{N}])`, 'giu'), ' ')
  t = t.replace(/\s+/g, ' ').trim()
  if (t.length <= MAX_QUERY) return t
  const head = t.slice(0, MAX_QUERY); const at = head.lastIndexOf(' '); return (at > 150 ? head.slice(0, at) : head).trim()
}
export interface AuditLine { at: number; provider: string; queryChars: number }
/** Wraps a provider: every outbound call is cleaned and logged by length only (never the query text). */
export function guarded(p: SearchProvider, privateWords: () => readonly string[], audit: (l: AuditLine) => void, now: () => number = Date.now): SearchProvider {
  return { name: p.name, async search(q, limit, signal): Promise<SearchResult[]> { const c = cleanQuery(q, privateWords()); if (!c) throw new Error('Nothing is left of the question to search for after private words were removed.'); audit({ at: now(), provider: p.name, queryChars: c.length }); return p.search(c, limit, signal) } }
}
