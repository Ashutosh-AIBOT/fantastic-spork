import { assertPublic } from './ssrf'
import { needsBrowserEscalation } from './browser-read'

export interface WebResponse { status: number; location: string | null; contentType: string; text: string; truncated: boolean }
export interface PageDeps {
  /** One request, never following redirects itself; the body is cut at `maxBytes`. */
  get: (url: string, o: { signal?: AbortSignal; maxBytes: number }) => Promise<WebResponse>
  resolve: (host: string) => Promise<string[]>
  now?: () => number
}
export interface Page { url: string; title: string; text: string; sourceDate: number | null; fetchedAt: number; bytes: number; truncated: boolean }
export const MAX_BYTES = 800 * 1024
const MAX_REDIRECTS = 3

const decode = (t: string): string => t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
/** The main text of a page: scripts, styles, navigation, headers, footers and forms removed, the article/main block when there is one. */
export function extractText(html: string): { title: string; text: string } {
  const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(/\s+/g, ' ').trim()
  let h = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|nav|header|footer|aside|form|svg|iframe)\b[\s\S]*?<\/\1>/gi, ' ')
  const main = /<(article|main)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(h); if (main) h = main[2]!
  const text = decode(h.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t\f\v]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  return { title, text }
}
/** The date a page says it was published: JSON-LD datePublished, article:published_time, or a <time datetime>. */
export function pageDate(html: string): number | null {
  const found = /"datePublished"\s*:\s*"([^"]+)"/i.exec(html)?.[1] ?? /<meta[^>]+property=["']article:published_time["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1] ?? /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']article:published_time["']/i.exec(html)?.[1] ?? /<time[^>]+datetime=["']([^"']+)["']/i.exec(html)?.[1]
  const t = found ? Date.parse(found) : NaN; return Number.isFinite(t) ? t : null
}
/** The Disallow rules of the `*` group of a robots.txt. */
export function robotsRules(txt: string): string[] {
  const rules: string[] = []; let star = false
  for (const raw of txt.split('\n')) { const l = raw.replace(/#.*/, '').trim(); const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(l); if (!m) continue; const k = m[1]!.toLowerCase(); if (k === 'user-agent') star = m[2]!.trim() === '*'; else if (star && k === 'disallow' && m[2]!.trim()) rules.push(m[2]!.trim()) }
  return rules
}

/** Reads one public page for research: http(s) only, every address (and every redirect) must be public, at most 3 redirects, 800 KB, robots.txt respected. */
export async function readPage(url: string, deps: PageDeps, signal?: AbortSignal): Promise<Page> {
  const now = deps.now ?? Date.now; let current = url
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = await assertPublic(current, deps.resolve)
    if (hop === 0) {
      const robots = await deps.get(`${u.origin}/robots.txt`, { signal, maxBytes: 64 * 1024 }).catch(() => null)
      const rule = robots && robots.status === 200 ? robotsRules(robots.text).find((r) => `${u.pathname}${u.search}`.startsWith(r)) : undefined
      if (rule) throw new Error(`robots.txt of ${u.host} does not allow this page (Disallow: ${rule}).`)
    }
    const r = await deps.get(u.href, { signal, maxBytes: MAX_BYTES })
    if (r.status >= 300 && r.status < 400 && r.location) { current = new URL(r.location, u).href; continue }
    if (r.status < 200 || r.status >= 300) throw new Error(`The page answered ${r.status}.`)
    if (!/text\/|json|xml/i.test(r.contentType)) throw new Error('That link is not a text page.')
    const { title, text } = extractText(r.text)
    return { url: u.href, title, text: text.slice(0, 40_000), sourceDate: pageDate(r.text), fetchedAt: now(), bytes: r.text.length, truncated: r.truncated }
  }
  throw new Error('Too many redirects.')
}

/** Reads a public page via HTTP first, escalating to isolated Chromium/Playwright when 403/empty/SPA is detected. */
export async function readPageWithEscalation(
  url: string,
  deps: PageDeps & { browserRead?: (url: string, signal?: AbortSignal) => Promise<Page> },
  signal?: AbortSignal
): Promise<Page> {
  try {
    const pg = await readPage(url, deps, signal)
    const check = needsBrowserEscalation({ extractedText: pg.text })
    if (check.escalate && deps.browserRead) {
      return await deps.browserRead(url, signal)
    }
    return pg
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    const check = needsBrowserEscalation({ error: msg })
    if (check.escalate && deps.browserRead) {
      return await deps.browserRead(url, signal)
    }
    throw err
  }
}
