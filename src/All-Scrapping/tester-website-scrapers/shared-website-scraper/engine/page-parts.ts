
const MAX_ITEMS = 50

const decode = (s: string): string => s.replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string): string => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

/** The feed addresses a page announces: `<link rel="alternate" type="application/rss+xml" href="...">`. */
export function feedLinks(html: string, base: string): string[] {
  const out: string[] = []
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (!/rel=["']?alternate/i.test(tag) || !/type=["']?application\/(rss|atom)\+xml/i.test(tag)) continue
    const href = /href=["']([^"']+)["']/i.exec(tag)?.[1]
    if (!href) continue
    try { out.push(new URL(decode(href), base).toString()) } catch { /* not an address */ }
  }
  return out
}

/** Headline links of a page: links whose text looks like a title (4 to 25 words) and that stay on the same site. Last resort. */
export function headlineLinks(html: string, base: string): Array<{ title: string; url: string }> {
  const host = new URL(base).hostname.replace(/^www\./, '')
  const seen = new Set<string>()
  const out: Array<{ title: string; url: string }> = []
  const region = /<(main|article)\b[\s\S]*<\/\1>/i.exec(html)?.[0] ?? html
  for (const m of region.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = plain(m[2])
    const words = title.split(' ').length
    if (words < 4 || words > 25 || title.length > 200) continue
    let url: string
    try { url = new URL(decode(m[1]), base).toString() } catch { continue }
    if (!/^https?:/.test(url) || new URL(url).hostname.replace(/^www\./, '') !== host || new URL(url).pathname.length < 6) continue
    if (seen.has(url)) continue
    seen.add(url); out.push({ title, url })
    if (out.length >= MAX_ITEMS) break
  }
  return out
}

/** A page that asks for a login or a human check instead of its content. Such a site is not read and nothing is done to get past it. */
export function wall(finalUrl: string, html: string): string | null {
  if (/[/?](log-?in|sign-?in|signin|sso|auth)\b/i.test(new URL(finalUrl).pathname + new URL(finalUrl).search)) return 'The site asks for a login first; it is not read.'
  if (/captcha|cf-challenge|cf-browser-verification|<title>\s*just a moment|are you a human|unusual traffic/i.test(html.slice(0, 20000))) return 'The site shows a human check; it is not read.'
  if (/type=["']?password/i.test(html) && (html.match(/<a\b/gi)?.length ?? 0) < 15) return 'The page is a login form; it is not read.'
  return null
}
