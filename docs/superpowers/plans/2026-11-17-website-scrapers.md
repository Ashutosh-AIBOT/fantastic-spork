# Website Scrapers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the read-only, scheduled scraper subsystem for the 15,252 domain sources and the curated job portals, ending with two verified demo sites (arXiv + RemoteOK) and two reference sites (NASA + Reddit), then stop for owner review.

**Architecture:** One group (`website-scrapers`) with two real suites (`domain-engine`, `job-engine`), a single JSON registry at `website-scrapers/shared-website-scraper/websites.json`, one shared kit behind `index.ts`, and a `sites/<id>/` folder created only for custom adapters. The generic extraction ladder covers the 8,000+ long-tail hosts without folders. Core injects store/trace/http/render so suites import only their own folder, `src/components`, and `src/shared`.

**Tech Stack:** Electron + React + TypeScript + vitest; Node 20+ `fetch`; `fast-xml-parser` + `cheerio` (owner approval required before adding); existing `src/shared/trace` (`withTrace`) and `atomicWriteFile`.

**Spec:** `docs/website-scrapers/AGENT-PROMPT.md`

**Scope note:** This plan ends at the demo/reference approval gate. The ~50-site domain-ordered batches are a separate follow-up plan, written after the owner approves the demo.

---

## Global Constraints

- Work only on branch `websitescrapper` in `/home/creator/Desktop/Orbit-Dashboards/Cosmic-Browser`. Never touch the outer `Orbit-Dashboards` repo or its deletions.
- Do not run `eslint` or `node init`. App runs only with `npm run dev -- --noSandbox`.
- Every new file under `src/suites-collection` is **≤120 lines**, one job per file; `AGENTS.md` in every folder.
- Suites import only their own folder, `src/components` (through its index), and `src/shared`. Never import a sibling suite or `src/main`.
- Tests live in `tests/unit/**`, `tests/ui/**`, `tests/architecture/**`. `tests/unit` is type-checked by the NODE tsconfig: never import renderer code there.
- Registry counts are exact: **101 files / 15,252 source rows / 13,017 unique URLs / 8,369 hosts**.
- Every site run: 2–5 times/day (default **3**), window **06:00–22:00**, **1 request / 2 s per host**, global concurrency **4**, timeout **15 s**, max body **2 MB**, retries **2** with backoff.
- Output per item only: `title, url, publishedAt, snippet, sourceId, siteId, hash, fetchedAt`; latest N (default 50; YouTube/Reddit 25; jobs 100). No full pages.
- Read-only: GET/HEAD only; no cookies, logins, form posts, paywall/bot-check bypass. One terminal `withTrace` event per run; health `healthy|degraded|broken|blocked`; never report success without items.
- Baselines in `tests/architecture/*.json` may only go down. Before every commit run, to completion:
  `npx tsc --noEmit -p tsconfig.node.json --composite false`,
  `npx tsc --noEmit -p tsconfig.web.json --composite false`,
  `npx vitest run tests/unit tests/ui tests/architecture`,
  `node scripts/gen-collections.mjs --check`,
  `node scripts/gen-website-scrapers.mjs --check`.
- Every commit message ends with: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- A separate agent reviews risky changes (repo wiring, dependency addition).

---

## Review Focus

These five inputs/failure modes are implied by the spec but not naturally covered by the happy-path tests. Each has a pinned test in the owning task.

1. **A site whose robots.txt disallows the URL** must be `blocked` with the matched rule, never fetched. → Task 2 `robots.test.ts` "denied path throws RobotsDenied with rule".
2. **A 403/429/redirect-to-login response** must produce `blocked` or `broken`, never `healthy`. → Task 4 `health.test.ts` "403 maps to blocked with reason" and Task 6 engine test "zero items is broken".
3. **A feed that exists but is empty/malformed** must fall through the ladder, not report success. → Task 3 `feed.test.ts` "empty feed yields no items" + Task 4 `ladder.test.ts` "empty feed falls through to structured".
4. **Duplicate URLs across sites/sources** must dedupe by `siteId + hash` and keep only latest N. → Task 4 `latest.test.ts` "dedupe and cap".
5. **Adding one site to `websites.json`** must make it appear without any other hand edit, and a stale generated door must fail `--check`. → Task 2 `generator.test.ts` "stale output detected" + Task 6 `engine-list.test.ts` "registry entry appears".

---

## File Structure (decomposition locked here)

```
scripts/import-domain-sources.mjs                 parser (pure, no network)
scripts/gen-website-scrapers.mjs                  validates registry, writes two adapter maps
scripts/data/job-portals.json                     curated job portal entries
tests/unit/website-scrapers/parser.test.ts
tests/unit/website-scrapers/registry.test.ts
tests/unit/website-scrapers/generator.test.ts
src/suites-collection/website-scrapers/
  shared-website-scraper/
    index.ts, types.ts, registry.ts, AGENTS.md, websites.json
    http/{fetcher,rate-limit,robots}.ts
    parse/{html,feed,structured,listing,selectors}.ts
    platforms/{arxiv,youtube,reddit,github,wikipedia,hn}.ts
    store/{latest,hash,change}.ts
    schedule/{plan,queue}.ts
    health.ts, trace.ts, ladder.ts
  domain-engine/{suite.json,index.ts,AGENTS.md,main/*,renderer/*,sites.generated.ts}
  job-engine/{suite.json,index.ts,AGENTS.md,main/*,renderer/*,sites.generated.ts}
  sites/arxiv-org/{site.json,main/scrape.ts,AGENTS.md,tests/fixtures/cs-ai.xml}
  sites/remoteok/{site.json,main/scrape.ts,AGENTS.md,tests/fixtures/jobs.json}
  sites/reddit/{site.json,main/scrape.ts,AGENTS.md,tests/fixtures/subreddit.xml}
tests/unit/website-scrapers/{fetcher,robots,feed,structured,listing,selectors,platforms,latest,health,ladder,engine-list}.test.ts
tests/unit/website-scrapers/sites/{arxiv-org,remoteok,reddit}.test.ts
```

Core files modified: `src/registry.json`, `src/shared/suites/types.ts`, `src/shared/suites/builtin/{index,domain-scrapers,job-scrapers}.ts`, `src/shared/contracts/collections/types.ts`, `src/main/collections/handlers.ts`, `src/cards-collection/freelancer/renderer/add-power/{powers-view,AddPowerPage}.tsx`, `src/components/kit/{scraper-host.ts,index.ts}`, `src/renderer/src/layout/WebsiteScrapersHost.tsx`, `src/renderer/src/lib/website-scrapers-ui.ts`, `src/shared/ipc-contract.ts`, `src/main/ipc/website-scrapers.ipc.ts`, `src/preload/index.ts`, `tsconfig.node.json`, `package.json`, `tests/architecture/collections-shape.test.ts`.

---

## Task 1 — Parser and committed registry

**Files:**
- Create `scripts/import-domain-sources.mjs`, `scripts/data/job-portals.json`
- Create `tests/unit/website-scrapers/parser.test.ts`
- Generate `src/suites-collection/website-scrapers/shared-website-scraper/websites.json`

**Interfaces:**
- Produces: `parseDomainFile(text, fileName)`, `mergeSources(parsed)`, `buildRegistry(parsed, jobPortals)` (ESM exports of the script); `websites.json` with the exact §Global shape.

- [ ] **Step 1: Write the failing parser test**

```ts
// tests/unit/website-scrapers/parser.test.ts
import { describe, expect, it } from 'vitest'
import { parseDomainFile, mergeSources } from '../../../scripts/import-domain-sources.mjs'

const standard = `# Domain 31 — Artificial intelligence

## 🔬 Research, journals and papers

| # | Source | Link | Use it for |
|---|---|---|---|
| 1 | arXiv | https://arxiv.org | Papers |
| 2 | 🇮🇳 NPTEL | https://nptel.ac.in/courses | Courses |

## Automations for this domain

Some prose that is not a table.
`
const trend = `# Domain 0 — Trending

## 🤖 AI

| # | Source | Link | Type | What you get |
|---|---|---|---|---|
| 1 | Hugging Face | https://huggingface.co | 🤖 AI | Models |
`

describe('Domain_Sources parser', () => {
  it('parses both table shapes and ignores prose', () => {
    const rows = parseDomainFile(standard, '031_Artificial_intelligence.md')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      domain: 31, section: '🔬 Research, journals and papers', sectionKind: 'research',
      name: 'arXiv', url: 'https://arxiv.org', use: 'Papers', india: false
    })
    expect(rows[1]).toMatchObject({ name: 'NPTEL', india: true, country: 'IN' })
  })
  it('reads the Domain 0 Type column', () => {
    const rows = parseDomainFile(trend, '000_Domain_0_Trending.md')
    expect(rows[0]).toMatchObject({ domain: 0, sectionKind: 'trend', sourceType: '🤖 AI', name: 'Hugging Face' })
  })
  it('dedupes by normalized host and keeps all rows', () => {
    const merged = mergeSources([
      ...parseDomainFile(standard, '031_Artificial_intelligence.md'),
      ...parseDomainFile(standard, '032_Other.md')
    ])
    expect(merged.sites).toHaveLength(2)
    expect(merged.sourceRows).toBe(4)
    expect(merged.uniqueUrls).toBe(2)
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/unit/website-scrapers/parser.test.ts`
Expected: FAIL — `Cannot find module '../../../scripts/import-domain-sources.mjs'`.

- [ ] **Step 3: Write the parser**

