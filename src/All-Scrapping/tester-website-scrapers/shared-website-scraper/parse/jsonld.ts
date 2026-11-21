import type { RawItem } from './feed'

const TYPES = /^(Article|NewsArticle|BlogPosting|ScholarlyArticle|TechArticle|Report|WebPage)$/
const text = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')
const names = (v: unknown): string => (Array.isArray(v) ? v.map(names).filter(Boolean).join(', ') : v && typeof v === 'object' ? text((v as { name?: unknown }).name) : text(v))

function walk(node: unknown, out: Array<Record<string, unknown>>): void {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return }
  if (!node || typeof node !== 'object') return
  const o = node as Record<string, unknown>
  const t = o['@type']; const types = (Array.isArray(t) ? t : [t]).map(String)
  if (types.some((x) => TYPES.test(x)) && (o.headline || o.name) && o.url) out.push(o)
  for (const key of ['@graph', 'itemListElement', 'item', 'mainEntity', 'hasPart']) walk(o[key], out)
}

/** Articles that a page announces in its structured data (JSON-LD): title, address, date, author and a short description. Pages with none give an empty list. */
export function parseJsonLd(html: string, base: string): Array<RawItem & { author?: string }> {
  const found: Array<Record<string, unknown>> = []
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1].trim()), found) } catch { /* a broken block is skipped */ }
  }
  const seen = new Set<string>(); const out: Array<RawItem & { author?: string }> = []
  for (const o of found) {
    let url: string; try { url = new URL(text(o.url), base).toString() } catch { continue }
    const title = text(o.headline) || text(o.name); if (!title || seen.has(url)) continue
    seen.add(url)
    const author = names(o.author)
    out.push({ title, url, publishedAt: text(o.datePublished) || text(o.dateModified) || null, snippet: text(o.description).slice(0, 280), ...(author ? { author } : {}) })
  }
  return out
}
