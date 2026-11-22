// Researches the public people of src/All-Scrapping/world-leaders from Wikidata and Wikipedia and writes one small file for each person:
//   node scripts/enrich-leaders.mjs --field=trending-leaders [--person="Elon Musk"] [--refresh (ask the network again)] [--rebuild (write the files again from the cached answers)]
//   -> scripts/data/leaders/<field>/<slug>.json   { name, role, country, wikidata, wikipedia, about, handles{}, timeline[], companies[], education[], facts[] }
// Rules: public people and public, sourced facts only. Every fact and every timeline entry carries its source link and a year. Nothing private (no addresses,
// no children, no health), money only as the estimate Wikidata states, with its year. A person that cannot be resolved is reported, never guessed.
// Polite: one request every two seconds, and a pause when the service asks for one (429), a descriptive User-Agent without any personal detail, answers cached in .scratch/leaders-cache so a re-run costs nothing.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATEGORIES } from './data/world-leaders.mjs'
import { slug } from './gen-all-scrapping.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.scratch/leaders-cache')
const UA = 'CosmicBrowserResearch/1.0 (public-figure research; polite, cached)'
const arg = (k, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=').slice(1).join('=')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let last = 0

/** GET a JSON answer, cached on disk; at most one network request a second. */
export async function getJson(url, fetcher = fetch) {
  mkdirSync(CACHE, { recursive: true })
  const file = join(CACHE, createHash('sha1').update(url).digest('hex') + '.json') // the whole address makes the key (a cut address made two long ones share one answer)
  if (existsSync(file) && !process.argv.includes('--refresh')) return JSON.parse(readFileSync(file, 'utf8'))
  for (let attempt = 1; ; attempt++) {
    const wait = last + 2000 - Date.now(); if (wait > 0) await sleep(wait)
    last = Date.now()
    var res = await fetcher(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
    if (res.status !== 429 && res.status !== 503) break
    if (attempt >= 6) throw new Error(`${url} answered ${res.status} after ${attempt} tries`)
    await sleep(Math.max(Number(res.headers?.get?.('retry-after') ?? 0) * 1000, 15_000 * attempt)) // the service asked us to slow down: we do, and try again
  }
  if (!res.ok) throw new Error(`${url} answered ${res.status}`)
  const json = await res.json(); writeFileSync(file, JSON.stringify(json)); return json
}

export const WD = 'https://www.wikidata.org/w/api.php'
export const year = (t) => { const m = /^[+-]?(\d{4})/.exec(t ?? ''); return m ? Number(m[1]) : null }
export const val = (c) => c?.mainsnak?.datavalue?.value
export const qual = (c, p) => val({ mainsnak: c.qualifiers?.[p]?.[0] })
export const ids = (claims, p) => (claims[p] ?? []).map((c) => val(c)?.id).filter(Boolean)

/** Find the Wikidata item of a person: the first human among the best matches whose description fits the role words. */
export async function resolve(name, role, get = getJson) {
  const found = await get(`${WD}?action=wbsearchentities&search=${encodeURIComponent(name)}&language=en&type=item&limit=6&format=json`)
  const cands = (found.search ?? []).map((s) => s.id); if (!cands.length) return null
  const ents = (await get(`${WD}?action=wbgetentities&ids=${cands.join('|')}&props=claims|descriptions&languages=en&format=json`)).entities ?? {}
  const humans = cands.filter((id) => ids(ents[id]?.claims ?? {}, 'P31').includes('Q5'))
  const words = role.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3)
  return humans.find((id) => words.some((w) => (ents[id].descriptions?.en?.value ?? '').toLowerCase().includes(w))) ?? humans[0] ?? null
}

export const label = (labels, id) => labels[id] ?? id
/** The currency of a quantity: Wikidata gives it as an entity address in the value ("http://www.wikidata.org/entity/Q4917"). */
export const unitId = (v) => { const m = /\/(Q\d+)$/.exec(v?.unit ?? ''); return m ? m[1] : null }
/** " (2002–2018)", " (from 2002)", " (until 2018)": a missing end year means unknown, not "now". */
export const span = (s, e) => (s && e ? ` (${s}–${e})` : s ? ` (from ${s})` : e ? ` (until ${e})` : '')

/** The facts, timeline and handles of one item (Wikidata claims), with every referenced item named. */
export async function research(person, get = getJson) {
  const qid = await resolve(person.name, person.role, get); if (!qid) return null
  const entity = (await get(`${WD}?action=wbgetentities&ids=${qid}&props=claims|sitelinks|descriptions&sitefilter=enwiki&languages=en&format=json`)).entities[qid]
  const c = entity.claims ?? {}; const title = entity.sitelinks?.enwiki?.title ?? null
  const refs = new Set(); for (const p of ['P19', 'P69', 'P108', 'P39', 'P166', 'P26', 'P551', 'P22', 'P25', 'P106', 'P27', 'P1066', 'P2218', 'P3441']) for (const cl of c[p] ?? []) { const v = val(cl); if (v?.id) refs.add(v.id); const u = qual(cl, 'P2237'); if (u?.id) refs.add(u.id); const un = unitId(val(cl)); if (un) refs.add(un); const ac = qual(cl, 'P1344'); if (ac?.id) refs.add(ac.id) }
  const labels = {}; const list = [...refs]
  for (let i = 0; i < list.length; i += 40) { const r = await get(`${WD}?action=wbgetentities&ids=${list.slice(i, i + 40).join('|')}&props=labels&languages=en&format=json`); for (const [k, v] of Object.entries(r.entities ?? {})) labels[k] = v.labels?.en?.value ?? k }
  const src = `https://www.wikidata.org/wiki/${qid}`; const timeline = []; const facts = []
  const born = year(val(c.P569?.[0])?.time); if (born) timeline.push({ year: born, kind: 'life', title: `Born${c.P19 ? ` in ${label(labels, ids(c, 'P19')[0])}` : ''}`, source: src })
  for (const cl of (c.P69 ?? []).filter((x) => val(x)?.id)) { const s = year(qual(cl, 'P580')?.time), e = year(qual(cl, 'P582')?.time), d = year(qual(cl, 'P512')?.time); const y = s ?? e ?? d; if (y) timeline.push({ year: y, kind: 'study', title: `Studied at ${label(labels, val(cl).id)}${e && s ? ` (${s}–${e})` : ''}`, source: src }); else facts.push({ kind: 'study', title: `Studied at ${label(labels, val(cl).id)}`, source: src }) }
  for (const cl of (c.P108 ?? []).filter((x) => val(x)?.id)) { const s = year(qual(cl, 'P580')?.time), e = year(qual(cl, 'P582')?.time); const t = `Worked at ${label(labels, val(cl).id)}${span(s, e)}`; if (s ?? e) timeline.push({ year: s ?? e, kind: 'business', title: t, source: src }); else facts.push({ kind: 'business', title: t, source: src }) }
  for (const cl of (c.P39 ?? []).filter((x) => val(x)?.id)) { const s = year(qual(cl, 'P580')?.time), e = year(qual(cl, 'P582')?.time); const t = `Role: ${label(labels, val(cl).id)}${span(s, e)}`; if (s ?? e) timeline.push({ year: s ?? e, kind: 'business', title: t, source: src }); else facts.push({ kind: 'business', title: t, source: src }) }
  for (const cl of (c.P166 ?? []).filter((x) => val(x)?.id)) { const y = year(qual(cl, 'P585')?.time); const t = `Award: ${label(labels, val(cl).id)}`; if (y) timeline.push({ year: y, kind: 'life', title: t, source: src }); else facts.push({ kind: 'life', title: t, source: src }) }
  for (const cl of (c.P26 ?? []).filter((x) => val(x)?.id)) { const s = year(qual(cl, 'P580')?.time); const t = `Spouse: ${label(labels, val(cl).id)}`; if (s) timeline.push({ year: s, kind: 'life', title: `Married ${label(labels, val(cl).id)}`, source: src }); else facts.push({ kind: 'life', title: t, source: src }) }
  for (const p of ['P22', 'P25']) for (const id of ids(c, p)) facts.push({ kind: 'life', title: `${p === 'P22' ? 'Father' : 'Mother'}: ${label(labels, id)}`, source: src })
  for (const id of ids(c, 'P551')) facts.push({ kind: 'life', title: `Lives or lived in ${label(labels, id)}`, source: src })
  for (const id of ids(c, 'P1066')) facts.push({ kind: 'study', title: `Student of ${label(labels, id)}`, source: src })
  for (const cl of c.P2218 ?? []) { const v = val(cl); const y = year(qual(cl, 'P585')?.time); const uid = unitId(v) ?? qual(cl, 'P2237')?.id; const unit = uid ? label(labels, uid) : ''; const amount = Number(v?.amount); if (y && Number.isFinite(amount)) timeline.push({ year: y, kind: 'money', title: `Net worth estimate: ${amount >= 1e9 ? `${(amount / 1e9).toFixed(1)} billion` : amount >= 1e6 ? `${(amount / 1e6).toFixed(1)} million` : amount} ${unit}`.trim(), source: src, note: 'An estimate as stated in Wikidata, not a verified figure.' }) }
  const h = (p) => val(c[p]?.[0]); const mast = h('P4033')
  const handles = { website: h('P856') ?? null, youtubeChannelId: h('P2397') ?? null, github: h('P2037') ?? null, x: h('P2002') ?? null, instagram: h('P2003') ?? null, facebook: h('P2013') ?? null, linkedin: h('P6634') ?? null, bluesky: h('P12361') ?? null, mastodon: mast ?? null, tiktok: h('P7085') ?? null }
  Object.keys(handles).forEach((k) => handles[k] === null && delete handles[k])
  let about = ''
  if (title) { try { about = (await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)).extract ?? '' } catch { about = '' } }
  const named = (e) => !/\bQ\d{3,}\b/.test(e.title) // an item Wikidata has no English name for is left out, never shown as a code
  timeline.sort((a, b) => a.year - b.year)
  return { name: person.name, role: person.role, country: person.country, wikidata: qid, wikipedia: title, about, aboutSource: title ? `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` : null, handles, timeline: timeline.filter(named), facts: facts.filter(named) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const field = arg('field', 'trending-leaders'); const only = arg('person')
  const cat = CATEGORIES.find((c) => c.key === field); if (!cat) throw new Error(`no field ${field}`)
  const missing = []; let done = 0; const seen = new Set()
  for (const p of cat.people) {
    const f = slug(p.name); if (seen.has(f) || (only && p.name !== only)) continue; seen.add(f)
    const out = join(ROOT, 'scripts/data/leaders', field, `${f}.json`)
    if (existsSync(out) && !process.argv.includes('--refresh') && !process.argv.includes('--rebuild')) { done++; continue }
    try { const r = await research(p); if (!r) { missing.push(p.name); continue }; mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(r, null, 1) + '\n'); done++; console.log(`${p.name}: ${r.timeline.length} dated entries, ${r.facts.length} facts, ${Object.keys(r.handles).length} handles`) } catch (e) { missing.push(`${p.name} (${e.message})`) }
  }
  console.log(`${done} people written; not found: ${missing.length ? missing.join('; ') : 'none'}`)
}
