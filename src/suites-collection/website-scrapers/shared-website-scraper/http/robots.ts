import type { PoliteHttp, RobotsDecision } from '../types'
interface Cached { at: number; text: string }
const cache = new Map<string, Cached>()
function parse(text: string, path: string): RobotsDecision {
  let applies = false
  let best: RobotsDecision = { allowed: true }
  for (const line of text.split(/\r?\n/)) {
    const [key, ...rest] = line.split(':').map((x) => x.trim())
    if (key.toLowerCase() === 'user-agent') applies = rest[0] === '*'
    if (!applies) continue
    if (key.toLowerCase() === 'disallow' && rest[0] && path.startsWith(rest[0])) best = { allowed: false, rule: `Disallow: ${rest[0]}` }
    if (key.toLowerCase() === 'allow' && rest[0] && path.startsWith(rest[0])) best = { allowed: true, rule: `Allow: ${rest[0]}` }
  }
  return best
}
export function createRobots(http: PoliteHttp, now: () => number = Date.now) {
  return {
    async allows(url: string): Promise<RobotsDecision> {
      const u = new URL(url)
      const origin = u.origin
      let hit = cache.get(origin)
      if (!hit || now() - hit.at > 24 * 60 * 60 * 1000) {
        const res = await http.get(`${origin}/robots.txt`, { timeoutMs: 8000 })
        if (res.status >= 400) return { allowed: true }
        hit = { at: now(), text: res.body }
        cache.set(origin, hit)
      }
      return parse(hit.text, u.pathname)
    }
  }
}
