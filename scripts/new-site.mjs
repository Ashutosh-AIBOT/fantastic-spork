// Gives one website a reader of its own: node scripts/new-site.mjs <site id> --feed <feed url> --fixture <saved feed file>
//                                    or: node scripts/new-site.mjs <site id> --listing <page url> --fixture <saved page file>
// It makes the site's folder (site.json, AGENTS.md, main/scrape.ts, fixture, test), marks the site `custom` in the registry and regenerates the door.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { currentDoors } from './gen-website-scrapers.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper'
const BASE = { source: 'src/All-Scrapping/domains-scrapper/sites', job: 'src/All-Scrapping/suites-collection/jobportals-scrapper/sites' }
const DOOR_UP = '../../../../tester-website-scrapers/shared-website-scraper'
const camel = (id) => id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())

/** The text of every file of a site's folder, by path inside the folder. `mode` is "feed" or "listing"; `url` is the pinned address. */
export function renderSite(site, { mode, url, fixtureName }) {
  if (!['feed', 'listing'].includes(mode)) throw new Error('Choose --feed <url> or --listing <url>.')
  if (!/^https?:\/\//.test(url ?? '')) throw new Error('The address must start with http:// or https://')
  const rung = mode === 'feed' ? 'feed' : 'listing'
  const body = mode === 'feed'
    ? `  return parseFeed(res.body).slice(0, 50).map((item) => make(item.title, item.url, item.publishedAt, item.snippet))`
    : `  return headlineLinks(res.body, res.finalUrl || ADDRESS).slice(0, 50).map((h) => make(h.title, h.url, null, ''))`
  const imports = mode === 'feed' ? 'contentHash, parseFeed, type PoliteHttp, type Rung, type ScrapeItem' : 'contentHash, headlineLinks, type PoliteHttp, type Rung, type ScrapeItem'
  return {
    'site.json': JSON.stringify({ id: site.id, name: site.name, host: site.host, method: rung, endpoint: url, latestN: 50, rateLimitMs: 2000, robots: 'allowed', tos: 'allowed', needsAccount: false, status: 'custom' }, null, 2) + '\n',
    'AGENTS.md': `# ${site.id}\n\n**Purpose:** Reads ${site.name} (${site.host}) from its pinned ${mode === 'feed' ? 'feed' : 'listing page'}: ${url}\n\n**Public API:** \`main/scrape.ts\` default export maps a \`PoliteHttp\` response to the items of the site.\n\n**Rules:** only the address and the mapping live here; fetching, robots, rate limits, hashing and parsing come from \`shared-website-scraper\`; read-only; files <=120 lines; no live network in tests.\n\n**Test:** \`npx vitest run tests/unit/website-scrapers/sites/${site.id}.test.ts\`\n`,
    'main/AGENTS.md': `# ${site.id}/main\n\n**Purpose:** The reader of ${site.name}.\n\n**Public API:** \`scrape.ts\` default export.\n\n**Rules:** read-only; shared kit only; files <=120 lines.\n\n**Test:** \`npx vitest run tests/unit/website-scrapers/sites/${site.id}.test.ts\`\n`,
    'tests/AGENTS.md': `# ${site.id}/tests\n\n**Purpose:** Saved real responses of ${site.name} used by the unit test.\n\n**Rules:** no live network; fixtures are real saved responses.\n\n**Test:** \`npx vitest run tests/unit/website-scrapers/sites/${site.id}.test.ts\`\n`,
    'tests/fixtures/AGENTS.md': `# ${site.id}/tests/fixtures\n\n**Purpose:** The saved ${mode === 'feed' ? 'feed' : 'page'} (${fixtureName}) of ${site.name}.\n\n**Rules:** a real response saved as it came; never edited by hand.\n\n**Test:** \`npx vitest run tests/unit/website-scrapers/sites/${site.id}.test.ts\`\n`,
    'main/scrape.ts': `import { ${imports} } from '${DOOR_UP}'\n\nconst ADDRESS = '${url}'\n/** How this site is read; the engine shows it as the run's method. */\nexport const RUNG: Rung = '${rung}'\n\n/** The only site-specific logic: the pinned address and the mapping to items. Politeness is in \`http\`; a refusal is reported as blocked, never worked around. */\nexport async function scrape(http: PoliteHttp, siteId = '${site.id}', sourceId = '${site.id}', now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {\n  const res = await http.get(ADDRESS, { timeoutMs: 20000 })\n  if (res.status === 403 || res.status === 429) return { items: [], blocked: \`HTTP \${res.status}\` }\n  const stamp = new Date(now()).toISOString()\n  const make = (title: string, url: string, publishedAt: string | null, snippet: string): ScrapeItem => ({ title, url, publishedAt, snippet, sourceId, siteId, hash: contentHash([siteId, url]), fetchedAt: stamp })\n${body}\n}\n\nexport default scrape\n`
  }
}

export const renderTest = (site, fixtureName, url) => `import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import scrape, { RUNG } from '../../../../${BASE.source}/${site.id}/main/scrape'
import type { PoliteHttp } from '../../../../${KIT}'

const fixture = readFileSync(join(process.cwd(), '${BASE.source}/${site.id}/tests/fixtures/${fixtureName}'), 'utf8')
const http: PoliteHttp = { get: async () => ({ status: 200, body: fixture, finalUrl: '${url}', contentType: 'text/html' }) }

describe('${site.id}', () => {
  it('reads items from the saved real response', async () => {
    const out = (await scrape(http, '${site.id}', '${site.id}', () => Date.parse('2026-11-20T10:00:00Z'))) as Array<{ title: string; url: string; siteId: string; hash: string }>
    expect(out.length).toBeGreaterThan(0)
    expect(out[0]).toMatchObject({ siteId: '${site.id}' })
    expect(out[0].title.length).toBeGreaterThan(3); expect(out[0].url).toMatch(/^https?:/); expect(out[0].hash).toHaveLength(16)
    expect(['feed', 'listing']).toContain(RUNG)
  })
  it('reports a refusal as blocked, not as an empty success', async () => {
    const refused: PoliteHttp = { get: async () => ({ status: 429, body: '', finalUrl: '', contentType: '' }) }
    expect(await scrape(refused)).toMatchObject({ items: [], blocked: 'HTTP 429' })
  })
})
`

/** The registry text with one site marked custom. Throws for an unknown, blocked or already custom site. */
export function markCustom(registryText, id) {
  const reg = JSON.parse(registryText)
  const s = reg.sites.find((x) => x.id === id)
  if (!s) throw new Error(`${id} is not in the registry.`)
  if (s.status === 'blocked') throw new Error(`${id} is blocked: a site that refuses is never worked around.`)
  if (s.status === 'custom') throw new Error(`${id} already has its own reader.`)
  s.status = 'custom'
  return JSON.stringify(reg, null, 2) + '\n'
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id, ...rest] = process.argv.slice(2)
  const opt = (k) => rest[rest.indexOf(k) + 1]
  try {
    const regPath = join(ROOT, KIT, 'websites.json')
    const reg = JSON.parse(readFileSync(regPath, 'utf8'))
    const site = reg.sites.find((s) => s.id === id)
    if (!id || !site) throw new Error('Usage: node scripts/new-site.mjs <site id> --feed <url> | --listing <url> --fixture <saved response file>')
    if (site.kind !== 'source') throw new Error('Only domain sources are made here.')
    const mode = rest.includes('--feed') ? 'feed' : 'listing'
    const url = opt(mode === 'feed' ? '--feed' : '--listing')
    const fixture = opt('--fixture')
    if (!fixture || !existsSync(fixture)) throw new Error('--fixture <file> is required: save the real response of that address first.')
    const fixtureName = mode === 'feed' ? 'feed.xml' : 'page.html'
    const updated = markCustom(readFileSync(regPath, 'utf8'), id)
    const dir = join(ROOT, BASE.source, id)
    if (existsSync(dir)) throw new Error(`${dir} already exists.`)
    for (const [rel, text] of Object.entries(renderSite(site, { mode, url, fixtureName }))) { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), text) }
    copyFileSync(fixture, join(dir, 'tests/fixtures', fixtureName))
    writeFileSync(join(ROOT, 'tests/unit/website-scrapers/sites', `${id}.test.ts`), renderTest(site, fixtureName, url))
    writeFileSync(regPath, updated)
    for (const [rel, text] of Object.entries(currentDoors())) writeFileSync(join(ROOT, rel), text)
    console.log(`${id} now has its own reader: ${BASE.source}/${id}\nRun: npx vitest run tests/unit/website-scrapers/sites/${id}.test.ts`)
  } catch (e) { console.error(e.message); process.exit(1) }
}
