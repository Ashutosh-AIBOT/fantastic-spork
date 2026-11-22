import type { PoliteHttp, RobotsDecision } from '../types'
interface Cached { at: number; text: string; unavailable?: boolean }
const cache = new Map<string, Cached>()
interface Rule { allow: boolean; value: string }
interface Group { agents: string[]; rules: Rule[] }
const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000
const unavailable = (reason: string): RobotsDecision => ({ allowed: false, rule: reason, degraded: true })

/** RFC 9309 group matching: consecutive User-agent lines share one group; the most
 * specific matching group wins; the longest matching rule wins and Allow wins a tie. */
export function parseRobots(text: string, path: string, userAgent = 'CosmicBrowserScraper'): RobotsDecision {
  const groups: Group[] = []
  let current: Group = { agents: [], rules: [] }
  let hasRules = false
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim()
    const i = line.indexOf(':')
    if (i < 0) continue
    const key = line.slice(0, i).trim().toLowerCase()
    const value = line.slice(i + 1).trim()
    if (key === 'user-agent') {
      if (hasRules) { groups.push(current); current = { agents: [], rules: [] }; hasRules = false }
      current.agents.push(value.toLowerCase())
    } else if (key === 'allow' || key === 'disallow') {
      hasRules = true
      current.rules.push({ allow: key === 'allow', value })
    }
  }
  if (current.agents.length) groups.push(current)
  const ua = userAgent.toLowerCase()
  const exact = groups.filter((g) => g.agents.some((a) => a !== '*' && ua.includes(a)))
  const chosen = exact.length ? exact : groups.filter((g) => g.agents.includes('*'))
  const rules = chosen.flatMap((g) => g.rules)
  let best: { allow: boolean; rule: string; len: number } | undefined
  for (const r of rules) {
    if (!r.value) continue
    if (!pathPattern(r.value).test(path)) continue
    const len = r.value.length
    if (!best || len > best.len || (len === best.len && r.allow)) {
      best = { allow: r.allow, rule: `${r.allow ? 'Allow' : 'Disallow'}: ${r.value}`, len }
    }
  }
  return best ? { allowed: best.allow, rule: best.rule } : { allowed: true }
}

/** Prefix match per RFC 9309; `*` is a wildcard, `$` anchors the end. */
function pathPattern(value: string): RegExp {
  let source = '^'
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (ch === '*') source += '.*'
    else if (ch === '$' && i === value.length - 1) source += '$'
    else source += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(source)
}

export function createRobots(http: PoliteHttp, now: () => number = Date.now, userAgent?: string) {
  return {
    async allows(url: string): Promise<RobotsDecision> {
      const u = new URL(url)
      const origin = u.origin
      const hit = cache.get(origin)
      const age = hit ? now() - hit.at : Infinity
      if (hit && age <= (hit.unavailable ? HOUR : DAY)) {
        return hit.unavailable ? unavailable('robots.txt temporarily unavailable') : parseRobots(hit.text, u.pathname + u.search, userAgent)
      }
      let res
      try {
        res = await http.get(`${origin}/robots.txt`, { timeoutMs: 20000 })
      } catch {
        cache.set(origin, { at: now(), text: '', unavailable: true })
        return unavailable('robots.txt unavailable (network error)')
      }
      if (res.status >= 500) {
        cache.set(origin, { at: now(), text: '', unavailable: true })
        return unavailable('robots.txt unavailable (5xx)')
      }
      const text = res.status >= 400 ? '' : res.body
      cache.set(origin, { at: now(), text })
      try { return parseRobots(text, u.pathname + u.search, userAgent) } catch { return { allowed: true } }
    }
  }
}
