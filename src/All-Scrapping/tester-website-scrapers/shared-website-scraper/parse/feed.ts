export interface RawItem { title: string; url: string; publishedAt: string | null; snippet: string; /** Who wrote it, when the feed says. */ author?: string }

const decode = (s: string): string => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&amp;/g, '&')
const strip = (s: string): string => decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

function field(block: string, tag: string): string {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(block)
  return m ? strip(m[1]) : ''
}

/** Narrow, dependency-free Atom/RSS reader for real feed fixtures. Full feeds
 * are handled by the planned fast-xml-parser step once approved; this is the
 * no-new-dependency path and covers the demo sources. */
export function parseFeed(xml: string): RawItem[] {
  const blocks = [...xml.matchAll(/<(entry|item)>([\s\S]*?)<\/\1>/g)].map((m) => m[2])
  return blocks.map((b): RawItem => {
    const href = /<link[^>]*\shref=["']([^"']+)["']/.exec(b)?.[1]
    const link = href ?? field(b, 'link')
    const author = field(b, 'dc:creator') || field(b, 'author') || field(b, 'name')
    return {
      title: field(b, 'title'),
      url: link,
      publishedAt: field(b, 'published') || field(b, 'updated') || field(b, 'pubDate') || null,
      snippet: (field(b, 'summary') || field(b, 'description') || field(b, 'content')).slice(0, 280),
      ...(author ? { author } : {})
    }
  }).filter((i) => i.title && i.url)
}
