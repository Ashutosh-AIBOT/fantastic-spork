// Checks that every candidate feed of the board data files really answers with a feed (one request each, hosts in parallel, one request a second per host):
//   node scripts/probe-feeds.mjs [--refresh]   -> scripts/data/feeds-verified.json   { "<feed address>": true | false }   (answers are kept; a re-run only tests new addresses)
process.env.PROBE = '1'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT = join(HERE, 'data/feeds-verified.json')
const UA = 'CosmicBrowserResearch/1.0 (feed check, polite)'
const done = existsSync(OUT) && !process.argv.includes('--refresh') ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const mods = ['world-trending', 'world-events', 'world-market', 'world-country-news']
const rows = []
for (const m of mods) { const mod = await import(`./data/${m}.mjs`); for (const [k, v] of Object.entries(mod)) if (k.endsWith('_WORKSPACES')) for (const w of v) rows.push(...w.sites) }
const urls = [...new Set(rows.filter((r) => r.kind === 'feed').map((r) => r.ref))].filter((u) => !(u in done))
console.log(`${urls.length} feeds to test (${Object.keys(done).length} already known)`)
const byHost = new Map(); for (const u of urls) { const h = new URL(u).hostname; if (!byHost.has(h)) byHost.set(h, []); byHost.get(h).push(u) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function test(u) {
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(15000) })
    if (!r.ok) return false
    const head = (await r.text()).slice(0, 6000)
    return /<rss[\s>]|<feed[\s>]|<rdf:RDF|<channel[\s>]/i.test(head)
  } catch { return false }
}
const hosts = [...byHost.entries()]; let next = 0, n = 0
async function worker() { while (next < hosts.length) { const [, list] = hosts[next++]; for (const u of list) { done[u] = await test(u); if (++n % 50 === 0) console.log(n, 'tested'); await sleep(1000) } } }
await Promise.all(Array.from({ length: 16 }, worker))
writeFileSync(OUT, JSON.stringify(done, null, 1) + '\n')
const ok = urls.filter((u) => done[u]).length
console.log(`${ok} of ${urls.length} new feeds answer; total alive ${Object.values(done).filter(Boolean).length} of ${Object.keys(done).length}`)
