# Cosmic Browser — Website Scrapers: implementation prompt / spec

> Give this entire file to the implementing agent. It is the design contract for a new, read-only,
> scheduled website-scraping subsystem. It is deliberately complete: the agent should not need to
> ask where things go. Work in **plan mode** first — read, post a written plan, wait for approval,
> then implement in the order given. Do not run `eslint` or `node init`. Run the app only with
> `npm run dev -- --noSandbox`.

---

## 0. Mission and non-negotiables

Build scrapers for **two kinds of website**, one shared pattern:

1. **Domain sources** — the 15,252 rows in `/home/creator/Desktop/Orbit-Dashboards/Domain_Sources_v2`.
   They feed the **Domain Scraper** card.
2. **Job portals** — curated list in §9. They feed the **Auto Job Apply** card.

The system must:

- have **one single JSON registry**; adding one entry makes a website appear in the app, and
  nothing else is edited by hand;
- give **every website that needs its own logic a dedicated folder** with its own scraper, while
  **everything shared lives once** in `shared-website-scraper/` and is reused through one `index.ts`
  door — never copied into a site folder;
- learn from the **Slack full-control suite** (`src/All-Scrapping/suites-collection/full-control/slack/`): direct
  endpoint/API first, then structured data, then DOM/selectors, hidden browser only as a last
  resort. Unlike Slack, scrapers are **read-only**, run **2–5 times per day**, and have **no send
  path**;
- give each site end-to-end **control, observability, security and health**, but lightweight:
  manifest, scrape, store, health, logs, schedule;
- capture **very small data**: metadata and 1–2 line snippets only, latest N items per site, never
  full pages;
- report **honestly**: verified live vs guessed vs failed. A broken site must be shown as broken.
  Never mark a site `done` without a real successful run saved as a fixture.

---

## 1. Verified facts — read, then re-verify before coding

### 1.1 The source data (already parsed and counted this session)

- Folder: `/home/creator/Desktop/Orbit-Dashboards/Domain_Sources_v2`
- 101 numbered domain files (`000_Domain_0_Trending.md` … `100_*.md`) plus `00_INDEX.md`,
  `ALL_DOMAINS_COMBINED_v2.md`, `AUTOMATIONS.md` (468 ideas on one collector engine — skim only).
- **15,252 source rows → 13,017 unique URLs → 8,369 unique hosts.**
- Sections (9 standard): `🏛️ Official bodies and primary sources`, `📰 News and magazines`,
  `📬 Newsletters and podcasts`, `🔬 Research, journals and papers`, `🧰 Data, databases and tools`,
  `✍️ Create an account and take part`, `🎓 Learn — courses and guides`, `💬 Communities and forums`,
  `▶️ YouTube and video`. There is also an `Automations for this domain` section (ignore it in the
  parser; it is prose, not a table).
- Table shapes: `| # | Source | Link | Use it for |` and Domain 0's
  `| # | Source | Link | Type | What you get |` (5 columns, `Type` is an emoji + word such as
  `🤖 AI`, `💹 Markets`, `🇮🇳 India`).
- `🇮🇳` prefix marks Indian sources (1.3k `.in` hosts). Some Indian government sites are unreachable
  from outside India — keep them, record the geo failure, do not retry forever.
- Top hosts: `youtube.com` 1198 rows, `reddit.com` 966, `coursera.org` 118, `nptel.ac.in` 64,
  `sciencedirect.com` 63, `nature.com` 57, `kaggle.com` 56, `github.com` 47, `arxiv.org` 32.
  6,335 hosts have 1 source; 1,863 have 2–5; 151 have 6–20; 20 have >20.
  → YouTube and Reddit must be **two parameterized platform adapters**, not thousands of folders.

### 1.2 Live verification already done (2026-11-17)