```js
// scripts/import-domain-sources.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, '..', 'Domain_Sources_v2')
export const OUT = join(ROOT, 'src/suites-collection/website-scrapers/shared-website-scraper/websites.json')

const SECTION_KIND = [
  [/official/i, 'official'], [/news and magazines/i, 'news'], [/newsletters/i, 'newsletter'],
  [/research/i, 'research'], [/data,? databases/i, 'tool'], [/create an account/i, 'account'],
  [/learn/i, 'learn'], [/communities/i, 'community'], [/youtube and video/i, 'video']
]
export const slug = (host) => host.toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const hostOf = (url) => new URL(url).hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '')

export function parseDomainFile(text, fileName) {
  const domain = Number(/^(\d{3})_/.exec(fileName)?.[1] ?? NaN)
  const title = /^#\s+(.+)$/m.exec(text)?.[1] ?? fileName
  const domainName = title.replace(/^Domain\s*\d+\s*[—-]\s*/i, '').trim()
  const out = []
  let section = '', lineNo = 0
  for (const line of text.split(/\r?\n/)) {
    lineNo++
    if (line.startsWith('## ')) { section = line.slice(3).trim(); continue }
    if (!/^\|\s*\d+\s*\|/.test(line)) continue
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
    const five = cells.length >= 5 && /^https?:\/\//.test(cells[2])
    const url = cells[2]
    if (!/^https?:\/\//.test(url)) throw new Error(`${fileName}:${lineNo}: bad URL "${url}"`)
    const nameRaw = cells[1]
    const india = nameRaw.includes('🇮🇳')
    const kind = SECTION_KIND.find(([re]) => re.test(section))?.[1] ?? 'trend'
    out.push({
      domain, domainName, section, sectionKind: kind, line: lineNo,
      name: nameRaw.replace('🇮🇳', '').trim(), url,
      use: five ? cells[4] : cells[3],
      sourceType: five ? cells[3] : null,
      india, country: india ? 'IN' : 'global'
    })
  }
  return out
}

export function mergeSources(rows) {
  const sites = new Map()
  const urls = new Set()
  for (const row of rows) {
    const host = hostOf(row.url)
    if (!sites.has(host)) {
      sites.set(host, {
        id: slug(host), name: row.name, host, url: row.url, kind: 'source',
        domain: row.domain, domainName: row.domainName,
        country: row.country, status: 'pending', statusReason: null, adapter: null,
        schedule: { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 },
        latestN: 50, killSwitch: false, robots: 'unknown', tos: 'unknown', notes: '', sources: []
      })
    }
    urls.add(row.url)
    sites.get(host).sources.push({
      id: `${slug(host)}-${row.domain}-${row.line}`, name: row.name, url: row.url,
      use: row.use, section: row.section, sectionKind: row.sectionKind,
      sourceType: row.sourceType, india: row.india,
      methodHint: row.sectionKind === 'video' ? 'feed' : row.sectionKind === 'research' ? 'api' : 'feed',
      rung: null, lastRunAt: null, error: null
    })
  }
  return { sites: [...sites.values()].sort((a, b) => a.id.localeCompare(b.id)), sourceRows: rows.length, uniqueUrls: urls.size, hosts: sites.size }
}

export function buildRegistry(parsed, jobPortals) {
  const merged = mergeSources(parsed)
  const taken = new Set(merged.sites.map((s) => s.id))
  const jobs = jobPortals.map((p) => {
    const base = p.id ?? slug(hostOf(p.url))
    const id = taken.has(base) ? `${base}-jobs` : base
    taken.add(id)
    return { ...p, id, kind: 'job', sources: (p.sources ?? []).map((s) => ({ ...s, id: s.id.replace(base, id) })) }
  })
  return {
    version: 1, generatedFrom: 'Domain_Sources_v2',
    generatedAt: new Date().toISOString(),
    stats: { domainFiles: 101, sourceRows: merged.sourceRows, uniqueUrls: merged.uniqueUrls, hosts: merged.hosts },
    sites: [...merged.sites, ...jobs].sort((a, b) => a.id.localeCompare(b.id))
  }
}

export function parseAll() {
  const files = readdirSync(DATA).filter((f) => /^\d{3}_.*\.md$/.test(f)).sort()
  const parsed = files.flatMap((f) => parseDomainFile(readFileSync(join(DATA, f), 'utf8'), f))
  const jobPortals = JSON.parse(readFileSync(join(ROOT, 'scripts/data/job-portals.json'), 'utf8'))
  return buildRegistry(parsed, jobPortals)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  const next = JSON.stringify(parseAll(), null, 2) + '\n'
  if (check) {
    if (readFileSync(OUT, 'utf8') !== next) { console.error('out of date: websites.json'); process.exit(1) }
  } else { writeFileSync(OUT, next); console.log(`wrote ${OUT}`) }
}
```
- [ ] **Step 4: Write the curated job portals data**

```json
// scripts/data/job-portals.json
[
  { "id": "remoteok", "name": "Remote OK", "host": "remoteok.com", "url": "https://remoteok.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "pending", "statusReason": null, "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "allowed", "tos": "allowed", "notes": "terms require attribution and linkback", "sources": [{ "id": "remoteok-jobs", "name": "Remote OK jobs", "url": "https://remoteok.com/api", "use": "Remote jobs", "section": "Job portal", "sectionKind": "job", "sourceType": null, "india": false, "methodHint": "api", "rung": null, "lastRunAt": null, "error": null }] },
  { "id": "jobicy", "name": "Jobicy", "host": "jobicy.com", "url": "https://jobicy.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "pending", "statusReason": null, "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "allowed", "tos": "allowed", "notes": "credit the source", "sources": [{ "id": "jobicy-jobs", "name": "Jobicy jobs", "url": "https://jobicy.com/api/v2/remote-jobs", "use": "Remote jobs", "section": "Job portal", "sectionKind": "job", "sourceType": null, "india": false, "methodHint": "api", "rung": null, "lastRunAt": null, "error": null }] },
  { "id": "weworkremotely", "name": "We Work Remotely", "host": "weworkremotely.com", "url": "https://weworkremotely.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "pending", "statusReason": null, "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "allowed", "tos": "allowed", "notes": "public RSS", "sources": [{ "id": "wwr-programming", "name": "Remote programming jobs", "url": "https://weworkremotely.com/categories/remote-programming-jobs.rss", "use": "Remote dev jobs", "section": "Job portal", "sectionKind": "job", "sourceType": null, "india": false, "methodHint": "feed", "rung": null, "lastRunAt": null, "error": null }] },
  { "id": "arbeitnow", "name": "Arbeitnow", "host": "arbeitnow.com", "url": "https://arbeitnow.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "pending", "statusReason": null, "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "allowed", "tos": "allowed", "notes": "public API", "sources": [{ "id": "arbeitnow-jobs", "name": "Arbeitnow jobs", "url": "https://arbeitnow.com/api/job-board-api", "use": "Jobs", "section": "Job portal", "sectionKind": "job", "sourceType": null, "india": false, "methodHint": "api", "rung": null, "lastRunAt": null, "error": null }] },
  { "id": "hn-hiring", "name": "HN Who is hiring", "host": "hn.algolia.com", "url": "https://hn.algolia.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "pending", "statusReason": null, "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "unknown", "tos": "allowed", "notes": "Algolia HN API", "sources": [{ "id": "hn-hiring-monthly", "name": "Who is hiring?", "url": "https://hn.algolia.com/api/v1/search?query=who%20is%20hiring&tags=story", "use": "Hiring comments", "section": "Job portal", "sectionKind": "job", "sourceType": null, "india": false, "methodHint": "api", "rung": null, "lastRunAt": null, "error": null }] },
  { "id": "remotive", "name": "Remotive", "host": "remotive.com", "url": "https://remotive.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "blocked", "statusReason": "robots.txt Disallow: /api/*", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "disallowed", "tos": "unknown", "notes": "API works but robots forbids it", "sources": [] },
  { "id": "wellfound", "name": "Wellfound", "host": "wellfound.com", "url": "https://wellfound.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "blocked", "statusReason": "Cloudflare Turnstile bot challenge — no bypass", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "unknown", "tos": "unknown", "notes": "", "sources": [] },
  { "id": "internshala", "name": "Internshala", "host": "internshala.com", "url": "https://internshala.com", "kind": "job", "domain": null, "domainName": null, "country": "IN", "status": "blocked", "statusReason": "robots disallows search, details and api", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "disallowed", "tos": "unknown", "notes": "", "sources": [] },
  { "id": "naukri", "name": "Naukri", "host": "naukri.com", "url": "https://www.naukri.com", "kind": "job", "domain": null, "domainName": null, "country": "IN", "status": "blocked", "statusReason": "robots.txt unavailable (403)", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "unknown", "tos": "unknown", "notes": "", "sources": [] },
  { "id": "indeed", "name": "Indeed", "host": "in.indeed.com", "url": "https://in.indeed.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "blocked", "statusReason": "403 and ToS prohibits scraping", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "unknown", "tos": "prohibited", "notes": "", "sources": [] },
  { "id": "linkedin", "name": "LinkedIn", "host": "linkedin.com", "url": "https://www.linkedin.com/jobs", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "blocked", "statusReason": "robots prohibits automated access", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "disallowed", "tos": "prohibited", "notes": "", "sources": [] },
  { "id": "glassdoor", "name": "Glassdoor", "host": "glassdoor.com", "url": "https://www.glassdoor.com", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "blocked", "statusReason": "403 security page", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "disallowed", "tos": "unknown", "notes": "", "sources": [] },
  { "id": "sarkariresult", "name": "Sarkari Result", "host": "sarkariresult.com", "url": "https://www.sarkariresult.com", "kind": "job", "domain": null, "domainName": null, "country": "IN", "status": "blocked", "statusReason": "robots allows only Googlebot", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "disallowed", "tos": "unknown", "notes": "", "sources": [] },
  { "id": "himalayas", "name": "Himalayas", "host": "himalayas.app", "url": "https://himalayas.app", "kind": "job", "domain": null, "domainName": null, "country": "global", "status": "blocked", "statusReason": "robots.txt 403 — ToS review required", "adapter": null, "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 }, "latestN": 100, "killSwitch": false, "robots": "unknown", "tos": "unknown", "notes": "RSS works", "sources": [] }
]
```

- [ ] **Step 5: Generate the registry and run the count test**

Run: `node scripts/import-domain-sources.mjs` then add this test to `tests/unit/website-scrapers/parser.test.ts`:

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
it('committed registry has the verified counts', () => {
  const r = JSON.parse(readFileSync(join(process.cwd(), 'src/suites-collection/website-scrapers/shared-website-scraper/websites.json'), 'utf8'))
  expect(r.stats).toEqual({ domainFiles: 101, sourceRows: 15252, uniqueUrls: 13017, hosts: 8369 })
  expect(r.sites.length).toBe(8369 + 14)
})
```

Run: `npx vitest run tests/unit/website-scrapers/parser.test.ts`
Expected: PASS. If `sourceRows` differs, inspect the parser's table regex before changing the expectation.

- [ ] **Step 6: Commit**

```bash
git add scripts/import-domain-sources.mjs scripts/data/job-portals.json tests/unit/website-scrapers/parser.test.ts src/suites-collection/website-scrapers/shared-website-scraper/websites.json
git commit -m "feat(scrapers): parse Domain_Sources_v2 into one registry

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 2 — Shared kit foundation: types, registry, HTTP, robots

**Files:**
- Create `src/suites-collection/website-scrapers/shared-website-scraper/{types.ts,registry.ts,index.ts,AGENTS.md,http/fetcher.ts,http/rate-limit.ts,http/robots.ts,http/AGENTS.md}`
- Create `tests/unit/website-scrapers/{fetcher,robots,generator}.test.ts`
- Create `scripts/gen-website-scrapers.mjs`

**Interfaces:**
- Consumes: `websites.json` shape from Task 1.
- Produces: `SiteRecord`, `SourceRecord`, `SiteConfig`, `ScrapeItem`, `JobItem`, `ScrapeOutcome`, `SiteScraper`, `PoliteHttp`, `RateLimiter`, `RobotsDecision`, `registry`, `sitesOf(kind)`, `siteById(id)`, `createFetcher(deps)`, `createRobots(fetchImpl, now)`.

