// Researches the companies of scripts/data/world-companies.mjs from Wikidata and Wikipedia, and adds the curated funding rounds of scripts/data/company-rounds.json:
//   node scripts/enrich-companies.mjs --domain=ai-and-machine-learning [--company="OpenAI"] [--refresh] [--rebuild]
//   -> scripts/data/companies/<domain>/<slug>.json   { name, role (what it does), country, stage, wikidata, wikipedia, about, handles{}, timeline[], facts[] }
// Same rules as the leaders: public, sourced facts; every entry has a source and a year; a company Wikidata cannot resolve is reported, never guessed.
// Timeline kinds: overview (founded, listed, products), funding (curated rounds, listing), growth (employees, revenue, market value by year), team (founders, chief executives).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { COMPANY_DOMAINS } from './data/world-companies.mjs'
import { slug } from './gen-all-scrapping.mjs'
import { WD, getJson, ids, label, qual, span, unitId, val, year } from './enrich-leaders.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=').slice(1).join('=')
const money = (amount, unit) => { const n = Number(amount); const u = unit ? ` ${unit}` : ''; return `${n >= 1e12 ? `${(n / 1e12).toFixed(2)} trillion` : n >= 1e9 ? `${(n / 1e9).toFixed(1)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n.toLocaleString('en-US')}${u}` }

/** Find the Wikidata item of a company: a non-human with an inception date, website or industry, preferring one whose description fits the words of what it does. */
export async function resolveCompany(name, about, get = getJson) {
  const found = await get(`${WD}?action=wbsearchentities&search=${encodeURIComponent(name)}&language=en&type=item&limit=7&format=json`)
  const cands = (found.search ?? []).map((s) => s.id); if (!cands.length) return null
  const ents = (await get(`${WD}?action=wbgetentities&ids=${cands.join('|')}&props=claims|descriptions&languages=en&format=json`)).entities ?? {}
  const ok = cands.filter((id) => { const c = ents[id]?.claims ?? {}; return !ids(c, 'P31').includes('Q5') && (c.P571 || c.P856 || c.P452) })
  const words = about.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 4)
  return ok.find((id) => words.some((w) => (ents[id].descriptions?.en?.value ?? '').toLowerCase().includes(w))) ?? ok[0] ?? null
}

/** The facts, growth and team of one company, with every referenced item named, plus its curated rounds. */
export async function researchCompany(company, rounds = [], get = getJson) {
  const qid = await resolveCompany(company.name, company.about, get); if (!qid) return null
  const entity = (await get(`${WD}?action=wbgetentities&ids=${qid}&props=claims|sitelinks|descriptions&sitefilter=enwiki&languages=en&format=json`)).entities[qid]
  const c = entity.claims ?? {}; const title = entity.sitelinks?.enwiki?.title ?? null
  const refs = new Set(); for (const p of ['P112', 'P159', 'P452', 'P169', 'P488', 'P414', 'P749', 'P1056', 'P17', 'P3320', 'P127']) for (const cl of c[p] ?? []) { const v = val(cl); if (v?.id) refs.add(v.id) }
  for (const p of ['P2139', 'P2226', 'P2295', 'P2403']) for (const cl of c[p] ?? []) { const un = unitId(val(cl)); if (un) refs.add(un) }
  const labels = {}; const list = [...refs]
  for (let i = 0; i < list.length; i += 40) { const r = await get(`${WD}?action=wbgetentities&ids=${list.slice(i, i + 40).join('|')}&props=labels&languages=en&format=json`); for (const [k, v] of Object.entries(r.entities ?? {})) labels[k] = v.labels?.en?.value ?? k }
  const src = `https://www.wikidata.org/wiki/${qid}`; const timeline = []; const facts = []; const add = (kind, y, title, extra = {}) => (y ? timeline.push({ year: y, kind, title, source: src, ...extra }) : facts.push({ kind, title, source: src }))
  const inc = year(val(c.P571?.[0])?.time); if (inc) timeline.push({ year: inc, kind: 'overview', title: `Founded${c.P159 ? ` in ${label(labels, ids(c, 'P159')[0])}` : ''}`, source: src })
  for (const id of ids(c, 'P112')) facts.push({ kind: 'team', title: `Founder: ${label(labels, id)}`, source: src })
  for (const id of ids(c, 'P452')) facts.push({ kind: 'overview', title: `Industry: ${label(labels, id)}`, source: src })
  for (const id of ids(c, 'P749')) facts.push({ kind: 'overview', title: `Parent company: ${label(labels, id)}`, source: src })
  for (const id of ids(c, 'P1056')) facts.push({ kind: 'overview', title: `Product: ${label(labels, id)}`, source: src })
  for (const cl of (c.P414 ?? []).filter((x) => val(x)?.id)) { const t = qual(cl, 'P249'); const y = year(qual(cl, 'P580')?.time); add('funding', y, `Listed on ${label(labels, val(cl).id)}${t ? ` (${t})` : ''}`) }
  for (const cl of (c.P169 ?? []).filter((x) => val(x)?.id)) { const s = year(qual(cl, 'P580')?.time), e = year(qual(cl, 'P582')?.time); add('team', s ?? e, `Chief executive: ${label(labels, val(cl).id)}${span(s, e)}`) }
  for (const cl of (c.P488 ?? []).filter((x) => val(x)?.id)) { const s = year(qual(cl, 'P580')?.time), e = year(qual(cl, 'P582')?.time); add('team', s ?? e, `Chair: ${label(labels, val(cl).id)}${span(s, e)}`) }
  for (const id of ids(c, 'P3320')) facts.push({ kind: 'team', title: `Board member: ${label(labels, id)}`, source: src })
  for (const [p, name] of [['P1128', 'Employees'], ['P2139', 'Revenue'], ['P2226', 'Market value'], ['P2295', 'Net income'], ['P2403', 'Total assets']]) for (const cl of c[p] ?? []) {
    const v = val(cl); const y = year(qual(cl, 'P585')?.time); const amount = Number(v?.amount); if (!y || !Number.isFinite(amount)) continue
    const un = p === 'P1128' ? '' : (unitId(v) ? label(labels, unitId(v)) : ''); timeline.push({ year: y, kind: 'growth', title: `${name}: ${p === 'P1128' ? amount.toLocaleString('en-US') : money(amount, un)}`, source: src, ...(p === 'P1128' ? {} : { note: 'As stated in Wikidata for that year; an estimate, not an audited figure.' }) })
  }
  for (const r of rounds) timeline.push({ year: r.year, kind: 'funding', title: `${r.round}: ${r.detail}`, source: r.source, note: 'Curated from public reporting; check the source.' })
  const h = (p) => val(c[p]?.[0])
  const handles = { website: h('P856'), github: h('P2037'), x: h('P2002'), instagram: h('P2003'), facebook: h('P2013'), linkedin: h('P4264'), bluesky: h('P12361'), mastodon: h('P4033'), youtubeChannelId: h('P2397'), tiktok: h('P7085') }
  Object.keys(handles).forEach((k) => !handles[k] && delete handles[k])
  let about = ''
  if (title) { try { about = (await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)).extract ?? '' } catch { about = '' } }
  const named = (e) => !/\bQ\d{3,}\b/.test(e.title)
  timeline.sort((a, b) => a.year - b.year)
  return { name: company.name, role: company.about, country: company.country, stage: company.stage, wikidata: qid, wikipedia: title, about, aboutSource: title ? `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` : null, handles, timeline: timeline.filter(named), facts: facts.filter(named) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const key = arg('domain', 'ai-and-machine-learning'); const only = arg('company')
  const dom = COMPANY_DOMAINS.find((d) => d.key === key); if (!dom) throw new Error(`no domain ${key}`)
  const rounds = JSON.parse(readFileSync(join(ROOT, 'scripts/data/company-rounds.json'), 'utf8')).companies
  const missing = []; let done = 0; const seen = new Set()
  for (const co of dom.companies) {
    const f = slug(co.name); if (seen.has(f) || (only && co.name !== only)) continue; seen.add(f)
    const out = join(ROOT, 'scripts/data/companies', key, `${f}.json`)
    if (existsSync(out) && !process.argv.includes('--refresh') && !process.argv.includes('--rebuild')) { done++; continue }
    try { const r = await researchCompany(co, rounds[f] ?? []); if (!r) { missing.push(co.name); continue }; mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(r, null, 1) + '\n'); done++; console.log(`${co.name}: ${r.timeline.length} dated entries, ${r.facts.length} facts, ${Object.keys(r.handles).length} handles`) } catch (e) { missing.push(`${co.name} (${e.message})`) }
  }
  console.log(`${done} companies written; not found: ${missing.length ? missing.join('; ') : 'none'}`)
}