| Endpoint | Result |
|---|---|
| `https://export.arxiv.org/api/query?...` | 200 `application/atom+xml` |
| `https://www.nasa.gov/feed/` | 200 `application/rss+xml` |
| `https://openai.com/news/rss.xml` | 200 `text/xml` |
| `https://www.youtube.com/feeds/videos.xml?channel_id=<id>` | 200 XML |
| `https://www.reddit.com/r/artificial/.rss` | 200 (browser UA); **`.json` is 403** |
| `https://hn.algolia.com/api/v1/search?...` | 200 JSON |
| `https://remoteok.com/api` | 200 JSON; robots `Allow: /`, `search=yes, ai-train=no, use=reference`; terms require attribution/linkback |
| `https://jobicy.com/api/v2/remote-jobs?count=1` | 200 JSON; robots allows API path |
| `https://weworkremotely.com/categories/remote-programming-jobs.rss` | 200 RSS; robots allows `/` except account/admin |
| `https://arbeitnow.com/api/job-board-api` | 200 JSON; robots allows |
| `https://himalayas.app/jobs/rss` | 200 RSS; robots.txt itself is 403 → ToS review |
| `https://remotive.com/api/remote-jobs` | 200 JSON **but robots `Disallow: /api/*` → blocked** |
| `https://home.cern/feed/` | 404 (do not use), `https://www.esa.int/Newsroom` 404 |
| `https://www.isro.gov.in/` | 200 static HTML, article links like `Press.html`, `PSLV_Update.html`; no robots.txt (404) → ToS review |

**Verified means the endpoint responded. Item extraction is not yet verified. The agent must do a
real run and save the fixture.** Re-verify a candidate with one polite request before coding it.

---

## 2. Folder architecture (the scale decision — read carefully)

**Do not create 8,369 suites.** A suite per site would mean 8,369 `suite.json` files, 8,369 rows in
Add Power, a giant generated index, and a broken UI. The repo already anticipates a
`website-scrapers` group in `src/shared/collections/types.ts` and in
`src/cards-collection/freelancer/renderer/add-power/powers-view.ts` (currently `ready: false`).
The unit test `tests/unit/collections/collections.test.ts:30` requires a scraper suite to have an
address, so the two engine suites use the non-routable sentinel host `scrapers.cosmic.local`.

```
src/All-Scrapping/tester-website-scrapers/
├── AGENTS.md                         # group rules (already exists)
├── domain-engine/                    # REAL SUITE 1 — power "domain-scrapers"
│   ├── suite.json                    # id "domain-scrapers", group "website-scrapers", sentinel host
│   ├── index.ts                      # main door (required by gen-collections)
│   ├── AGENTS.md
│   ├── main/                         # registry loader, scheduler, engine, store adapter, IPC
│   ├── renderer/                     # control page + slots, renderer/index.ts door
│   └── sites.generated.ts            # GENERATED: only source-kind custom adapters
├── job-engine/                       # REAL SUITE 2 — power "job-scrapers"
│   ├── suite.json, index.ts, AGENTS.md, main/, renderer/
│   └── sites.generated.ts            # GENERATED: only job-kind custom adapters
├── shared-website-scraper/           # THE shared kit — one index.ts door, used by both engines
│   ├── index.ts, AGENTS.md, websites.json, types.ts, registry.ts, http/, parse/,
│   ├── platforms/, store/, schedule/, health.ts, trace.ts, ladder.ts
├── sites/                            # one folder PER CUSTOM WEBSITE, created one at a time
│   ├── arxiv-org/
│   │   ├── site.json                 # method, endpoints, selectors, schedule, quirks, robots/ToS
│   │   ├── main/scrape.ts            # <=120 lines: ONLY what differs for this site
│   │   ├── renderer/control-page/    # optional, featured sites only
│   │   ├── tests/fixtures/           # real saved response, trimmed
│   │   └── AGENTS.md                 # Purpose, Rules, Test
│   └── remoteok/  ...
└── websites.json?  -> NO. The single registry is shared-website-scraper/websites.json.
```