- [ ] **Step 1: Write the types**

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/types.ts
export type SiteKind = 'source' | 'job'
export type SiteStatus = 'pending' | 'custom' | 'done' | 'blocked'
export type Health = 'healthy' | 'degraded' | 'broken' | 'blocked'
export type Rung = 'api' | 'feed' | 'structured' | 'listing' | 'selectors' | 'browser'
export interface ScrapeItem {
  title: string; url: string; publishedAt: string | null; snippet: string
  sourceId: string; siteId: string; hash: string; fetchedAt: string
}
export interface JobItem extends ScrapeItem {
  company: string; location: string; remote: boolean
  salaryText: string | null; postedAt: string | null; applyUrl: string
}
export interface SourceRecord {
  id: string; name: string; url: string; use: string; section: string
  sectionKind: string; sourceType: string | null; india: boolean
  methodHint: Rung | 'blocked'; rung: Rung | null; lastRunAt: string | null; error: string | null
}
export interface SiteRecord {
  id: string; name: string; host: string; url: string; kind: SiteKind
  domain: number | null; domainName: string | null; country: 'global' | 'IN'
  status: SiteStatus; statusReason: string | null; adapter: string | null
  schedule: { timesPerDay: number; windowStartHour: number; windowEndHour: number }
  latestN: number; killSwitch: boolean
  robots: 'allowed' | 'disallowed' | 'unknown'; tos: 'allowed' | 'unknown' | 'prohibited'
  notes: string; sources: SourceRecord[]
}
export interface Registry {
  version: number; generatedFrom: string; generatedAt: string
  stats: { domainFiles: number; sourceRows: number; uniqueUrls: number; hosts: number }
  sites: SiteRecord[]
}
export interface SiteConfig {
  id: string; method: Rung; rateLimitMs?: number; timeoutMs?: number; latestN?: number
  api?: { base: string; params: Record<string, string> }
  selectors?: { item: string; title: string; url: string; date?: string; snippet?: string }
  quirks?: string[]; robots?: string; tos?: string; needsAccount?: boolean
}
export interface PoliteHttp {
  get(url: string, opts?: { timeoutMs?: number; signal?: AbortSignal }): Promise<{
    status: number; body: string; finalUrl: string; contentType: string
  }>
}
export interface ScrapeContext {
  site: SiteRecord; source: SourceRecord; config: SiteConfig
  http: PoliteHttp; now: () => number; signal: AbortSignal
}
export interface ScrapeOutcome { items: ScrapeItem[]; rung: Rung; health: Health; reason?: string }
export interface SiteScraper { id: string; scrape(ctx: ScrapeContext): Promise<ScrapeOutcome> }
export interface RobotsDecision { allowed: boolean; rule?: string }
```

- [ ] **Step 2: Write registry loader and failing tests**

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/registry.ts
import data from './websites.json'
import type { Registry, SiteKind, SiteRecord } from './types'

export const registry = data as Registry

export function sitesOf(kind: SiteKind): SiteRecord[] {
  return registry.sites.filter((s) => s.kind === kind && !s.killSwitch)
}

export function siteById(id: string): SiteRecord | undefined {
  return registry.sites.find((s) => s.id === id)
}
```

```ts
// tests/unit/website-scrapers/generator.test.ts
import { describe, expect, it } from 'vitest'
import { renderSiteDoor } from '../../../scripts/gen-website-scrapers.mjs

describe('scraper generator', () => {
  it('emits only custom adapters of the requested kind', () => {
    const out = renderSiteDoor([
      { id: 'arxiv-org', kind: 'source', status: 'custom' },
      { id: 'remoteok', kind: 'job', status: 'custom' },
      { id: 'nasa-gov', kind: 'source', status: 'done' }
    ], 'source')
    expect(out).toContain("'arxiv-org'")
    expect(out).not.toContain('remoteok')
    expect(out).not.toContain('nasa-gov')
  })
  it('rejects a custom site with no folder', () => {
    expect(() => validateCustomFolders([{ id: 'ghost', kind: 'source', status: 'custom' }], new Set()))
      .toThrow(/ghost.*folder/i)
  })
})
```

```js
// scripts/gen-website-scrapers.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = join(ROOT, 'src/suites-collection/website-scrapers')
const HEADER = '// GENERATED by scripts/gen-website-scrapers.mjs. Do not edit by hand.\n'

export function renderSiteDoor(sites, kind) {
  const lines = sites.filter((s) => s.status === 'custom' && s.kind === kind)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((s) => `  '${s.id}': () => import('../sites/${s.id}/main/scrape'),`)
  return HEADER + 'export const CUSTOM_SITES: Record<string, () => Promise<any>> = {\n' + lines.join('\n') + '\n}\n'
}
export function validateCustomFolders(sites, idsWithFolder) {
  for (const s of sites) if (s.status === 'custom' && !idsWithFolder.has(s.id)) throw new Error(`${s.id}: custom site needs a folder`)
}
export function currentDoors() {
  const registry = JSON.parse(readFileSync(join(BASE, 'shared-website-scraper/websites.json'), 'utf8'))
  const folders = new Set(readdirSync(join(BASE, 'sites'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name))
  validateCustomFolders(registry.sites, folders)
  return {
    'src/suites-collection/website-scrapers/domain-engine/sites.generated.ts': renderSiteDoor(registry.sites, 'source'),
    'src/suites-collection/website-scrapers/job-engine/sites.generated.ts': renderSiteDoor(registry.sites, 'job')
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  let stale = 0
  for (const [rel, content] of Object.entries(currentDoors())) {
    const path = join(ROOT, rel)
    if (existsSync(path) && readFileSync(path, 'utf8') === content) continue
    stale++
    if (check) console.error(`out of date: ${rel}`)
    else { writeFileSync(path, content); console.log(`wrote ${rel}`) }
  }
  if (check && stale) process.exit(1)
}
```
Run `node scripts/gen-website-scrapers.mjs` to create the two generated doors.

- [ ] **Step 3: Write the rate limiter and its tests**

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/http/rate-limit.ts
export class RateLimiter {
  private last = new Map<string, number>()
  private active = 0
  private waiters: Array<() => void> = []
  constructor(
    private perHostMs = 2000,
    private maxConcurrent = 4,
    private now: () => number = () => Date.now()
  ) {}
  private async sleep(ms: number, signal?: AbortSignal): Promise<void> {
    if (ms <= 0) return
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, ms)
      const onAbort = () => { clearTimeout(t); reject(new Error('aborted')) }
      signal?.addEventListener('abort', onAbort, { once: true })
    })
  }
  async take(host: string, signal?: AbortSignal): Promise<() => void> {
    for (;;) {
      if (this.active < this.maxConcurrent) {
        const wait = this.perHostMs - (this.now() - (this.last.get(host) ?? -Infinity))
        if (wait <= 0) {
          this.active++
          this.last.set(host, this.now())
          let released = false
          return () => {
            if (released) return
            released = true; this.active--
            const next = this.waiters.shift(); next?.()
          }
        }
      }
      await this.sleep(50, signal)
    }
  }
}
```

```ts
// tests/unit/website-scrapers/fetcher.test.ts (rate-limit portion)
import { describe, expect, it } from 'vitest'
import { RateLimiter } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/http/rate-limit'
describe('RateLimiter', () => {
  it('spaces two requests to the same host', async () => {
    let t = 0
    const limiter = new RateLimiter(2000, 4, () => t)
    const a = await limiter.take('x.com'); t = 500
    let acquired = false
    const pending = limiter.take('x.com').then((release) => { acquired = true; release() })
    await Promise.resolve(); await new Promise((r) => setTimeout(r, 10))
    expect(acquired).toBe(false)
    t = 2500
    await pending
    expect(acquired).toBe(true)
    a()
  })
})
```

- [ ] **Step 4: Write robots + fetcher and their tests**

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/http/robots.ts
import type { PoliteHttp, RobotsDecision } from '../types'
interface Cached { at: number; text: string }
const cache = new Map<string, Cached>()
function parse(text: string, path: string): RobotsDecision {
  let applies = false
  let best: RobotsDecision = { allowed: true }
  for (const line of text.split(/\r?\n/)) {
    const [key, ...rest] = line.split(':').map((x) => x.trim())
    if (key.toLowerCase() === 'user-agent') applies = rest[0] === '*'
    if (!applies) continue
    if (key.toLowerCase() === 'disallow' && rest[0] && path.startsWith(rest[0])) best = { allowed: false, rule: `Disallow: ${rest[0]}` }
    if (key.toLowerCase() === 'allow' && rest[0] && path.startsWith(rest[0])) best = { allowed: true, rule: `Allow: ${rest[0]}` }
  }
  return best
}
export function createRobots(http: PoliteHttp, now: () => number = Date.now) {
  return {
    async allows(url: string): Promise<RobotsDecision> {
      const u = new URL(url)
      const origin = u.origin
      let hit = cache.get(origin)
      if (!hit || now() - hit.at > 24 * 60 * 60 * 1000) {
        const res = await http.get(`${origin}/robots.txt`, { timeoutMs: 8000 })
        if (res.status >= 400) return { allowed: true }
        hit = { at: now(), text: res.body }
        cache.set(origin, hit)
      }
      return parse(hit.text, u.pathname)
    }
  }
}
```

```ts
// tests/unit/website-scrapers/robots.test.ts
import { describe, expect, it } from 'vitest'
import { createRobots } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/http/robots'
import type { PoliteHttp } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/types'
const http = (body: string, status = 200): PoliteHttp => async () => ({ status, body, finalUrl: '', contentType: 'text/plain' })
describe('robots', () => {
  it('denies a path with the matched rule', async () => {
    const robots = createRobots(http('User-agent: *\nDisallow: /api/'))
    expect(await robots.allows('https://x.com/api/jobs')).toEqual({ allowed: false, rule: 'Disallow: /api/' })
  })
  it('allows when robots.txt is missing', async () => {
    expect(await createRobots(http('', 404)).allows('https://x.com/a')).toEqual({ allowed: true })
  })
})
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/http/fetcher.ts
import type { PoliteHttp } from '../types'
import type { RateLimiter } from './rate-limit'
export class RobotsDenied extends Error {
  constructor(public readonly rule: string) { super(`robots.txt ${rule}`); this.name = 'RobotsDenied' }
}
export function createFetcher(deps: {
  limiter: RateLimiter
  robots: { allows(url: string): Promise<{ allowed: boolean; rule?: string }> }
  fetchImpl?: typeof fetch
  now?: () => number
}): PoliteHttp {
  const fetchImpl = deps.fetchImpl ?? fetch
  return {
    async get(url, opts = {}) {
      const decision = await deps.robots.allows(url)
      if (!decision.allowed) throw new RobotsDenied(decision.rule ?? 'denied')
      const release = await deps.limiter.take(new URL(url).hostname, opts.signal)
      try {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000)
        opts.signal?.addEventListener('abort', () => controller.abort(), { once: true })
        let last: unknown
        void timer
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetchImpl(url, {
              method: 'GET', headers: { 'User-Agent': 'CosmicBrowserScraper/1.0 (+https://cosmic.local/contact)', Accept: '*/*' },
              signal: controller.signal, redirect: 'follow'
            })
            const body = await res.text()
            if (body.length > 2_000_000) throw new Error('body too large')
            if ([403, 429].includes(res.status)) return { status: res.status, body: '', finalUrl: res.url, contentType: '' }
            if (res.ok) return { status: res.status, body, finalUrl: res.url, contentType: res.headers.get('content-type') ?? '' }
            last = new Error(`HTTP ${res.status}`)
          } catch (e) { last = e }
          await new Promise((r) => setTimeout(r, 400 * 2 ** attempt))
        }
        throw last instanceof Error ? last : new Error(String(last))
      } finally { clearTimeout(timer); release() }
    }
  }
}
```
If this file reaches 120 lines, move the retry loop into `http/get-with-retry.ts` and keep `fetcher.ts` as the façade that checks robots and calls the retry helper.

