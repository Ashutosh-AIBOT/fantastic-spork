export interface McpEntry { id: string; name: string; link: string; description: string; category: string; languages: string[]; scope: Array<'cloud' | 'local' | 'embedded'>; os: string[]; official: boolean }

const slug = (t: string): string => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const LANG: Record<string, string> = { '🐍': 'python', '📇': 'typescript', '🏎️': 'go', '🦀': 'rust', '#️⃣': 'c#', '☕': 'java' }
const SCOPE: Record<string, 'cloud' | 'local' | 'embedded'> = { '☁️': 'cloud', '🏠': 'local', '📟': 'embedded' }
const OS: Record<string, string> = { '🍎': 'macos', '🪟': 'windows', '🐧': 'linux' }
const BADGE = /\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g

/**
 * The awesome-mcp-servers README as data: `###` headings are categories; a bullet is `- [name](url) [badge] icons - text`.
 * The badge image is dropped; the icons come from the README legend. Descriptions are plain text, never followed.
 */
export function parseMcpServers(markdown: string): McpEntry[] {
  const out: McpEntry[] = []; const seen = new Set<string>(); const ids = new Set<string>(); let category = ''
  for (const line of markdown.split('\n')) {
    const h = /^#{2,4}\s+(.+?)\s*$/.exec(line)
    if (h) { category = h[1]!.replace(/<a[^>]*><\/a>/g, '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); continue }
    const b = /^\s*[-*]\s+\[([^\]]+)\]\(([^)\s]+)\)(.*)$/.exec(line); if (!b || !category) continue
    const rest = b[3]!.replace(BADGE, ' '); const dash = rest.indexOf(' - ')
    const icons = dash >= 0 ? rest.slice(0, dash) : ''; const text = (dash >= 0 ? rest.slice(dash + 3) : rest).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 400)
    const has = (k: string): boolean => icons.includes(k)
    if (!text && !icons.trim()) continue // a tutorial or article link, not a server
    if (seen.has(b[2]!)) continue; seen.add(b[2]!)
    let id = `${slug(category)}/${slug(b[1]!)}`; for (let n = 2; ids.has(id); n++) id = `${slug(category)}/${slug(b[1]!)}-${n}`; ids.add(id)
    out.push({ id, name: b[1]!.trim(), link: b[2]!, description: text, category,
      languages: Object.keys(LANG).filter(has).map((k) => LANG[k]!), scope: Object.keys(SCOPE).filter(has).map((k) => SCOPE[k]!), os: Object.keys(OS).filter(has).map((k) => OS[k]!), official: has('🎖️') })
  }
  return out
}
