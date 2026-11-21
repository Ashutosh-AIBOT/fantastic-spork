import type { RawItem } from './feed'

const unescape = (s: string): string => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim()
const tag = (block: string, name: string): string => unescape(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(block)?.[1] ?? '')

/** The sitemaps a sitemap index points to (first few). */
export function sitemapChildren(xml: string): string[] {
  if (!/<sitemapindex\b/i.test(xml.slice(0, 2000))) return []
  return [...xml.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/gi)].map((m) => tag(m[1], 'loc')).filter(Boolean)
}

/** A news sitemap: each `<url>` with a `<news:title>` is an article (address, title, date). A plain sitemap has no titles and gives nothing: its links are not guessed into headlines. */
export function parseNewsSitemap(xml: string): RawItem[] {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)].map((m): RawItem => ({
    url: tag(m[1], 'loc'), title: tag(m[1], 'news:title'), publishedAt: tag(m[1], 'news:publication_date') || tag(m[1], 'lastmod') || null, snippet: ''
  })).filter((i) => i.url && i.title)
}