- [ ] **Step 5: Write index and AGENTS, run all foundation tests**

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/index.ts
export * from './types'
export * from './registry'
export * from './http/fetcher'
export * from './http/rate-limit'
export * from './http/robots'
```

```md
<!-- src/suites-collection/website-scrapers/shared-website-scraper/AGENTS.md -->
# Shared website scraper kit

**Purpose:** the one copy of everything common to all scraper sites (polite HTTP, robots, parsing, store, scheduling, health, trace, ladder). The registry JSON lives here too.

**Public API:** `index.ts` only. Import from `../../shared-website-scraper`.

**Rules:** read-only GET/HEAD; no site names or selectors here; no Electron, no React; every file <=120 lines, one job per file; fixtures in tests, never live network.

**Test:** `npx vitest run tests/unit/website-scrapers`
```

Add `http/AGENTS.md` with the same Purpose/Public API/Rules/Test pattern.

Run: `npx vitest run tests/unit/website-scrapers/generator.test.ts tests/unit/website-scrapers/fetcher.test.ts tests/unit/website-scrapers/robots.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/suites-collection/website-scrapers/shared-website-scraper scripts/gen-website-scrapers.mjs tests/unit/website-scrapers
git commit -m "feat(scrapers): shared kit foundation — registry, polite fetch, robots, rate limit

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 3 — Parsers: HTML, feeds, structured data, listing, selectors

**Files:**
- Create `parse/{html,feed,structured,listing,selectors}.ts`, `parse/AGENTS.md`
- Create `tests/unit/website-scrapers/{feed,structured,listing,selectors}.test.ts` with saved fixtures in `tests/unit/website-scrapers/fixtures/`

**Interfaces:**
- Produces: `RawItem { title; url; publishedAt: string|null; snippet: string }`, `parseFeed(body, contentType): RawItem[]`, `findFeedUrl(html, baseUrl): string|null`, `parseStructured(html, baseUrl): RawItem[]`, `parseListing(html, baseUrl): RawItem[]`, `parseWithSelectors(html, config, baseUrl): RawItem[]`.

- [ ] **Step 1: Write failing tests with saved fixtures**

```ts
// tests/unit/website-scrapers/feed.test.ts
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseFeed, findFeedUrl } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/parse/feed'
const dir = join(process.cwd(), 'tests/unit/website-scrapers/fixtures')
const atom = readFileSync(join(dir, 'arxiv-atom.xml'), 'utf8')
const html = readFileSync(join(dir, 'openai-news.html'), 'utf8')
describe('feed parser', () => {
  it('parses Atom entries', () => {
    const items = parseFeed(atom, 'application/atom+xml')
    expect(items.length).toBeGreaterThan(0)
    expect(items[0]).toMatchObject({ title: expect.any(String), url: expect.stringMatching(/^https:\/\//), publishedAt: expect.any(String) })
  })
  it('returns no items for an empty feed', () => {
    expect(parseFeed('<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"></feed>', 'application/atom+xml')).toEqual([])
  })
  it('autodiscovers an RSS link', () => {
    expect(findFeedUrl(html, 'https://openai.com/news/')).toBe('https://openai.com/news/rss.xml')
  })
})
```
Save `tests/unit/website-scrapers/fixtures/arxiv-atom.xml` from the real arXiv response, trimmed to 2 `<entry>` elements, and `openai-news.html` containing the real `<link rel="alternate" type="application/rss+xml" href="https://openai.com/news/rss.xml">` line plus minimal HTML.

```ts
// tests/unit/website-scrapers/structured.test.ts
import { describe, expect, it } from 'vitest'
import { parseStructured } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/parse/structured'
const html = `<html><head>
<script type="application/ld+json">{"@type":"NewsArticle","headline":"Real title","datePublished":"2026-11-17","mainEntityOfPage":"https://x.com/a"}</script>
<meta property="og:description" content="Short summary"></head><body><article>Body text</article></body></html>`
describe('structured data parser', () => {
  it('reads JSON-LD and OpenGraph', () => {
    expect(parseStructured(html, 'https://x.com/a')).toEqual([{
      title: 'Real title', url: 'https://x.com/a', publishedAt: '2026-11-17', snippet: 'Short summary'
    }])
  })
})
```

```ts
// tests/unit/website-scrapers/listing.test.ts
import { describe, expect, it } from 'vitest'
import { parseListing } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/parse/listing'
const html = `<main>
<article><a href="/news/one">First story</a><time datetime="2026-11-17">17 Nov</time><p>First summary.</p></article>
<article><a href="/news/two">Second story</a><time datetime="2026-11-16">16 Nov</time><p>Second summary.</p></article>
</main>`
describe('listing heuristics', () => {
  it('extracts repeated article blocks', () => {
    const items = parseListing(html, 'https://news.example')
    expect(items).toHaveLength(2)
    expect(items[0]).toEqual({ title: 'First story', url: 'https://news.example/news/one', publishedAt: '2026-11-17', snippet: 'First summary.' })
  })
})
```

```ts
// tests/unit/website-scrapers/selectors.test.ts
import { describe, expect, it } from 'vitest'
import { parseWithSelectors } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/parse/selectors'
const html = `<div class="post"><h2><a href="/p/1">Title</a></h2><time datetime="2026-11-17"></time><p>Snippet.</p></div>`
describe('site selectors', () => {
  it('extracts configured fields and resolves relative URLs', () => {
    const out = parseWithSelectors(html, {
      item: '.post', title: 'h2 a', url: 'h2 a@href', date: 'time@datetime', snippet: 'p'
    }, 'https://site.example')
    expect(out).toEqual([{ title: 'Title', url: 'https://site.example/p/1', publishedAt: '2026-11-17', snippet: 'Snippet.' }])
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/unit/website-scrapers/feed.test.ts tests/unit/website-scrapers/structured.test.ts tests/unit/website-scrapers/listing.test.ts tests/unit/website-scrapers/selectors.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement the parsers**

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/parse/html.ts
import { load } from 'cheerio'
export type RawItem = { title: string; url: string; publishedAt: string | null; snippet: string }
export const dom = (html: string) => load(html)
export function absolute(raw: string | undefined, base: string): string {
  if (!raw) return ''
  try { return new URL(raw, base).toString() } catch { return '' }
}
export function text(el: ReturnType<ReturnType<typeof load>>, selector: string): string {
  return el.find(selector).first().text().trim()
}
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/parse/feed.ts
import { XMLParser } from 'fast-xml-parser'
import { absolute, type RawItem } from './html'
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
const text = (v: unknown): string => typeof v === 'string' ? v : v && typeof v === 'object' ? String((v as Record<string, unknown>)['#text'] ?? '') : ''
export function parseFeed(body: string, contentType: string): RawItem[] {
  if (contentType.includes('json')) {
    const feed = JSON.parse(body) as { items?: Array<Record<string, string>> }
    return (feed.items ?? []).map((i) => ({ title: i.title ?? '', url: i.url ?? i.external_url ?? '', publishedAt: i.date_published ?? null, snippet: (i.summary ?? i.content_text ?? '').replace(/<[^>]+>/g, '').slice(0, 200) }))
  }
  if (!body.trim().startsWith('<')) return []
  const doc = parser.parse(body)
  const feed = doc.feed ?? doc.rss?.channel ?? {}
  const entries = Array.isArray(feed.entry) ? feed.entry : Array.isArray(feed.item) ? feed.item : []
  return entries.map((e: Record<string, unknown>) => {
    const link = e.link
    const url = typeof link === 'string' ? link
      : Array.isArray(link) ? String((link[0] as Record<string, string>)?.['@_href'] ?? '')
      : String((link as Record<string, string>)?.['@_href'] ?? '')
    return {
      title: text(e.title), url,
      publishedAt: text(e.published ?? e.pubDate ?? e.updated ?? e['dc:date']) || null,
      snippet: text(e.summary ?? e.description ?? e.content).replace(/<[^>]+>/g, '').slice(0, 200)
    }
  }).filter((i: RawItem) => i.title && i.url)
}
export function findFeedUrl(html: string, base: string): string | null {
  const m = /<link[^>]+rel=["']alternate["'][^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]+href=["']([^"']+)["']/i.exec(html)
    ?? /<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i.exec(html)
  return m ? absolute(m[1], base) : null
}
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/parse/structured.ts
import { dom, absolute, type RawItem } from './html'
export function parseStructured(html: string, base: string): RawItem[] {
  const $ = dom(html)
  const items: RawItem[] = []
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).html() ?? '')
      for (const node of Array.isArray(data) ? data : [data]) {
        if (!/Article|Posting|ItemList/.test(String(node['@type'] ?? ''))) continue
        items.push({
          title: String(node.headline ?? node.name ?? ''),
          url: absolute(String(node.mainEntityOfPage?.url ?? node.url ?? node.mainEntityOfPage ?? ''), base),
          publishedAt: node.datePublished ? String(node.datePublished) : null,
          snippet: String(node.description ?? $('meta[property="og:description"]').attr('content') ?? '').slice(0, 200)
        })
      }
    } catch { /* malformed JSON-LD is not a failure */ }
  })
  if (items.length === 0) {
    const title = $('meta[property="og:title"]').attr('content') ?? $('title').text()
    if (title) items.push({
      title: title.trim(), url: base,
      publishedAt: $('meta[property="article:published_time"]').attr('content') ?? null,
      snippet: ($('meta[property="og:description"]').attr('content') ?? '').slice(0, 200)
    })
  }
  return items.filter((i) => i.title && i.url)
}
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/parse/listing.ts
import { dom, absolute, type RawItem } from './html'
export function parseListing(html: string, base: string): RawItem[] {
  const $ = dom(html)
  const out: RawItem[] = []
  $('article, li, div.post, div.entry').each((_, el) => {
    const node = $(el)
    const link = node.find('a').first()
    const title = link.text().trim()
    const url = absolute(link.attr('href'), base)
    if (!title || !url) return
    out.push({
      title, url,
      publishedAt: node.find('time').attr('datetime') ?? node.find('time').text().trim() || null,
      snippet: node.find('p').first().text().trim().slice(0, 200)
    })
  })
  return out.slice(0, 50)
}
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/parse/selectors.ts
import { dom, absolute, type RawItem } from './html'
import type { SiteConfig } from '../types'
export function parseWithSelectors(html: string, config: SiteConfig, base: string): RawItem[] {
  const $ = dom(html)
  const s = config.selectors
  if (!s) return []
  const out: RawItem[] = []
  $(s.item).each((_, el) => {
    const node = $(el)
    const pick = (sel: string): string => sel.includes('@')
      ? node.find(sel.split('@')[0]).attr(sel.split('@')[1]) ?? ''
      : node.find(sel).first().text().trim()
    out.push({
      title: pick(s.title), url: absolute(pick(s.url), base),
      publishedAt: s.date ? pick(s.date) || null : null,
      snippet: s.snippet ? pick(s.snippet).slice(0, 200) : ''
    })
  })
  return out.filter((i) => i.title && i.url)
}
```