- A site with **no folder** is scraped by the generic ladder (§5) — that is how 8,000+ long-tail
  hosts are covered without folders.
- `status: pending` → generic ladder, no folder. `custom` → folder required. `done` → verified by a
  real run (may be generic). `blocked` → no folder, `statusReason` explains robots/ToS/geo/auth.
- Remove the empty `src/All-Scrapping/suites-collection/platform-scrapper/` folder (it has no `AGENTS.md` and
  fails `collections-shape`); job portals are `kind: "job"` entries in the same registry/group.

### Why two suites, not one
Auto Job Apply must be able to enable only job scraping; Domain Scraper must enable only domain
scraping. Both are ordinary suite powers in the already-existing `website-scrapers` group, so
`card.json` `powers: ["website-scrapers/*"]` keeps working unchanged.

---

## 3. The single JSON registry

Path: `src/All-Scrapping/tester-website-scrapers/shared-website-scraper/websites.json`.
The parser writes it; the owner edits it; the generator validates it. Shape:

```jsonc
{
  "version": 1,
  "generatedFrom": "Domain_Sources_v2",
  "generatedAt": "2026-11-17T00:00:00.000Z",
  "stats": { "domainFiles": 101, "sourceRows": 15252, "uniqueUrls": 13017, "hosts": 8369 },
  "sites": [
    {
      "id": "arxiv-org",
      "name": "arXiv",
      "host": "arxiv.org",
      "url": "https://arxiv.org",
      "kind": "source",                       // "source" | "job"
      "domain": 31,                           // 0-100, or null for job portals
      "domainName": "Artificial intelligence",
      "country": "global",                    // "global" | "IN"
      "status": "pending",                    // pending | custom | done | blocked
      "statusReason": null,
      "health": "unknown",                    // computed at runtime, stored separately
      "adapter": null,                        // folder id under sites/, null = generic ladder
      "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 },
      "latestN": 50,
      "killSwitch": false,
      "robots": "unknown",                    // allowed | disallowed | unknown
      "tos": "unknown",                       // allowed | unknown | prohibited
      "notes": "",
      "sources": [
        {
          "id": "arxiv-org-31-1",
          "name": "arXiv – cs.AI recent",
          "url": "https://arxiv.org/list/cs.AI/recent",
          "use": "Newest AI research papers",
          "section": "🔬 Research, journals and papers",
          "sectionKind": "research",
          "sourceType": null,                 // Domain 0 "Type" column, else null
          "india": false,
          "methodHint": "api",                // api | feed | structured | listing | selectors | browser | blocked
          "rung": null,
          "lastRunAt": null,
          "error": null
        }
      ]
    }
  ]
}
```

Rules:

- `id` = slug of normalized host (`arxiv.org` → `arxiv-org`); strip `www.`, lower-case, replace
  non-alphanumerics with `-`, add a short hash on collision. `host` keeps subdomains
  (`en.wikipedia.org` ≠ `wikipedia.org`).
- Dedupe **by host** for site entries (8,369). Keep all 15,252 source rows nested under their host;
  report 13,017 unique URLs separately. If the same URL appears in two domains, keep both rows with
  their own `domain`/`section` and mark the second `duplicateOfUrl` (cheap to add later; do not
  delete data).
- `kind` guess from section: Official→`official`, News→`news`, Newsletters→`newsletter`,
  Research→`research`, Data/tools→`tool`, Create an account→`account`, Learn→`learn`,
  Communities→`community`, YouTube→`video`, Domain 0 Type→`trend`/mapped type.
- Strip `🇮🇳` from `name`, set `india: true` and site `country: "IN"`.
- Accept `http://` and `https://`; normalize to https when the fetcher can verify it; never silently
  drop a URL. Validate with `new URL()` and fail the parser with a plain-language message.
