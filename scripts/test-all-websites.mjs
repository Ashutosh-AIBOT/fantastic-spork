// Tests websites of the pool (or one collection round) using the app's real readers politely (robots.txt, 2s/host, max 2 concurrent per host):
//   node scripts/test-all-websites.mjs [--collection=jobs --round=1] [--parallel=30] [--limit=N] [--resume] [--only=id1,id2 | --only-file=ids.txt] [--sample=N --seed=S] [--results=file.jsonl]
import { build } from 'esbuild'
import { existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? '').split('=')[1] ?? d
const COLLECTION = arg('collection', '')
const ROUND = Number(arg('round', '0'))
const PARALLEL = Number(arg('parallel', '30'))
const LIMIT = Number(arg('limit', '0'))
const ONLY = arg('only-file', '') ? readFileSync(arg('only-file', ''), 'utf8').split('\n').filter(Boolean) : arg('only', '') ? arg('only', '').split(',') : null
const OUT = join(ROOT, '.scratch/site-tests')
const ROUND_DIR = COLLECTION && ROUND ? join(OUT, 'rounds', COLLECTION) : OUT
mkdirSync(ROUND_DIR, { recursive: true })
const RES = arg('results', '') || (COLLECTION && ROUND ? join(ROUND_DIR, `round-${ROUND}.jsonl`) : join(OUT, 'results.jsonl'))
const SAMPLE = Number(arg('sample', '0')); const SEED = Number(arg('seed', '1'))

const localDay = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const TODAY = localDay()

if (COLLECTION && ROUND > 1) {
  const prevFile = join(ROUND_DIR, `round-${ROUND - 1}.jsonl`)
  if (existsSync(prevFile)) {
    const firstLine = readFileSync(prevFile, 'utf8').split('\n').find(Boolean)
    const prevDay = firstLine ? JSON.parse(firstLine).day : null
    if (prevDay === TODAY) {
      console.error(`round ${ROUND} must be on a later day (round ${ROUND - 1} ran on ${prevDay})`)
      process.exit(1)
    }
  }
}

