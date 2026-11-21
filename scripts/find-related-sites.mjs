// Finds more websites for every card from the websites the registry already knows, and only ones that were really read.
//   node scripts/find-related-sites.mjs [--per-card=30] [--min=0.1] [--runs=<dir>]   write scripts/data/related-sites.json (a report you can read)
//   node scripts/find-related-sites.mjs --apply                                     add those links to resources/website-scraper-sources.json
//   then: node scripts/gen-website-scrapers.mjs && node scripts/gen-all-scrapping.mjs
// A card is a section of a domain. A website is a candidate for a card when its own description (name and use) is close to what the card's websites are about
// (TF-IDF cosine), it is not on the card yet, and its last real read found at least 3 items. Nothing is invented: every candidate already exists in the registry and was read.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=')[1]
const STOP = new Set('the and for with from that this your you are our all new more about how what who why best top free online official site website sites page pages home news latest data tool tools guide guides list lists'.split(' '))
const tokens = (t) => (String(t).toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.replace(/(ies|es|s)$/, (m) => (m === 'ies' ? 'y' : ''))).filter((w) => w.length > 2)
const idNum = (id) => Number(/-(\d+)$/.exec(id)?.[1] ?? 0)

export function findRelated({ sources, registry, healthy, perCard = 30, min = 0.1 }) {
  const kind = new Map(registry.sites.map((s) => [s.id, s]))
  const cards = new Map(); const siteDoc = new Map(); const best = new Map()
  for (const [site, rows] of Object.entries(sources.sites)) {
    for (const r of rows) {
      const d = Number(/-(\d+)-\d+$/.exec(r.id)?.[1]); if (Number.isNaN(d)) continue
      const key = `${d}|${r.section}`; const c = cards.get(key) ?? { domain: d, section: r.section, sites: new Set(), words: [] }
      c.sites.add(site); c.words.push(...tokens(`${r.name} ${r.use}`)); cards.set(key, c)
      siteDoc.set(site, [...(siteDoc.get(site) ?? []), ...tokens(`${r.name} ${r.use}`)])
      if (!best.has(site)) best.set(site, r)
    }
  }
  const df = new Map(); for (const w of siteDoc.values()) for (const t of new Set(w)) df.set(t, (df.get(t) ?? 0) + 1)
  const N = siteDoc.size; const idf = (t) => Math.log(1 + N / (1 + (df.get(t) ?? 0)))
  const vec = (words, extra = []) => { const m = new Map(); for (const w of [...words, ...extra, ...extra]) m.set(w, (m.get(w) ?? 0) + 1); let n = 0; for (const [w, c] of m) { const v = (1 + Math.log(c)) * idf(w); m.set(w, v); n += v * v } return { m, n: Math.sqrt(n) || 1 } }
  const cand = [...siteDoc].filter(([id]) => healthy.has(id) && kind.get(id)?.kind === 'source' && !['blocked', 'tool'].includes(kind.get(id)?.status)).map(([id, w]) => ({ id, v: vec(w) }))
  const out = []
  for (const c of cards.values()) {
    const cv = vec(c.words, tokens(c.section)); const scored = []
    for (const s of cand) { if (c.sites.has(s.id)) continue; let dot = 0; const [a, b] = cv.m.size < s.v.m.size ? [cv.m, s.v.m] : [s.v.m, cv.m]; for (const [w, x] of a) { const y = b.get(w); if (y) dot += x * y } const score = dot / (cv.n * s.v.n); if (score >= min) scored.push({ id: s.id, score }) }
    scored.sort((x, y) => y.score - x.score)
    out.push({ domain: c.domain, section: c.section, have: c.sites.size, add: scored.slice(0, perCard).map((x) => ({ site: x.id, name: best.get(x.id).name, url: best.get(x.id).url, use: best.get(x.id).use, score: +x.score.toFixed(3) })) })
  }
  return out
}

export function applyRelated({ sources, cards }) {
  let next = Math.max(0, ...Object.values(sources.sites).flat().map((r) => idNum(r.id))) + 1; let rows = 0
  for (const c of cards) for (const a of c.add) {
    const list = (sources.sites[a.site] ??= [])
    if (list.some((r) => r.section === c.section && new RegExp(`-${c.domain}-\\d+$`).test(r.id))) continue
    const base = list[0] ?? {}
    list.push({ id: `${a.site}-${c.domain}-${next++}`, name: a.name, url: a.url, use: a.use, section: c.section, sectionKind: base.sectionKind ?? null, sourceType: base.sourceType ?? null, india: false, methodHint: base.methodHint ?? 'feed', rung: null, lastRunAt: null, error: null }); rows++
  }
  return rows
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sources = JSON.parse(readFileSync(join(ROOT, 'resources/website-scraper-sources.json'), 'utf8'))
  const reportPath = join(ROOT, 'scripts/data/related-sites.json')
  if (process.argv.includes('--apply')) {
    const cards = JSON.parse(readFileSync(reportPath, 'utf8')).cards
    const rows = applyRelated({ sources, cards }); writeFileSync(join(ROOT, 'resources/website-scraper-sources.json'), JSON.stringify(sources, null, 2) + '\n'); console.log(`added ${rows} links`)
  } else {
    const registry = JSON.parse(readFileSync(join(KIT, 'websites.json'), 'utf8'))
    const dir = arg('runs', join(homedir(), '.config/slack-dashboard/website-scrapers/runs'))
    if (!existsSync(dir)) throw new Error(`no run history at ${dir}: read the websites first`)
    const healthy = new Set(readdirSync(dir).filter((f) => { try { const l = JSON.parse(readFileSync(join(dir, f), 'utf8'))[0]; return l && l.outcome === 'ok' && l.items >= 3 } catch { return false } }).map((f) => f.replace(/\.json$/, '')))
    const cards = findRelated({ sources, registry, healthy, perCard: Number(arg('per-card', 30)), min: Number(arg('min', 0.1)) })
    const n = (f) => cards.filter(f).length
    const summary = { cards: cards.length, healthySites: healthy.size, cardsWith20Plus: n((c) => c.add.length >= 20), cardsWith10To19: n((c) => c.add.length >= 10 && c.add.length < 20), cardsWith1To9: n((c) => c.add.length > 0 && c.add.length < 10), cardsWithNone: n((c) => c.add.length === 0), links: cards.reduce((a, c) => a + c.add.length, 0) }
    writeFileSync(reportPath, JSON.stringify({ summary, cards }, null, 1) + '\n'); console.log(summary)
  }
}