- `websites.json` is source-controlled. **Runtime state does not write to it.** Runtime
  `lastRunAt`/health/rung live in `userData/website-scrapers/state.json` (or the card store) and the
  UI merges the two. The agent may update `status` only after a real verified run, then commit.

---

## 4. Parser, generator, tests (build in this order)

1. `scripts/import-domain-sources.mjs` — pure Node, no network. Exports `parseDomainFile(text)`,
   `mergeSources(parsed)`, `buildRegistry(parsed, jobPortals)` so tests can import them. Reads the
   101 files + `00_INDEX.md` for domain names. Deterministic output (sort sites by id, sources by
   file/line). `--check` re-parses and compares; `--merge` preserves manual edits (status, schedule,
   notes, killSwitch, robots, tos) keyed by site/source id.
2. `scripts/gen-website-scrapers.mjs` — validates the registry (unique ids/hosts, valid statuses,
   valid URLs, `custom` ⇒ folder exists with `site.json` + `main/scrape.ts` + `AGENTS.md`), writes
   `domain-engine/sites.generated.ts` and `job-engine/sites.generated.ts` containing only custom
   adapters of that kind. `--check` fails if stale. Never generates 8,369 files.
3. `package.json`: add `gen:website-scrapers`, `verify:website-scrapers`, `import:domain-sources`;
   make `verify:collections` run both generators' `--check`.
4. Tests (all under `tests/`, no live network):
   - `tests/unit/website-scrapers/parser.test.ts` — fixture with 2 tiny markdown files, both table
     shapes, India flag, dedupe; asserts exact parsed rows.
   - `tests/unit/website-scrapers/registry.test.ts` — asserts 15,252 / 13,017 / 8,369 / 101 and
     schema invariants against the committed JSON.
   - `tests/unit/website-scrapers/generator.test.ts` — stale output is detected; custom site without
     folder is rejected.
   - Fixtures live with the site (`sites/<id>/tests/fixtures/`); the actual `.test.ts` lives in
     `tests/unit/website-scrapers/sites/<id>.test.ts` because `vitest.config.ts` only includes
     `tests/**` and `tests/unit` is type-checked by the NODE tsconfig (never import renderer code
     there).

---

## 5. Shared kit — file list and extraction ladder

`shared-website-scraper/` (each file ≤120 lines, one job, `AGENTS.md` in every folder, import only
the door `index.ts` from outside):

```
index.ts              one public door
types.ts              SiteRecord, SourceRecord, SiteConfig, ScrapeItem, ScrapeOutcome, SiteScraper
registry.ts           load/validate websites.json, filter by kind, lookup by id/host/url
http/fetcher.ts       GET/HEAD only, UA + contact, timeout 15s, max 2MB, retry 2x backoff, Retry-After
http/rate-limit.ts    1 request / 2s per host, global concurrency cap ~4, jitter, abort support
http/robots.ts        fetch + cache 24h, plain-language allow/deny with the matched rule
parse/html.ts         thin wrapper over the HTML parser (dependency-injected)
parse/feed.ts         RSS 2 / Atom / JSON Feed + autodiscovery: <link rel=alternate>, /feed, /rss, etc.
parse/structured.ts   JSON-LD (Article, NewsArticle, BlogPosting, ItemList, JobPosting), OG, microdata
parse/listing.ts      repeated article-link blocks, date/title scoring, top N
parse/selectors.ts    site.json CSS selectors, support `@href`, `@datetime`
platforms/youtube.ts  channel feed by channel_id; resolve @handle -> id via one page fetch, cache it
platforms/reddit.ts   /r/<sub>/.rss (NOT .json — 403); one folder serves all 966 subreddits
platforms/arxiv.ts    export.arxiv.org API; one request per 3s
platforms/github.ts   releases.atom / commits.atom; unauthenticated REST 60 req/h max
platforms/wikipedia.ts MediaWiki/REST API
platforms/hn.ts       Algolia search for "Who is hiring" story + comments
store/latest.ts       latest N per source; atomic write via injected store; prune on write
store/hash.ts         sha256 of canonical title+url+date
store/change.ts       content-hash comparison for pages with no feed
schedule/plan.ts      2-5 runs/day, deterministic jitter per site id, within the window
schedule/queue.ts     per-host last-fetch, global cap, manual-run priority, stop on app quit
health.ts             derive healthy/degraded/broken/blocked from last N runs
trace.ts              withTrace wrapper; exactly one terminal event; meta {siteId,sourceId,rung,items}
ladder.ts             try rungs in order, record the first that yields >=1 item
```