const kit = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper/index.ts')
const entry = `
import { RateLimiter, createFetcher, createRawFetcher, createRobots, createGenericScraper, adaptSite, registry, loadSources, hintOf, classOf } from ${JSON.stringify(kit)}
import { CUSTOM_SITES as jobSites } from ${JSON.stringify(join(ROOT, 'src/All-Scrapping/jobs-scrapper/job-engine/index.ts'))}
import { CUSTOM_SITES as sourceSites } from ${JSON.stringify(join(ROOT, 'src/All-Scrapping/domains-scrapper/domain-engine/index.ts'))}
import { leaderLoader } from ${JSON.stringify(join(ROOT, 'src/All-Scrapping/shared-leader-readers/index.ts'))}
import { jobLoader } from ${JSON.stringify(join(ROOT, 'src/All-Scrapping/jobs-scrapper/shared-job-readers/index.ts'))}
import { leadLoader } from ${JSON.stringify(join(ROOT, 'src/All-Scrapping/leads-scrapper/shared-lead-readers/index.ts'))}
import { boardLoader } from ${JSON.stringify(join(ROOT, 'src/All-Scrapping/shared-board-readers/index.ts'))}
const loaders = { ...sourceSites, ...jobSites }
const loaderOf = (id) => loaders[id] ?? leaderLoader(id) ?? jobLoader(id) ?? leadLoader(id) ?? boardLoader(id)
const FEEDS = new Set(['weworkremotely', 'arxiv-org', 'himalayas'])
const RUNG = (id) => (FEEDS.has(id) ? 'feed' : id === 'naukri' ? 'browser' : id === 'internshala' ? 'listing' : 'api')
export { classOf }
export const run = async (sites, parallel, onResult) => {
  const limiter = new RateLimiter(2000, parallel)
  const robots = createRobots(createRawFetcher({ limiter }))
  const http = createFetcher({ limiter, robots })
  const queue = [...sites]; const busy = new Map(); const hostOf = (u) => { try { return new URL(u).hostname } catch { return u } }
  const take = () => { const i = queue.findIndex((x) => (busy.get(hostOf(x.url)) ?? 0) < 2); return i < 0 ? undefined : queue.splice(i, 1)[0] }
  const worker = async () => { while (queue.length) {
    const s = take(); if (!s) { await new Promise((r) => setTimeout(r, 200)); continue }
    const h = hostOf(s.url); busy.set(h, (busy.get(h) ?? 0) + 1); const t0 = Date.now()
    try {
      const links = (() => { try { return loadSources(s.id).map((r) => r.url) } catch { return [] } })()
      const loader = loaderOf(s.id)
      const scraper = loader ? (async () => { const mod = await loader(); return adaptSite(s.id, mod, mod.RUNG ?? RUNG(s.id)) })() : createGenericScraper(s, links, { get: async () => ({}), patch: async () => undefined }, hintOf(s.id))
      const reader = await scraper
      const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 60000)
      const site = { ...s, schedule: { timesPerDay: 1, windowStartHour: 0, windowEndHour: 24 }, latestN: 50, killSwitch: false, sources: [] }
      let o; try { o = await reader.scrape({ site, source: { id: s.id, name: s.name, url: s.url }, config: { id: s.id, method: 'api' }, http, now: Date.now, signal: ac.signal }) } finally { clearTimeout(timer) }
      if (ac.signal.aborted && !o.items.length) throw new Error('timeout 60 s')
      onResult({ id: s.id, url: s.url, rung: o.rung, health: o.health, count: o.items.length, reason: o.reason ?? '', ms: Date.now() - t0 })
    } catch (e) { onResult({ id: s.id, url: s.url, rung: '', health: 'error', count: 0, reason: String(e?.message ?? e).slice(0, 160), ms: Date.now() - t0 }) } finally { busy.set(h, busy.get(h) - 1) }
  } }
  await Promise.all(Array.from({ length: parallel }, worker))
}
export const pool = () => registry.sites.filter((s) => s.kind === 'source' && s.domain !== null && s.domain >= 0 && s.status !== 'blocked' && s.status !== 'tool').map((s) => ({ id: s.id, url: s.url, name: s.name, domain: s.domain }))
`
const outfile = join(OUT, 'tester.bundle.mjs')
await build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile, logLevel: 'error', external: ['electron'], banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } })
const { run, pool, classOf } = await import(pathToFileURL(outfile).href + `?t=${Date.now()}`)
let sites = pool()
if (COLLECTION) {
  sites = sites.filter((s) => classOf(s) === COLLECTION)
  if (COLLECTION === 'jobs') {
    const isCareer = (s) => /greenhouse|lever|ashby|workday|smartrecruiters|myworkdayjobs/i.test(s.url)
    sites.sort((a, b) => Number(isCareer(a)) - Number(isCareer(b)))
  }
}
if (ONLY) sites = sites.filter((s) => ONLY.includes(s.id))
if (process.argv.includes('--resume') && existsSync(RES)) {
  const last = new Map(); for (const l of readFileSync(RES, 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l); last.set(r.id, r) }
  const done = new Set([...last.values()].filter((r) => !(r.health === 'error' || /network error|timeout|fetch failed|temporarily unavailable/i.test(r.reason ?? ''))).map((r) => r.id))
  sites = sites.filter((s) => !done.has(s.id))
}
if (SAMPLE) { let x = SEED; const rnd = () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296 }; sites = sites.map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((p) => p[1]).slice(0, SAMPLE) }
if (LIMIT) sites = sites.slice(0, LIMIT)
console.log(`${sites.length} websites to test, ${PARALLEL} at a time`)
const recent = []; let done = 0; let peak = 0; const t0 = Date.now(); const tally = {}
const timer = setInterval(() => { const rss = process.memoryUsage().rss; peak = Math.max(peak, rss); console.log(`${done}/${sites.length} · ${(done / Math.max(1, (Date.now() - t0) / 60000)).toFixed(0)}/min · RSS ${(rss / 1e6).toFixed(0)} MB (peak ${(peak / 1e6).toFixed(0)} MB) · ${JSON.stringify(tally)}`) }, 15000)
await run(sites, PARALLEL, (r) => {
  recent.push(r.health === 'error' ? 1 : 0)
  if (recent.length > 100) recent.shift()
  if (recent.length === 100 && recent.reduce((a, b) => a + b, 0) >= 85) {
    console.error('STOPPED: 85 of the last 100 reads failed. The network or the machine is not coping; run again with --resume and a lower --parallel.')
    process.exit(2)
  }
  done++; tally[r.health] = (tally[r.health] ?? 0) + 1
  appendFileSync(RES, JSON.stringify({ ...r, day: TODAY }) + '\n')
  peak = Math.max(peak, process.memoryUsage().rss)
})
clearInterval(timer)
console.log(`DONE ${done} websites in ${((Date.now() - t0) / 60000).toFixed(1)} min · peak RSS ${(peak / 1e6).toFixed(0)} MB · ${JSON.stringify(tally)}`)
writeFileSync(join(OUT, 'last-run.json'), JSON.stringify({ at: new Date().toISOString(), collection: COLLECTION || null, round: ROUND || null, parallel: PARALLEL, tested: done, minutes: (Date.now() - t0) / 60000, peakRssMB: Math.round(peak / 1e6), tally }, null, 1))
