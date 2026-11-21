export interface TrendRow { term: string; traffic: string; at: string | null; newsTitle: string; newsUrl: string; newsSource: string }

const un = (s: string): string => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const tag = (b: string, name: string): string => un(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(b)?.[1] ?? '')

/** The searches of Google's "Trending now" feed, in the order Google gives them: the term, how many searches ("10000+"), when it began and its first related news story. */
export function parseTrends(xml: string): TrendRow[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m): TrendRow => {
    const b = m[1]; const news = /<ht:news_item>([\s\S]*?)<\/ht:news_item>/.exec(b)?.[1] ?? ''
    const at = Date.parse(tag(b, 'pubDate'))
    return { term: tag(b, 'title'), traffic: tag(b, 'ht:approx_traffic'), at: Number.isNaN(at) ? null : new Date(at).toISOString(), newsTitle: tag(news, 'ht:news_item_title'), newsUrl: tag(news, 'ht:news_item_url'), newsSource: tag(news, 'ht:news_item_source') }
  }).filter((r) => r.term)
}