Adapter contract (put in `types.ts`):

```ts
type Rung = 'api' | 'feed' | 'structured' | 'listing' | 'selectors' | 'browser'
type Health = 'healthy' | 'degraded' | 'broken' | 'blocked'
interface ScrapeItem {
  title: string; url: string; publishedAt: string | null; snippet: string
  sourceId: string; siteId: string; hash: string; fetchedAt: string
}
interface ScrapeContext {
  site: SiteRecord; source: SourceRecord; config: SiteConfig
  http: PoliteHttp; now: () => number; signal: AbortSignal
}
interface ScrapeOutcome { items: ScrapeItem[]; rung: Rung; health: Health; reason?: string }
interface SiteScraper { id: string; scrape(ctx: ScrapeContext): Promise<ScrapeOutcome> }
```

Ladder order (§0): **feed → known API → structured → listing heuristics → per-site selectors →
headless browser**. Record which rung worked per run. A run that yields 0 items is `broken` (or
`degraded` if a fallback rung produced partial data), never `ok`. Headless is off by default,
only for public pages with no challenge; Cloudflare/Turnstile/login wall ⇒ `blocked`, no bypass.

Dependencies: prefer adding **`fast-xml-parser`** (feeds) and **`cheerio`** (HTML) as runtime deps;
no native modules. If the owner rejects new deps, implement a narrow XML/HTML reader in
`parse/html.ts` and document the reduced coverage. Do not use `jsdom` in main (it is dev-only).

Storage: metadata + 1–2 line snippets only. Job item adds `company, location, remote, salaryText,
postedAt, applyUrl`. Dedupe jobs across portals by normalized `company+title+location`; profile
filtering stays in the Auto Job Apply card.

---

## 6. Security, scheduling, observability, health

- **Read-only**: GET/HEAD only. No cookies, no logins, no form posts, no paywall/bot-check bypass,
  no credential in code. If a site needs an account, set `status: blocked`, `statusReason:
  "account required — owner to create"`, and wait for the owner. Public data only.
- **Polite**: real UA identifying Cosmic Browser + contact, 15s timeout, 2MB cap, 2 retries with
  backoff, honour `Retry-After`, 1 req/2s per host, global concurrency 4, 2–5 runs/day spread with
  deterministic jitter, manual run still rate-limited, per-site kill switch. No daemon when the app
  quits; on startup, catch up only sites overdue by more than one interval.
- **Trace**: one terminal `withTrace` event per run (`controller: 'website-scrapers'`,
  `suiteId` = power id, `cardId` from the owning card, `meta: {siteId, sourceId, rung, items,
  durationMs}`). Use `src/shared/trace` only. The last 15 minutes are kept per card and globally.
- **Persistent run log**: last 50 runs per site (ts, rung, items, duration, outcome, reason).
- **Observability UI**: sites table with status/health/rung/last run/items/duration/errors;
  filters by kind, status, domain, country; site detail with sources and latest items; schedule and
  kill switch; logs; security page listing robots/ToS decision per site; storage page with sizes.
- **Health**: `healthy` (feed/API/structured with items), `degraded` (fallback rung or partial),
  `broken` (3 consecutive errors / 0 items), `blocked` (robots/ToS/403/429/geo/auth — with the
  real reason). Never show a success the site did not give.