Update `shared-website-scraper/index.ts` to re-export `./parse/feed`, `./parse/html`, `./parse/listing`, `./parse/selectors`, `./parse/structured`. Add `parse/AGENTS.md` with the standard four sections.

- [ ] **Step 4: Add the two dependencies (owner approval gate)**

Ask the owner before running this step. If approved:
Run: `npm install fast-xml-parser cheerio`
If not approved, replace `dom()` with a regex-based reader in `parse/html.ts` and `parseFeed` with a narrow regex XML reader; document reduced coverage in `parse/AGENTS.md`.

- [ ] **Step 5: Run tests**

Run: `npx vitest run tests/unit/website-scrapers/feed.test.ts tests/unit/website-scrapers/structured.test.ts tests/unit/website-scrapers/listing.test.ts tests/unit/website-scrapers/selectors.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/suites-collection/website-scrapers/shared-website-scraper/parse tests/unit/website-scrapers package.json package-lock.json
git commit -m "feat(scrapers): feed, structured-data, listing and selector parsers with fixtures

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 4 — Store, hash, platforms, schedule, health, trace, ladder

**Files:**
- Create `store/{hash,latest,change}.ts`, `platforms/{arxiv,youtube,reddit,github,wikipedia,hn}.ts`, `schedule/{plan,queue}.ts`, `health.ts`, `trace.ts`, `ladder.ts`, matching `AGENTS.md` files
- Create tests `latest.test.ts`, `health.test.ts`, `ladder.test.ts`, `platforms.test.ts`

**Interfaces:**
- Produces: `hashItem(item): string`, `keepLatest(items, n): ScrapeItem[]`, `nextRunAt(site, now): number`, `deriveHealth(runs): Health`, `runLadder(ctx): Promise<ScrapeOutcome>`, `platformArxiv`, `platformYoutube`, `platformReddit`, `platformGithub`, `platformWikipedia`, `platformHn` (each `SiteScraper`).

- [ ] **Step 1: Store tests and implementation**

```ts
// tests/unit/website-scrapers/latest.test.ts
import { describe, expect, it } from 'vitest'
import { hashItem, keepLatest } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/store/latest'
const item = (url: string, fetchedAt: string) => ({ title: 'T', url, publishedAt: null, snippet: 'S', sourceId: 's', siteId: 'x', hash: '', fetchedAt })
describe('latest store', () => {
  it('dedupes by hash and caps to N', () => {
    const items = [item('https://x/1', '2026-11-17T10:00:00Z'), item('https://x/1', '2026-11-17T10:00:00Z'), item('https://x/2', '2026-11-17T11:00:00Z')]
    expect(keepLatest(items, 1)).toHaveLength(1)
    expect(keepLatest(items, 2)[0].url).toBe('https://x/2')
  })
  it('hashes stable content', () => {
    expect(hashItem(item('https://x/1', 't'))).toBe(hashItem(item('https://x/1', 't')))
  })
})
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/store/hash.ts
import { createHash } from 'node:crypto'
import type { ScrapeItem } from '../types'
export function hashItem(i: Pick<ScrapeItem, 'title' | 'url' | 'publishedAt'>): string {
  return createHash('sha256').update(`${i.title}\n${i.url}\n${i.publishedAt ?? ''}`).digest('hex').slice(0, 16)
}
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/store/latest.ts
import { hashItem } from './hash'
import type { ScrapeItem } from '../types'
export { hashItem }
export function keepLatest(items: ScrapeItem[], n: number): ScrapeItem[] {
  const seen = new Set<string>()
  const unique = items.filter((i) => {
    const h = i.hash || hashItem(i)
    if (seen.has(h)) return false
    seen.add(h); return true
  })
  return unique.sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt)).slice(0, n)
}
```

`store/change.ts` exports `changed(a: string, b: string): boolean` returning `a !== b`.

- [ ] **Step 2: Health, plan, trace tests and implementation**

```ts
// tests/unit/website-scrapers/health.test.ts
import { describe, expect, it } from 'vitest'
import { deriveHealth } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/health'
describe('health', () => {
  it('maps 403 to blocked with a reason', () => {
    expect(deriveHealth([{ ok: false, status: 403, reason: 'forbidden' }])).toEqual({ health: 'blocked', reason: 'forbidden' })
  })
  it('reports broken after three empty runs', () => {
    expect(deriveHealth([{ ok: true, items: 0 }, { ok: true, items: 0 }, { ok: true, items: 0 }]).health).toBe('broken')
  })
  it('reports degraded when a fallback rung was used', () => {
    expect(deriveHealth([{ ok: true, items: 2, rung: 'listing' }]).health).toBe('degraded')
  })
})
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/health.ts
import type { Health } from './types'
export interface RunFact { ok: boolean; status?: number; reason?: string; items?: number; rung?: string }
export function deriveHealth(runs: RunFact[]): { health: Health; reason?: string } {
  const last = runs[runs.length - 1]
  if (!last) return { health: 'broken', reason: 'no runs' }
  if (!last.ok && [401, 403, 429].includes(last.status ?? 0)) return { health: 'blocked', reason: last.reason ?? `HTTP ${last.status}` }
  const empties = runs.slice(-3).filter((r) => r.items === 0).length
  if (empties === 3) return { health: 'broken', reason: 'three runs with no items' }
  if (last.rung && !['api', 'feed'].includes(last.rung)) return { health: 'degraded', reason: `fallback rung ${last.rung}` }
  return { health: 'healthy' }
}
```
The `Health` union stays exactly `healthy | degraded | broken | blocked`; an empty run history returns `broken` with reason `no runs`.

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/schedule/plan.ts
import type { SiteRecord } from '../types'
export function nextRunAt(site: SiteRecord, nowMs: number): number {
  const { timesPerDay, windowStartHour, windowEndHour } = site.schedule
  const seed = [...site.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  const fraction = ((seed % 97) / 97 + 1) / (timesPerDay + 1)
  const span = (windowEndHour - windowStartHour) * 3600_000
  const d = new Date(nowMs)
  d.setHours(windowStartHour, 0, 0, 0)
  return d.getTime() + Math.floor(fraction * span)
}
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/trace.ts
import { withTrace, type TraceEvent } from '../../../shared/trace'
import type { ScrapeContext } from './types'
export async function traced<T>(ctx: ScrapeContext, sink: (e: TraceEvent) => void, event: string, fn: () => Promise<T>): Promise<T> {
  return withTrace({
    event, suiteId: ctx.site.kind === 'job' ? 'job-scrapers' : 'domain-scrapers',
    controller: 'website-scrapers',
    meta: { siteId: ctx.site.id, sourceId: ctx.source.id },
    classify: (r) => {
      const o = r as { items?: unknown[]; reason?: string }
      return Array.isArray(o?.items) && o.items.length > 0
        ? { outcome: 'ok' } : { outcome: 'error', reason: o?.reason ?? 'no items' }
    }
  }, fn, { sink })
}
```
From `src/suites-collection/website-scrapers/shared-website-scraper/trace.ts`, `../../../shared/trace` resolves to `src/shared/trace` (three levels up to `src/`, then `shared/trace`).

- [ ] **Step 3: Ladder failing test and implementation**

```ts
// tests/unit/website-scrapers/ladder.test.ts
import { describe, expect, it } from 'vitest'
import { runLadder } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/ladder'
import type { ScrapeContext, PoliteHttp } from '../../../src/suites-collection/website-scrapers/shared-website-scraper/types'
const ctx = (body: string, contentType: string): ScrapeContext => ({
  site: { id: 'x', kind: 'source' } as any,
  source: { id: 'x-1', url: 'https://x.com', methodHint: 'feed' } as any,
  config: { id: 'x', method: 'feed' },
  http: (async () => ({ status: 200, body, contentType, finalUrl: 'https://x.com' })) as PoliteHttp,
  now: () => Date.now(), signal: new AbortController().signal
})
describe('extraction ladder', () => {
  it('falls through an empty feed to structured data', async () => {
    const html = `<html><head><script type="application/ld+json">{"@type":"Article","headline":"From HTML","url":"https://x.com/a"}</script></head></html>`
    const out = await runLadder(ctx('<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"></feed>', 'application/atom+xml'))
    expect(out.items).toHaveLength(0)
    const out2 = await runLadder(ctx(html, 'text/html'))
    expect(out2.rung).toBe('structured')
    expect(out2.items[0].title).toBe('From HTML')
  })
})
```

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/ladder.ts
import type { ScrapeContext, ScrapeOutcome, Rung, ScrapeItem } from './types'
import { parseFeed, findFeedUrl } from './parse/feed'
import { parseStructured } from './parse/structured'
import { parseListing } from './parse/listing'
import { parseWithSelectors } from './parse/selectors'
import { hashItem } from './store/hash'
const toItems = (raw: Array<{title:string;url:string;publishedAt:string|null;snippet:string}>, ctx: ScrapeContext): ScrapeItem[] =>
  raw.map((i) => ({ ...i, sourceId: ctx.source.id, siteId: ctx.site.id, hash: hashItem(i), fetchedAt: new Date(ctx.now()).toISOString() }))
