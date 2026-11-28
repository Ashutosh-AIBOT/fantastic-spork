export interface ApiEntry { id: string; name: string; description: string; category: string; auth: 'none' | 'apiKey' | 'OAuth' | 'other'; https: boolean; cors: 'yes' | 'no' | 'unknown'; link: string }

const slug = (t: string): string => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const authOf = (cell: string): ApiEntry['auth'] => { const a = cell.replace(/`/g, '').trim(); return !a || /^no$/i.test(a) ? 'none' : a === 'apiKey' ? 'apiKey' : a === 'OAuth' ? 'OAuth' : 'other' }
const plain = (t: string): string => t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 400)
const cells = (line: string): string[] => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

/**
 * The public-apis README as data: only tables whose header has Auth, HTTPS and CORS (the promo table is dropped), any row whose link
 * carries the repo's campaign tag is dropped, and every description is kept as plain text (never followed, never run).
 */
export function parsePublicApis(markdown: string): ApiEntry[] {
  const out: ApiEntry[] = []; const seen = new Set<string>(); const ids = new Set<string>(); let category = ''; let cols: string[] | null = null
  for (const line of markdown.split('\n')) {
    const h = /^###\s+(.+?)\s*$/.exec(line); if (h) { category = h[1]!.trim(); cols = null; continue }
    if (!line.includes('|')) continue
    const c = cells(line)
    if (/^api$/i.test(c[0] ?? '')) { cols = c.map((x) => x.toLowerCase()); continue }
    if (!cols || c.every((x) => /^:?-+:?$/.test(x))) continue
    if (!(cols.includes('auth') && cols.includes('https') && cols.includes('cors'))) continue
    const link = /\[([^\]]*)\]\(([^)\s]+)\)/.exec(c[0] ?? ''); if (!link || /utm_campaign=Public-apis-repo/i.test(line)) continue
    if (seen.has(link[2]!)) continue; seen.add(link[2]!)
    const at = (k: string): string => c[cols!.indexOf(k)] ?? ''
    const cors = at('cors').toLowerCase()
    let id = `${slug(category)}/${slug(link[1]!)}`; for (let n = 2; ids.has(id); n++) id = `${slug(category)}/${slug(link[1]!)}-${n}`; ids.add(id)
    out.push({ id, name: link[1]!.trim(), description: plain(at('description')), category, auth: authOf(at('auth')), https: /^yes$/i.test(at('https')), cors: cors === 'yes' ? 'yes' : cors === 'no' ? 'no' : 'unknown', link: link[2]! })
  }
  return out
}