**Injected dependencies (important for testability and import rules):** the engine takes
`{ store, traceSink, http, render, now }`; `store` performs atomic writes (temp + rename) under
`userData/website-scrapers/`. Suites may import only their own folder, `src/components` (through its
index) and `src/shared` — never `src/main`, never a sibling suite.

---

## 7. Repo wiring changes (small, explicit, test-clean)

| File | Change |
|---|---|
| `src/registry.json` | add `website-scrapers/domain-engine`, `website-scrapers/job-engine` |
| `src/shared/suites/types.ts` | add optional `group?: 'full-control'\|'website-scrapers'\|'automation-flows'` |
| `src/shared/suites/builtin/domain-scrapers.ts`, `job-scrapers.ts` (new) | manifests: id `domain-scrapers`/`job-scrapers`, icon 🕸️/💼, `urlPatterns: [{host:'scrapers.cosmic.local'}]`, `capabilities: ['control-panel','schedule']` |
| `src/shared/suites/builtin/index.ts` | list the two new manifests |
| `src/shared/contracts/collections/types.ts` | widen `PowerRow.group` to the three groups |
| `src/main/collections/handlers.ts` | `viewOf` uses `s.group ?? 'full-control'` instead of a literal |
| `src/cards-collection/freelancer/renderer/add-power/powers-view.ts` | set `website-scrapers.ready = true`; drop stale `domain-scrapers` group |
| `src/cards-collection/freelancer/renderer/add-power/AddPowerPage.tsx` | filter `view.powers` by the active group's key; add an "Open" button that opens the scraper control page when power is on |
| `src/components/kit/` | add `ScraperHost` interface + a small `ScraperHost` implementation prop passed to the engine page; no site names, no core imports from suites |
| `src/renderer/src/layout/WebsiteScrapersHost.tsx`, `src/renderer/src/lib/website-scrapers-ui.ts` | mount once; open the engine page from Add Power (tab-control host cannot be used: it requires a `ProjectSource`) |
| `src/shared/ipc-contract.ts`, `src/main/ipc/*`, `src/preload/index.ts` | channels `website-scrapers:list/get/run/setSchedule/setEnabled/runs/stats`, all `{ok, value\|error}`, company derived from the card, never the caller |
| `tests/architecture/collections-shape.test.ts` | for group `website-scrapers`, only `domain-engine` and `job-engine` are suites; skip `shared-website-scraper/` and `sites/` in registry/suite.json checks; **still require `AGENTS.md` in every folder**; allow imports `sites/* → shared-website-scraper` and `engine → sites` generated door only; forbid site→site |
| `tsconfig.node.json` | add `src/*-collection/**/shared-website-scraper/**/*` (site `main/` files already match `**/main/**/*`) |
| `vitest.config.ts` | no change (tests stay under `tests/`) |

Baselines in `tests/architecture/*.json` may only go down. Never edit them upward.
`gen-collections.mjs` exports doors by the last folder name: `domainEngine`, `jobEngine`.

---

## 8. Demo — build this FIRST, then stop for owner review

### 8.1 Domain-source demo: arXiv (API rung)