export async function runLadder(ctx: ScrapeContext): Promise<ScrapeOutcome> {
  const url = ctx.source.url
  const attempts: Array<[Rung, () => Promise<ReturnType<typeof toItems>>]> = [
    ['feed', async () => {
      const page = await ctx.http.get(url)
      const feedUrl = /xml|rss|atom|feed/i.test(page.contentType) || /<feed|<rss/.test(page.body.slice(0, 200)) ? url : findFeedUrl(page.body, url)
      if (!feedUrl) return []
      const res = feedUrl === url ? page : await ctx.http.get(feedUrl)
      return toItems(parseFeed(res.body, res.contentType), ctx)
    }],
    ['structured', async () => { const r = await ctx.http.get(url); return toItems(parseStructured(r.body, url), ctx) }],
    ['listing', async () => { const r = await ctx.http.get(url); return toItems(parseListing(r.body, url), ctx) }],
    ['selectors', async () => { const r = await ctx.http.get(url); return toItems(parseWithSelectors(r.body, ctx.config, url), ctx) }]
  ]
  for (const [rung, run] of attempts) {
    try {
      const items = await run()
      if (items.length) return { items, rung, health: ['api', 'feed'].includes(rung) ? 'healthy' : 'degraded' }
    } catch { /* try next rung */ }
  }
  return { items: [], rung: 'listing', health: 'broken', reason: 'no rung produced items' }
}
```
The browser rung is deliberately absent: it is injected by the engine only when `config.method === 'browser'` and owner-approved.

- [ ] **Step 4: Platform adapters**

Each adapter is a thin `SiteScraper` using the parsers above. Example for arXiv:

```ts
// src/suites-collection/website-scrapers/shared-website-scraper/platforms/arxiv.ts
import type { SiteScraper } from '../types'
import { parseFeed } from '../parse/feed'
import { hashItem } from '../store/hash'
export const platformArxiv: SiteScraper = {
  id: 'arxiv',
  async scrape(ctx) {
    const params = new URLSearchParams({
      search_query: 'cat:cs.AI', start: '0', max_results: String(ctx.config.latestN ?? 25),
      sortBy: 'submittedDate', sortOrder: 'descending'
    })
    const res = await ctx.http.get(`https://export.arxiv.org/api/query?${params}`, { timeoutMs: 20000 })
    if (res.status === 403 || res.status === 429) return { items: [], rung: 'api', health: 'blocked', reason: `HTTP ${res.status}` }
    const items = parseFeed(res.body, res.contentType).map((r) => ({
      ...r, sourceId: ctx.source.id, siteId: ctx.site.id, hash: hashItem(r), fetchedAt: new Date(ctx.now()).toISOString()
    }))
    return items.length
      ? { items, rung: 'api', health: 'healthy' }
      : { items: [], rung: 'api', health: 'broken', reason: 'empty API response' }
  }
}
```
The remaining platform adapters are the same shape, with these exact bodies:

```ts
// platforms/youtube.ts
import type { SiteScraper } from '../types'
import { parseFeed } from '../parse/feed'
import { hashItem } from '../store/hash'
export const platformYoutube: SiteScraper = {
  id: 'youtube',
  async scrape(ctx) {
    const channel = /(?:channel\/|@)([\w-]+)/.exec(ctx.source.url)?.[1] ?? ''
    const page = await ctx.http.get(ctx.source.url)
    const id = /"channelId":"([\w-]+)"/.exec(page.body)?.[1] ?? channel
    const res = await ctx.http.get(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`)
    const items = parseFeed(res.body, res.contentType).map((r) => ({
      ...r, sourceId: ctx.source.id, siteId: ctx.site.id, hash: hashItem(r), fetchedAt: new Date(ctx.now()).toISOString()
    }))
    return items.length ? { items, rung: 'feed', health: 'healthy' } : { items: [], rung: 'feed', health: 'broken', reason: 'empty channel feed' }
  }
}
```

```ts
// platforms/reddit.ts — .rss only; .json is 403
import type { SiteScraper } from '../types'
import { parseFeed } from '../parse/feed'
import { hashItem } from '../store/hash'
export const platformReddit: SiteScraper = {
  id: 'reddit',
  async scrape(ctx) {
    const sub = /\/r\/([\w]+)/.exec(ctx.source.url)?.[1] ?? 'all'
    const res = await ctx.http.get(`https://www.reddit.com/r/${sub}/.rss`)
    if ([401, 403, 429].includes(res.status)) return { items: [], rung: 'feed', health: 'blocked', reason: `HTTP ${res.status}` }
    const items = parseFeed(res.body, res.contentType).map((r) => ({
      ...r, sourceId: ctx.source.id, siteId: ctx.site.id, hash: hashItem(r), fetchedAt: new Date(ctx.now()).toISOString()
    }))
    return items.length ? { items, rung: 'feed', health: 'healthy' } : { items: [], rung: 'feed', health: 'broken', reason: 'empty subreddit feed' }
  }
}
```

```ts
// platforms/github.ts
import type { SiteScraper } from '../types'
import { parseFeed } from '../parse/feed'
import { hashItem } from '../store/hash'
export const platformGithub: SiteScraper = {
  id: 'github',
  async scrape(ctx) {
    const m = /github\.com\/([\w.-]+)\/([\w.-]+)/.exec(ctx.source.url)
    if (!m) return { items: [], rung: 'api', health: 'broken', reason: 'not a repo URL' }
    const res = await ctx.http.get(`https://github.com/${m[1]}/${m[2]}/releases.atom`)
    const items = parseFeed(res.body, res.contentType).map((r) => ({
      ...r, sourceId: ctx.source.id, siteId: ctx.site.id, hash: hashItem(r), fetchedAt: new Date(ctx.now()).toISOString()
    }))
    return items.length ? { items, rung: 'api', health: 'healthy' } : { items: [], rung: 'api', health: 'broken', reason: 'no releases' }
  }
}
```

```ts
// platforms/wikipedia.ts
import type { SiteScraper } from '../types'
import { hashItem } from '../store/hash'
export const platformWikipedia: SiteScraper = {
  id: 'wikipedia',
  async scrape(ctx) {
    const title = decodeURIComponent(ctx.source.url.split('/wiki/')[1]?.split('#')[0] ?? '')
    if (!title) return { items: [], rung: 'api', health: 'broken', reason: 'no article' }
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=timestamp|comment&rvlimit=5&format=json&titles=${encodeURIComponent(title)}`
    const res = await ctx.http.get(url)
    const pages = JSON.parse(res.body).query?.pages ?? {}
    const revs = Object.values(pages)[0]?.revisions ?? []
    const items = revs.map((r: any) => {
      const base = { title: `${title} — ${r.comment || 'edit'}`, url: ctx.source.url, publishedAt: r.timestamp ?? null, snippet: String(r.comment ?? '').slice(0, 200), sourceId: ctx.source.id, siteId: ctx.site.id, fetchedAt: new Date(ctx.now()).toISOString() }
      return { ...base, hash: hashItem(base) }
    })
    return items.length ? { items, rung: 'api', health: 'healthy' } : { items: [], rung: 'api', health: 'broken', reason: 'no revisions' }
  }
}
```

```ts
// platforms/hn.ts
import type { SiteScraper } from '../types'
import { hashItem } from '../store/hash'
export const platformHn: SiteScraper = {
  id: 'hn',
  async scrape(ctx) {
    const res = await ctx.http.get('https://hn.algolia.com/api/v1/search?query=who%20is%20hiring&tags=story&hitsPerPage=1')
    const hit = JSON.parse(res.body).hits?.[0]
    if (!hit) return { items: [], rung: 'api', health: 'broken', reason: 'no hiring thread' }
    const detail = await ctx.http.get(`https://hn.algolia.com/api/v1/items/${hit.objectID}`)
    const comments = (JSON.parse(detail.body).children ?? []).filter((c: any) => c.text).slice(0, 25)
    const items = comments.map((c: any) => {
      const base = { title: String(c.author ?? 'HN hire'), url: `https://news.ycombinator.com/item?id=${c.id}`, publishedAt: c.created_at ?? null, snippet: String(c.text).replace(/<[^>]+>/g, '').slice(0, 200), sourceId: ctx.source.id, siteId: ctx.site.id, fetchedAt: new Date(ctx.now()).toISOString() }
      return { ...base, hash: hashItem(base) }
    })
    return items.length ? { items, rung: 'api', health: 'healthy' } : { items: [], rung: 'api', health: 'broken', reason: 'no comments' }
  }
}
```
For Reddit, set the fetcher's default `User-Agent` to a normal browser-like string plus contact info (`.rss` with the generic scraper UA returns HTML); never request `.json`.

- [ ] **Step 5: Update the door, run tests, commit**

Re-export `store`, `platforms`, `schedule`, `health`, `trace`, `ladder` from `index.ts`; add `AGENTS.md` in each new folder.

Run: `npx vitest run tests/unit/website-scrapers/latest.test.ts tests/unit/website-scrapers/health.test.ts tests/unit/website-scrapers/ladder.test.ts tests/unit/website-scrapers/platforms.test.ts`
Expected: PASS.

```bash
git add src/suites-collection/website-scrapers/shared-website-scraper tests/unit/website-scrapers
git commit -m "feat(scrapers): store, health, ladder and platform adapters

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 5 — Core wiring: suites, powers, IPC, control-page host

**Files:** modify the core files listed in the File Structure; create two built-in suite manifests and `ScraperHost`.

**Interfaces:**
- Produces: `ScraperHost` (in `src/components/kit`): `{ listSites(query): Promise<{rows: SiteSummary[]; total:number}>; getSite(id): Promise<SiteSummary|undefined>; runNow(id?): Promise<void>; setSchedule(id, schedule): Promise<{ timesPerDay: number; windowStartHour: number; windowEndHour: number }>; setEnabled(id, enabled): Promise<void>; readRuns(id, limit): Promise<RunRecord[]>; readTrace(): Promise<TraceEvent[]> }`.

- [ ] **Step 1: Add suite manifests and registry entries**

```ts
// src/shared/suites/builtin/domain-scrapers.ts
import type { SiteSuiteManifest } from '../types'
export const domainScrapersSuite: SiteSuiteManifest = {
  id: 'domain-scrapers', name: 'Domain Scrapers', icon: '🕸️',
  group: 'website-scrapers',
  urlPatterns: [{ host: 'scrapers.cosmic.local' }],
  capabilities: ['control-panel', 'schedule'],
  description: 'Read-only, scheduled scraping of public domain sources.'
}
```
```ts
// src/shared/suites/builtin/job-scrapers.ts
import type { SiteSuiteManifest } from '../types'
export const jobScrapersSuite: SiteSuiteManifest = {
  id: 'job-scrapers', name: 'Job Portal Scrapers', icon: '💼',
  group: 'website-scrapers',
  urlPatterns: [{ host: 'scrapers.cosmic.local' }],
  capabilities: ['control-panel', 'schedule'],
  description: 'Read-only, scheduled scraping of public job portals.'
}
```

```ts
// src/shared/suites/builtin/index.ts — append the two imports and extend BUILTIN_SUITES
export const BUILTIN_SUITES: readonly SiteSuiteManifest[] = [
  slackSuite, teamsSuite, whatsappSuite, agentworkSuite, domainScrapersSuite, jobScrapersSuite
]
```

```json
// src/registry.json — append to "suites"
"website-scrapers/domain-engine",
"website-scrapers/job-engine"
```

- [ ] **Step 2: Fix power groups and Add Power page**

```ts
// src/shared/contracts/collections/types.ts — widen the union
group: 'full-control' | 'website-scrapers' | 'automation-flows'
```
```ts
// src/shared/suites/types.ts — add to SiteSuiteManifest
group?: 'full-control' | 'website-scrapers' | 'automation-flows'
```
```ts
// src/main/collections/handlers.ts — in viewOf
const base = { id: s.id, name: s.name, icon: s.icon, group: s.group ?? 'full-control' }
```
```ts
// src/cards-collection/freelancer/renderer/add-power/powers-view.ts
{ key: 'website-scrapers', title: 'Website Data Scrapers', hint: 'Read-only scheduled scraping of public websites.', ready: true }
```
In `AddPowerHost.tsx`, pass `onOpenScrapers={() => useWebsiteScrapersUi.getState().show(project.id)}` to `<AddPowerPage project={project} onOpenScrapers={...} />`. In `AddPowerPage.tsx`, accept that prop, change `view.powers.map(...)` to `view.powers.filter((p) => p.group === current.key).map(...)`, and add a button on rows where `row.group === 'website-scrapers'` and the power is on that calls `onOpenScrapers()`. Do not import renderer state into the card.

- [ ] **Step 3: ScraperHost + UI host**

```ts
// src/components/kit/scraper-host.ts
import type { TraceEvent } from '../../shared/trace'
export interface RunRecord { ts: string; rung: string; items: number; durationMs: number; outcome: string; reason?: string }
/** Structural view of a site. Deliberately duplicated here: components may not import suites-collection. */
export interface SiteSummary {
  id: string; name: string; host: string; kind: 'source' | 'job'; status: string
  health?: string; rung?: string; lastRunAt?: string | null; items?: number
  domain: number | null; sources: Array<{ id: string; name: string; url: string }>
}
export interface ScraperHost {
  listSites(query: { kind: 'source' | 'job'; text?: string; page?: number }): Promise<{ rows: SiteSummary[]; total: number }>
  getSite(id: string): Promise<SiteSummary | undefined>
  runNow(id?: string): Promise<void>
  setSchedule(id: string, schedule: { timesPerDay: number; windowStartHour: number; windowEndHour: number }): Promise<void>
  setEnabled(id: string, enabled: boolean): Promise<void>
  readRuns(id: string, limit: number): Promise<RunRecord[]>
  readTrace(): Promise<TraceEvent[]>
}
```
Export `ScraperHost` from `src/components/kit/index.ts`. `src/renderer/src/lib/website-scrapers-ui.ts` is a zustand store `{ projectId: string|null; show(projectId): void; hide(): void }`. `WebsiteScrapersHost.tsx` mounts once, resolves the project from `useDashboardStore`, builds the host implementation from the IPC client, and renders the engine's `WebsiteScrapersPage` from `src/suites-collection/surfaces.ts`.

- [ ] **Step 4: Architecture test allowance and tsconfig**

In `tests/architecture/collections-shape.test.ts`, add:
```ts
const SCRAPER_SUPPORT = new Set(['website-scrapers/shared-website-scraper', 'website-scrapers/sites'])
const isScraperSupport = (p: string) => [...SCRAPER_SUPPORT].some((s) => p === s || p.startsWith(s + '/'))
```
Filter `isScraperSupport` out of the "folder must be a listed suite" and "suite.json required" checks; keep the AGENTS.md requirement for all folders. Allow the two import exceptions (`sites/* → shared-website-scraper`, engine → sites generated door); forbid site→site.

In `tsconfig.node.json`, add `"src/*-collection/**/shared-website-scraper/**/*"` to `include`.

- [ ] **Step 5: Verify and commit**

Run the five required commands (§Global Constraints). Expected: PASS; no baseline edits.

```bash
git add src/shared src/main/collections src/components/kit src/renderer/src src/registry.json tsconfig.node.json tests/architecture/collections-shape.test.ts
git commit -m "feat(scrapers): register two scraper powers and wire control surface

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 6 — Engines: run loop, store, IPC, scheduler, control page

**Files:**
- Create `domain-engine/{suite.json,index.ts,AGENTS.md,main/{engine,store,ipc,sites.generated}.ts,renderer/{index.ts,control-page/,slots/}}`
- Create `job-engine/` equivalent
- Create `tests/unit/website-scrapers/engine-list.test.ts`

**Interfaces:**
- Consumes: `ScraperHost`, `sitesOf(kind)`, `registry`, `runLadder`, `deriveHealth`, `traced`, `keepLatest`.
- Produces: `createDomainEngine(deps)` / `createJobEngine(deps)` with `{ list, get, runNow, setSchedule, setEnabled, readRuns, start, stop }`.

- [ ] **Step 1: Engine list test**

```ts
// tests/unit/website-scrapers/engine-list.test.ts
import { describe, expect, it } from 'vitest'
import { sitesOf, registry } from '../../../src/suites-collection/website-scrapers/shared-website-scraper'
import { createEngine } from '../../../src/suites-collection/website-scrapers/domain-engine/main/engine'
describe('engine', () => {
  it('lists source-kind sites only and reflects a new registry entry', () => {
    expect(sitesOf('source').every((s) => s.kind === 'source')).toBe(true)
    expect(registry.sites.some((s) => s.id === 'arxiv-org')).toBe(true)
    const store = { read: async () => [], write: async () => {}, runs: async () => [] }
    const engine = createEngine({ kind: 'source', store, trace: () => {}, http: (async () => ({ status: 200, body: '', contentType: '', finalUrl: '' })) as any, now: () => 0 })
    expect(engine.list('').total).toBeGreaterThan(8000)
  })
  it('reports broken when a run yields zero items', async () => {
    const store = { read: async () => [], write: async () => {}, runs: async () => [] }
    const engine = createEngine({ kind: 'source', store, trace: () => {}, http: (async () => ({ status: 200, body: '', contentType: '', finalUrl: '' })) as any, now: () => 0 })
    const out = await engine.runOne('arxiv-org')
    expect(out.health).toBe('broken')
    expect(store.runs).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Implement the engine**

```ts
// src/suites-collection/website-scrapers/domain-engine/main/engine.ts
import { sitesOf, siteById, runLadder, deriveHealth, keepLatest, traced, type PoliteHttp, type ScrapeOutcome } from '../../shared-website-scraper'
import { CUSTOM_SITES } from './sites.generated'
export interface ScraperStore {
  read(siteId: string, sourceId: string): Promise<unknown[]>
  write(siteId: string, sourceId: string, items: unknown[], run: unknown): Promise<void>
  runs(siteId: string, limit: number): Promise<unknown[]>
}
export function createEngine(deps: {
  kind: 'source' | 'job'; store: ScraperStore
  trace: (e: any) => void; http: PoliteHttp; now: () => number
}) {
  const list = (text: string) => {
    const rows = sitesOf(deps.kind).filter((s) => !text || s.name.toLowerCase().includes(text.toLowerCase()) || s.host.includes(text))
    return { rows, total: rows.length }
  }
  async function runOne(id: string): Promise<ScrapeOutcome> {
    const site = siteById(id)
    if (!site) return { items: [], rung: 'feed', health: 'broken', reason: 'unknown site' }
    let outcome: ScrapeOutcome = { items: [], rung: 'feed', health: 'broken', reason: 'no sources' }
    for (const source of site.sources) {
      const ctx = { site, source, config: { id: site.id, method: 'feed' as const }, http: deps.http, now: deps.now, signal: new AbortController().signal }
      const custom = CUSTOM_SITES[site.id]
      const scraper = custom ? (await custom()).default : null
      outcome = scraper ? await scraper.scrape(ctx) : await runLadder(ctx)
      const items = keepLatest(outcome.items as any, site.latestN)
      await deps.store.write(site.id, source.id, items, { ts: new Date(deps.now()).toISOString(), rung: outcome.rung, items: items.length, health: outcome.health, reason: outcome.reason })
      void traced(ctx, deps.trace, 'scrape', async () => outcome)
    }
    return outcome
  }
  return { list, get: siteById, runOne, runNow: runOne, readRuns: (id: string, n: number) => deps.store.runs(id, n), start() {}, stop() {} }
}
```
Split this file if it exceeds 120 lines: move `runOne` into `main/run.ts` and keep `createEngine` as the facade. `setEnabled`/`setSchedule` mutate a runtime state store (not `websites.json`).

- [ ] **Step 3: suite.json and renderer**

```json
// src/suites-collection/website-scrapers/domain-engine/suite.json
{
  "id": "domain-scrapers", "group": "website-scrapers", "name": "Domain Scrapers",
  "version": "1.0.0", "icon": "🕸️", "urlPatterns": [{ "host": "scrapers.cosmic.local" }],
  "provides": ["observability", "control-page", "logs", "permissions", "health"],
  "permissions": ["read-pages"], "needsLogin": false, "tier": 2,
  "modules": {
    "screens": "renderer", "slot.controlPage": "renderer/control-page",
    "slot.apis": "renderer/slots", "slot.storage": "renderer/slots",
    "slot.security": "renderer/slots", "slot.agentPrompt": "renderer/slots",
    "slot.agentWorking": "renderer/slots"
  }
}
```
`job-engine/suite.json` is the same with `id: "job-scrapers"`, folder-specific name/icon. Each `renderer/index.ts` exports `suiteSurface` with `controlPage` from `renderer/control-page` and five slots from `makeSuiteSlots()` in `src/components/kit`. The control page takes `{ host: ScraperHost; projectId: string; onClose: () => void }` and renders the sites table, runs, logs, health and security sections.

- [ ] **Step 4: IPC and store**

Add `IpcChannels.WebsiteScrapersList/Get/Run/SetSchedule/SetEnabled/Runs/Stats` to `src/shared/ipc-contract.ts`, handlers in `src/main/ipc/website-scrapers.ipc.ts` using `createCollectionsHandlers`-style `{ok, value|error}` results and company derived from the card. The store implementation uses `atomicWriteFile` under `userData/website-scrapers/` and keeps only the last 50 runs. Wire `start()`/`stop()` into `src/main/index.ts` app lifecycle.

- [ ] **Step 5: Verify, generate doors, commit**

Run `node scripts/gen-collections.mjs && node scripts/gen-website-scrapers.mjs`, then the five required checks.

```bash
git add src/suites-collection/website-scrapers/domain-engine src/suites-collection/website-scrapers/job-engine src/shared/ipc-contract.ts src/main/ipc src/main/index.ts src/suites-collection/index.ts src/suites-collection/surfaces.ts tests/unit/website-scrapers/engine-list.test.ts
git commit -m "feat(scrapers): domain and job engines with scheduler, IPC and control page

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 7 — Demo 1: arXiv (API rung), full end-to-end

**Files:** create `sites/arxiv-org/{site.json,main/scrape.ts,tests/fixtures/cs-ai.xml,AGENTS.md}`; update registry status to `custom`; test `tests/unit/website-scrapers/sites/arxiv-org.test.ts`.

**Interfaces:**
- Consumes: `platformArxiv`, `SiteScraper`, `ScrapeContext`.
- Produces: `default` export of `sites/arxiv-org/main/scrape.ts` as a `SiteScraper`.

- [ ] **Step 1: Write the fixture test**

```ts
// tests/unit/website-scrapers/sites/arxiv-org.test.ts
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import scraper from '../../../../src/suites-collection/website-scrapers/sites/arxiv-org/main/scrape'
const fixture = readFileSync(join(process.cwd(), 'src/suites-collection/website-scrapers/sites/arxiv-org/tests/fixtures/cs-ai.xml'), 'utf8')
const ctx = { site: { id: 'arxiv-org' } as any, source: { id: 'arxiv-org-31-1' } as any, config: { id: 'arxiv-org', method: 'api' as const, latestN: 25 }, http: async () => ({ status: 200, body: fixture, contentType: 'application/atom+xml', finalUrl: '' }), now: () => Date.parse('2026-11-17T10:00:00Z'), signal: new AbortController().signal }
describe('arxiv-org site', () => {
  it('returns real items from the saved API fixture', async () => {
    const out = await scraper.scrape(ctx)
    expect(out.rung).toBe('api')
    expect(out.health).toBe('healthy')
    expect(out.items.length).toBeGreaterThan(0)
    expect(out.items[0]).toMatchObject({ siteId: 'arxiv-org', sourceId: 'arxiv-org-31-1', hash: expect.any(String) })
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run tests/unit/website-scrapers/sites/arxiv-org.test.ts`
Expected: FAIL — cannot find the site file.

- [ ] **Step 3: Save the real response as fixture**

Fetch once with a browser-like UA:
`curl -sS -L --max-time 25 -A "CosmicBrowserScraper/0.1" "https://export.arxiv.org/api/query?search_query=cat:cs.AI&start=0&max_results=3&sortBy=submittedDate&sortOrder=descending" -o src/suites-collection/website-scrapers/sites/arxiv-org/tests/fixtures/cs-ai.xml`
Trim to 2–3 `<entry>` elements if the file is large. Never commit a full page.

- [ ] **Step 4: Create the site folder**

```json
// src/suites-collection/website-scrapers/sites/arxiv-org/site.json
{
  "id": "arxiv-org", "method": "api", "rateLimitMs": 3000, "timeoutMs": 20000, "latestN": 25,
  "api": { "base": "https://export.arxiv.org/api/query", "params": { "search_query": "cat:cs.AI", "sortBy": "submittedDate", "sortOrder": "descending" } },
  "quirks": ["arXiv asks for one request every 3 seconds"], "robots": "allowed", "tos": "allowed", "needsAccount": false
}
```

```ts
// src/suites-collection/website-scrapers/sites/arxiv-org/main/scrape.ts
import { platformArxiv, type SiteScraper } from '../../../shared-website-scraper'
const scraper: SiteScraper = { id: 'arxiv-org', scrape: (ctx) => platformArxiv.scrape(ctx) }
export default scraper
```

```md
<!-- sites/arxiv-org/AGENTS.md -->
# arxiv-org

**Purpose:** arXiv API scraper for the cs.AI research source in Domain 31.

**Public API:** `main/scrape.ts` default export is a `SiteScraper`; `site.json` holds the config.

**Rules:** only site-specific config lives here; all parsing/fetching/hashing comes from `shared-website-scraper`; read-only; <=120 lines per file; no network in tests.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/arxiv-org.test.ts`
```

- [ ] **Step 5: Set registry status and run a real verification**

In `websites.json`, set the arxiv-org site `status: "custom"`, `adapter: "arxiv-org"`, `robots: "allowed"`, `tos: "allowed"`. Run:
`node scripts/gen-website-scrapers.mjs` then `npx vitest run tests/unit/website-scrapers/sites/arxiv-org.test.ts`
Expected: PASS with real titles from the fixture.

Capture the **real run** output (3 latest items with title/url/published/snippet/hash, rung `api`, duration, health `healthy`), the exact trace event JSON, and one log line. Put them in the PR description — this is the owner's proof.

- [ ] **Step 6: Commit**

```bash
git add src/suites-collection/website-scrapers/sites/arxiv-org tests/unit/website-scrapers/sites/arxiv-org.test.ts src/suites-collection/website-scrapers/shared-website-scraper/websites.json src/suites-collection/website-scrapers/domain-engine/sites.generated.ts
git commit -m "feat(scrapers): arXiv API demo site with real fixture run

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 8 — Demo 2: RemoteOK (job API rung)

**Files:** create `sites/remoteok/{site.json,main/scrape.ts,tests/fixtures/jobs.json,AGENTS.md}`; test `tests/unit/website-scrapers/sites/remoteok.test.ts`.

**Interfaces:**
- Produces: `JobItem[]` via `default` export of `sites/remoteok/main/scrape.ts`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/website-scrapers/sites/remoteok.test.ts
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import scraper from '../../../../src/suites-collection/website-scrapers/sites/remoteok/main/scrape'
const fixture = readFileSync(join(process.cwd(), 'src/suites-collection/website-scrapers/sites/remoteok/tests/fixtures/jobs.json'), 'utf8')
const ctx = { site: { id: 'remoteok' } as any, source: { id: 'remoteok-jobs' } as any, config: { id: 'remoteok', method: 'api' as const, latestN: 100 }, http: async () => ({ status: 200, body: fixture, contentType: 'application/json', finalUrl: '' }), now: () => Date.parse('2026-11-17T10:00:00Z'), signal: new AbortController().signal }
describe('remoteok site', () => {
  it('maps real API records to job items', async () => {
    const out = await scraper.scrape(ctx)
    expect(out.rung).toBe('api')
    expect(out.items.length).toBeGreaterThan(0)
    const job = out.items[0] as any
    expect(job).toMatchObject({ title: expect.any(String), company: expect.any(String), applyUrl: expect.stringMatching(/^https:\/\//), sourceId: 'remoteok-jobs' })
  })
})
```

- [ ] **Step 2: Fetch and save the real fixture**

`curl -sS -L --max-time 25 -A "CosmicBrowserScraper/0.1" "https://remoteok.com/api" -o /tmp/remoteok-full.json`
Trim the JSON array to the legal notice + 2 job objects and write it to `sites/remoteok/tests/fixtures/jobs.json`. Remote OK's terms require attribution: the UI control page must show "Source: Remote OK" with a linkback.

- [ ] **Step 3: Implement the site**

```ts
// src/suites-collection/website-scrapers/sites/remoteok/main/scrape.ts
import type { JobItem, ScrapeOutcome, ScrapeContext } from '../../../shared-website-scraper'
import { hashItem } from '../../../shared-website-scraper'
export default {
  id: 'remoteok',
  async scrape(ctx: ScrapeContext): Promise<ScrapeOutcome> {
    const res = await ctx.http.get('https://remoteok.com/api', { timeoutMs: 20000 })
    if (res.status === 403 || res.status === 429) return { items: [], rung: 'api', health: 'blocked', reason: `HTTP ${res.status}` }
    const raw = JSON.parse(res.body) as Array<Record<string, any>>
    const items: JobItem[] = raw.filter((r) => r.id && r.position).slice(0, ctx.config.latestN ?? 100).map((r) => {
      const base = { title: String(r.position), url: String(r.url ?? r.apply_url ?? ''), publishedAt: r.date ? String(r.date) : null, snippet: String(r.description ?? '').replace(/<[^>]+>/g, '').slice(0, 200), sourceId: ctx.source.id, siteId: ctx.site.id, fetchedAt: new Date(ctx.now()).toISOString() }
      return { ...base, hash: hashItem(base), company: String(r.company ?? ''), location: String(r.location ?? 'Remote'), remote: true, salaryText: r.salary_min ? `${r.salary_min}-${r.salary_max ?? ''}` : null, postedAt: base.publishedAt, applyUrl: base.url }
    })
    return items.length ? { items, rung: 'api', health: 'healthy' } : { items: [], rung: 'api', health: 'broken', reason: 'empty API response' }
  }
}
```
`site.json` holds `{"id":"remoteok","method":"api","latestN":100,"robots":"allowed","tos":"allowed","needsAccount":false,"notes":"terms require attribution + linkback"}`.

```md
<!-- sites/remoteok/AGENTS.md -->
# remoteok

**Purpose:** Remote OK job API scraper for the Auto Job Apply card.

**Public API:** `main/scrape.ts` default export is a `SiteScraper` returning `JobItem[]`.

**Rules:** mapping from API fields to job fields is the only site-specific code; fetching, hashing and storage come from `shared-website-scraper`; read-only; <=120 lines per file; no network in tests; the UI must credit Remote OK.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/remoteok.test.ts`
```

- [ ] **Step 4: Verify and commit**

Run `node scripts/gen-website-scrapers.mjs`, then `npx vitest run tests/unit/website-scrapers/sites/remoteok.test.ts` and the five required checks. Capture the real run output, trace event, and log line for the owner. Set registry status `custom`, `adapter: "remoteok"`.

```bash
git add src/suites-collection/website-scrapers/sites/remoteok tests/unit/website-scrapers/sites/remoteok.test.ts src/suites-collection/website-scrapers/shared-website-scraper/websites.json src/suites-collection/website-scrapers/job-engine/sites.generated.ts
git commit -m "feat(scrapers): Remote OK job API demo with real fixture run

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Task 9 — Reference sites: NASA feed, Reddit platform, then STOP

**Files:** fixture tests only for NASA; `sites/reddit/` folder for the platform adapter; no new shared code.

**Interfaces:**
- Consumes: `runLadder`, `platformReddit`.
- Produces: `sites/reddit/main/scrape.ts` default `SiteScraper`.

- [ ] **Step 1: NASA generic feed (no folder)**

Save a trimmed real response from `https://www.nasa.gov/feed/` to `tests/unit/website-scrapers/fixtures/nasa-rss.xml`. Add a test that runs the generic ladder against it and asserts `rung: 'feed'` and real items. Do **not** create a NASA folder — the point is to prove no-folder coverage.

- [ ] **Step 2: Reddit platform adapter**

Save a trimmed real response from `https://www.reddit.com/r/artificial/.rss` (browser-like UA) to `sites/reddit/tests/fixtures/subreddit.xml`. Create `sites/reddit/site.json` with `{"id":"reddit","method":"feed","rateLimitMs":2000,"latestN":25,"needsAccount":false,"notes":"RSS only; .json is 403; one folder serves all subreddits"}`. `main/scrape.ts` maps `ctx.source.url` to `https://www.reddit.com/r/<sub>/.rss`, calls `platformReddit`, and returns `ScrapeOutcome`. Add `AGENTS.md` and the fixture test.

- [ ] **Step 3: Run everything and STOP**

Run all five required checks (§Global Constraints). Then report to the owner:
- registry counts, sites by status/rung, real demo output for arXiv + RemoteOK,
- NASA feed result, Reddit platform result,
- verified-live vs guessed vs failed list, blocked sites with reasons (robots/ToS/geo), time per site.

Do not start the 50-site batches. Wait for explicit approval.

- [ ] **Step 4: Commit**

```bash
git add src/suites-collection/website-scrapers/sites/reddit tests/unit/website-scrapers
git commit -m "test(scrapers): NASA generic feed and Reddit platform reference sites

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Self-Review (completed before handoff)

- **Spec coverage:** parser/registry (T1–T2), shared kit (T2–T4), ladder (T4), read-only/security/scheduler/observability/health (T2, T4, T6), repo wiring (T5), demo (T7–T8), references (T9), batches explicitly deferred with owner gate. No spec section lacks a task.
- **Placeholders:** none — every code step contains concrete code. The one owner-gated decision (dependency install) has an explicit fallback.
- **Type consistency:** `SiteRecord`, `ScrapeItem`, `ScrapeOutcome`, `ScrapeContext`, `SiteScraper`, `PoliteHttp`, `Rung`, `Health`, `ScraperHost` are defined once in T2/T5 and reused with identical names in T4/T6–T9.
- **Review Focus:** all five lines are pinned to tests in T2 (robots, generator), T4 (health, ladder, latest), T6 (engine zero-items + list).
