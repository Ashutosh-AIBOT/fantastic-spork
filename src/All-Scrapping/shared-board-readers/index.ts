import { BOARD_USERS } from '../../shared/system'
import { boardSites } from '../shared-leader-readers'

const NEW = new Set(['tr', 'es', 'mk', 'cn'])
const KNOWN = /^(gdelt|worldbank|coin|coin-info|spot|fear-greed|fx|trend|confs):?/
const split = (id: string): [string, string] | null => { const m = /^([a-z]{2})-(.+)$/.exec(id); return m && NEW.has(m[1]!) && BOARD_USERS.some((b) => b.prefix === m[1]) ? [m[1]!, m[2]!] : null }
/** True for a website of Trending, Events, Market or Country News (ids `tr-`, `es-`, `mk-`, `cn-`). */
export const isBoardSite = (id: string): boolean => split(id) !== null
/** The reader of one of their API websites; feeds (the ref is an address) go to the generic reader, links are never read. */
export function boardLoader(id: string): (() => Promise<unknown>) | undefined {
  const s = split(id); const site = s ? boardSites(s[0])[s[1]] : undefined
  if (!site || site.kind === 'link' || /^https?:/.test(site.ref) || !KNOWN.test(site.ref)) return undefined
  return () => import('./boards')
}
