// Finds company career boards that really exist on Greenhouse, Lever and Ashby (public JSON, one polite request per guess).
//   node scripts/verify-ats-boards.mjs   -> .scratch/ats-verified.jsonl  { ats, slug, name, jobs }   (resumable)
// WIDE=1 also tries every active YC company, not only the ones marked hiring.
// Candidates: slugs seen in public lists (/tmp/claude-1000/harvest), YC companies that are hiring (yc.json), scripts/data/ats-extra.txt (one "name" per line).
// Rules: 1 request per second per host, three hosts in parallel, descriptive agent, nothing private.
import { existsSync, readFileSync, appendFileSync, readdirSync } from 'node:fs'
const H = '/tmp/claude-1000/harvest'
const OUT = '.scratch/ats-verified.jsonl'
const UA = 'CosmicBrowserResearch/1.0 (public career boards, polite)'
const API = {
  greenhouse: (s) => `https://boards-api.greenhouse.io/v1/boards/${s}/jobs`,
  lever: (s) => `https://api.lever.co/v0/postings/${s}?mode=json&limit=1`,
  ashby: (s) => `https://api.ashbyhq.com/posting-api/job-board/${s}`,
  workable: (s) => `https://apply.workable.com/api/v1/widget/accounts/${s}`,
  recruitee: (s) => `https://${s}.recruitee.com/api/offers/`, // a host of its own for every company, so it may go faster
  smartrecruiters: (s) => `https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=1`
}
const GAP = { recruitee: 250, ...(process.env.RATE ? Object.fromEntries(Object.keys(API).map((k) => [k, Number(process.env.RATE)])) : {}) } // RATE=500 starts two requests a second per host
const COUNT = {
  greenhouse: (j) => j.meta?.total ?? j.jobs?.length ?? 0, lever: (j) => (Array.isArray(j) ? j.length : -1), ashby: (j) => j.jobs?.length ?? 0,
  workable: (j) => j.jobs?.length ?? 0, recruitee: (j) => j.offers?.length ?? 0, smartrecruiters: (j) => j.totalFound ?? 0
}
// ATS=workable,recruitee runs only those (another process may run the rest); the default is Greenhouse, Lever and Ashby.
const norm = (t) => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '')
const cands = new Map() // slug -> name
const add = (slug, name) => { slug = slug.toLowerCase(); if (/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug) && !cands.has(slug)) cands.set(slug, name || slug) }
for (const f of readdirSync(H).filter((x) => x.endsWith('.md'))) for (const m of readFileSync(`${H}/${f}`, 'utf8').matchAll(/(?:boards\.greenhouse\.io|job-boards\.greenhouse\.io|jobs\.lever\.co|jobs\.ashbyhq\.com|apply\.workable\.com|careers\.smartrecruiters\.com)\/([A-Za-z0-9_-]+)/g)) add(m[1], m[1])
if (existsSync(`${H}/yc.json`)) for (const c of JSON.parse(readFileSync(`${H}/yc.json`, 'utf8'))) if (c.status === 'Active' && (c.isHiring || process.env.WIDE)) { add(norm(c.name), c.name); try { const h = new URL(c.website).hostname.replace(/^www\./, '').split('.')[0]; add(h, c.name) } catch {} }
if (existsSync(`${H}/hn-companies.txt`)) for (const l of readFileSync(`${H}/hn-companies.txt`, 'utf8').split('\n')) { const n = l.trim(); if (n && !/^[a-z]+: /i.test(n)) { add(norm(n), n); add(n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), n) } } // names from the monthly "Who is hiring" threads
if (existsSync('scripts/data/ats-extra.txt')) for (const l of readFileSync('scripts/data/ats-extra.txt', 'utf8').split('\n')) { const n = l.trim(); if (n && !n.startsWith('#')) { add(norm(n), n); add(n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), n) } }
const done = new Set(existsSync(OUT) ? readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map((l) => { const j = JSON.parse(l); return `${j.ats}:${j.slug}` }) : [])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
console.log(`${cands.size} candidate slugs`)
async function lane(ats) {
  // One request is STARTED each second per host (polite), several may be in flight, so a slow answer does not slow the pace.
  const todo = [...cands].filter(([slug]) => !done.has(`${ats}:${slug}`)); let hit = 0, tried = 0, next = 0, slot = Date.now()
  async function worker() {
    while (next < todo.length) {
      const [slug, name] = todo[next++]
      const at = Math.max(Date.now(), slot); slot = at + (GAP[ats] ?? 1000); await sleep(at - Date.now())
      let jobs = -1
      try {
        const r = await fetch(API[ats](slug), { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) })
        if (r.ok) jobs = COUNT[ats](await r.json())
      } catch {}
      appendFileSync(OUT, JSON.stringify({ ats, slug, name, jobs }) + '\n')
      tried++; if (jobs > 0) hit++
      if (tried % 200 === 0) console.log(ats, tried, 'tried', hit, 'found')
    }
  }
  await Promise.all([worker(), worker(), worker()])
  console.log(ats, 'done', tried, 'tried', hit, 'found')
}
const ONLY = (process.env.ATS ?? 'greenhouse,lever,ashby').split(',').filter(Boolean)
await Promise.all(ONLY.map(lane))