Chosen from **Domain 31 (Artificial intelligence) → `🔬 Research, journals and papers` →
`arxiv.org`**. Endpoint verified 200. The folder to create (RemoteOK's job folder follows in §8.2):

`shared-website-scraper/websites.json` entry:

```json
{
  "id": "arxiv-org", "name": "arXiv", "host": "arxiv.org", "url": "https://arxiv.org",
  "kind": "source", "domain": 31, "domainName": "Artificial intelligence",
  "status": "custom", "adapter": "arxiv-org", "robots": "allowed", "tos": "allowed",
  "schedule": { "timesPerDay": 3, "windowStartHour": 6, "windowEndHour": 22 },
  "latestN": 25,
  "sources": [{
    "id": "arxiv-org-31-1", "name": "arXiv – cs.AI recent",
    "url": "https://arxiv.org/list/cs.AI/recent",
    "use": "Newest AI research papers",
    "section": "🔬 Research, journals and papers", "sectionKind": "research",
    "india": false, "methodHint": "api"
  }]
}
```
Folder `sites/arxiv-org/`:

```
site.json         { "id":"arxiv-org", "method":"api", "rateLimitMs":3000, "timeoutMs":20000,
                    "latestN":25, "api":{"base":"https://export.arxiv.org/api/query",
                    "params":{"search_query":"cat:cs.AI","sortBy":"submittedDate",
                    "sortOrder":"descending","max_results":25}},
                    "quirks":["arXiv asks for one request every 3 seconds"],
                    "robots":"allowed", "tos":"allowed", "needsAccount":false }
main/scrape.ts    <=120 lines, only the config + shared adapter call:
                  import { arxiv } from '../../shared-website-scraper'
                  export default arxiv({ categories: ['cs.AI'] })
tests/fixtures/   cs-ai.xml  — real saved API response, trimmed to 2-3 entries
AGENTS.md         Purpose / Public API / Rules / Test
```

Reused shared pieces: `http/fetcher`, `http/rate-limit`, `http/robots`, `platforms/arxiv`,
`store/latest`, `store/hash`, `health`, `trace`, `ladder`. No shared code is copied into the folder.

**Real run to demonstrate** (do not invent values): fetch the API URL above, parse the Atom feed,
and show 3 real latest items `{title, url, publishedAt, snippet, sourceId, siteId, hash,
fetchedAt}`, the rung (`api`), duration, health, and the exact trace event + one log line. Save the
response as the fixture and assert the parsed items in
`tests/unit/website-scrapers/sites/arxiv-org.test.ts`.

### 8.2 Job demo: RemoteOK (job API rung)

Registry entry `kind: "job"`, host `remoteok.com`, `status: custom`, `adapter: "remoteok"`,
`tos: "allowed"` with `notes: "terms require attribution + linkback — UI must credit Remote OK"`.
Folder `sites/remoteok/` with `site.json` pointing at `https://remoteok.com/api`, a tiny
`main/scrape.ts` calling the shared job parser, a trimmed real JSON fixture (2 jobs), and a test.
Record job fields: `title, company, location, remote, salaryText, postedAt, applyUrl, sourceId,
hash, fetchedAt`. Show a real run and the health/log lines.

### 8.3 Two more references (different rungs), then STOP

1. **NASA** `nasa.gov/feed/` — feed rung, generic ladder, **no folder**; save a fixture test under
   `tests/unit/website-scrapers/`.
2. **Reddit** `reddit.com` — platform RSS rung, one folder `sites/reddit/` serving all 966
   subreddits (parameterize by subreddit; never 966 folders). Use a browser-like UA; `.json` is 403.
   Optionally add **ISRO** `https://www.isro.gov.in/` as the custom-selectors reference after a ToS
   check (no robots.txt), with a trimmed HTML fixture.

Stop here. Report what is verified live, what is guessed, what failed. Wait for owner approval
before the bulk batches.

---

## 9. Job portals — verification table and decisions

Curated entries are merged into the same registry as `kind: "job"` by the parser (source file:
`scripts/data/job-portals.json`, committed). Verified this session:

| Portal | Feed/API | robots.txt | ToS / terms | Decision |
|---|---|---|---|---|
| remoteok.com | official `/api` JSON, 200 | `Allow: /`; signal `search=yes, ai-train=no, use=reference` | attribution + linkback required | **supported** (demo), credit in UI |
| jobicy.com | `/api/v2/remote-jobs`, 200 | allows API path | credit + link to source requested | **supported**, credit |
| weworkremotely.com | category `.rss`, 200 | allows `/` except account/admin | public RSS | **supported** |
| arbeitnow.com | `/api/job-board-api`, 200 | allows except `__hstc` query | public API | **supported** |
| himalayas.app | `/jobs/rss`, 200 | robots.txt 403 | unknown | **pending** — ToS review |
| HN "Who is hiring" | Algolia API, 200 | none | public API | **supported** |
| remotive.com | API 200 | **`Disallow: /api/*`** | — | **blocked** (robots) |
| wellfound.com | page 200, Turnstile | allows `/jobs` | bot challenge | **blocked** (no bypass) |
| internshala.com | page 200 | disallows search/details/api | — | **blocked** |
| naukri.com | page 200 | robots 403 | — | **blocked** |
| in.indeed.com | 403 | ToS prohibits scraping | — | **blocked** |
| linkedin.com | guest page | explicitly prohibits automated access | — | **blocked** |
| glassdoor.com | 403 security page | restrictive | — | **blocked** |
| sarkariresult.com | page | only Googlebot allowed | — | **blocked** |
| ncs.gov.in, ssc.gov.in | SPA 200 | no robots file | unknown | **review**; SPA/headless only after ToS check |
| employmentnews.gov.in | 404 | — | — | **blocked / broken** |

Also pull government job sources flagged `🇮🇳` in Domain 098 (`098_Work_labour_and_workplace.md`,
52 Indian sources) into the same registry with the same robots/ToS rules. Do not scrape login-walled
portals and do not bypass anything; the app can still open them as a normal tab.

---

## 10. Bulk batches (only after demo approval)

- Process **~50 sites per batch, in domain order** (Domain 0 → 100), then job portals.
- Priority inside each batch: official API / feed → platform adapters → structured data → listing
  heuristics → selectors → headless last → blocked list.
- After each batch report: sites by **status and rung**, failures with reasons, sites blocked by
  robots/ToS/geo (India-only), and time per site. Commit each batch with a clear message ending in
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Never mark a site `done` without a real successful run saved as a fixture.

---

## 11. Commands, verification, and definition of done

Before **any** commit, run to completion:

```bash
npx tsc --noEmit -p tsconfig.node.json --composite false
npx tsc --noEmit -p tsconfig.web.json --composite false
npx vitest run tests/unit tests/ui tests/architecture
node scripts/gen-collections.mjs --check
node scripts/gen-website-scrapers.mjs --check
```

Do not run `eslint` or `node init`. Run the app only with `npm run dev -- --noSandbox`.
Have a separate agent review risky changes. Never delete user data. Baselines may only go down.

**Done for the demo stage** when:

1. `websites.json` has 15,252 / 13,017 / 8,369 / 101 and all tests above pass;
2. both engine suites appear as powers, with control/observability/security/logs/health working and
   read-only permissions only;
3. the arXiv folder and RemoteOK folder each show a registry entry, shared-kit reuse, a **real**
   run with latest items, rung, health, a trace event, log lines, and a fixture test;
4. NASA (feed) and Reddit (platform) references work, generic sites with no folder are covered,
   blocked sites show `blocked` with the real reason;
5. adding a dummy site to `websites.json` and running the generator makes it appear without any
   other hand edit (covered by a test).

---

## 12. Risks / non-goals

- 8,369 hosts include dead, geo-blocked, parked and bot-protected sites; expect a large `blocked`
  bucket. Silent success is forbidden.
- Platform ToS can change; every candidate must be re-verified before coding, and re-checked on a
  `broken`/`403` result.
- New runtime dependencies need owner approval; reduced-coverage hand-rolled parsers are the fallback.
- Fixtures must contain metadata + 1–2 items only — no full copyrighted articles, no tokens/cookies.
- No send path, no job applications, no login automation, no cookie theft, no bot-check bypass —
  those belong to full-control suites or a separate, explicitly approved power.
- This spec covers the architecture, parser, shared kit and the demo stage. The 15k-site bulk rollout
  is a later, batched stage that must not start until the demo is approved.
