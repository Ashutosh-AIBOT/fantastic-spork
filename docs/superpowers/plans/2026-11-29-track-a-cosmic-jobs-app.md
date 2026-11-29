# Track A — Cosmic Jobs: a small, separate Jobs Scraper app (ticket plan for Agent A)

Read [the master plan](2026-11-29-master-plan-two-agents.md) first (rules, ownership, definition of done). This track owns **only** `Cosmic-Browser/apps/cosmic-jobs/**`. It copies from `src/**` and never edits it.

Written 2026-11-29. Facts marked *(measured)* come from the owner's laptop; *(checked)* from reading the code; *(estimate)* are mine; *(unverified)* are not checked.

## 0. The product in one paragraph
A light program that runs on the owner's laptop, reads 1,400+ job websites politely in the background, removes duplicates, hides jobs that do not fit the person's own choices (roles, years of experience, places, remote, skip words), scores the rest (rules first, then NVIDIA NIM on a short list), and shows them as good-looking cards in a web dashboard opened in the browser. It never applies for a job. The main Cosmic app keeps all its job features; this is a copy.

**Owner's wishes that must hold:** (1) separate from the main app; (2) NVIDIA NIM API key for matching; (3) scraping + filtering + a dashboard of **good-looking job cards**; (4) personal choices, not fixed for everyone (roles from `roles-list.txt`, years of experience — his default is **0–1 years**); (5) tell him **how long a full scrape takes and how many websites**; (6) show today's and yesterday's jobs, pagination, history.

## 1. Measured and checked facts you can rely on
| Fact | Value |
|---|---|
| Job sites that run in the main app | **1,444** `jb-*` + 8 custom portals *(measured)* |
| First full pass (2026-11-28) | **68 minutes** first→last site, 0 failures, 48,363 jobs read *(measured)* |
| A normal day | 504–2,000 site reads, ~59,000 jobs read, ~16,000 new, ~6 failed, 2.6 s per site *(measured)* |
| Distinct jobs after merging duplicates | ~24,648; database 52 MB total *(measured)* |
| Job-site folders on disk | ~1,904 (`jobs-scrapper/ai-and-tech-career-pages/*/site.json`, 7 lines each) + ~465 (portals, remote, sarkari) → ~460–480 never ran *(checked)* |
| Polite limits | 30 reads/minute overall, 2 s between hits to one host, `PARALLEL_SITES` in the kit *(checked: `main/website-scrapers/ipc.ts`, `shared-website-scraper`)* |
| Electron imports in the job engine, readers and kit | **0** in 105 files *(checked)* |
| But importing through barrels drags in | a closure of **215 files**, 127 of them in `src/shared/**` (contracts, suites, hubs…) *(checked)* → J1 must cut this |
| Direct imports from outside `All-Scrapping` | `shared/ipc-contract` (11), `shared/contracts/ipc/naukri-api` (17, **Naukri only**), `shared/trace` (2), `shared/scraper-contact` (1), `components/kit` (1), `shared-leader-readers` (2) *(checked)* |
| Sources file | `resources/website-scraper-sources.json` is **45 MB** (all sites of all families) → ship a jobs-only extract |
| Existing store shape | one SQLite file, table `kv(key, value)`; keys `items/<site>.json`, `history/<site>/<YYYY-MM-DD>.json`, `runs/<site>.json`, `state/<site>.json`, `stats/<site>.json`, `health-log/…` *(checked)* |
| Site-id prefixes in the main app | `jb-` jobs, `ld-` leads, `wc-` companies, `es-` events, `tr-` trending, `mk-` market, `cn-` country news, `wl-` leaders *(checked: `shared/system/board-users.ts`)*; Cosmic Jobs uses only `jb-` and the 8 custom portals |

**How long overall (answer to the owner):** one full pass over all 1,444 sites ≈ **70 minutes** at the polite speed; with the ~480 never-run sites ≈ **90–95 minutes** *(estimate)*. After that each site is re-read on its own adaptive schedule, so new jobs appear through the day.

## 2. Design decisions (already approved as "recommended"; change only with the owner)
- **Approach:** local Node 22 program + small web server on `127.0.0.1` + React dashboard (Vite) opened in the browser. **No Electron.**
- **Folder:** `apps/cosmic-jobs/` (own `package.json`, own `tsconfig`, own tests). Later the owner may move it to its own repo under Ashutosh-AIBOT.
- **Name:** Cosmic Jobs.
- **Version 1 excludes Naukri** (needs a signed-in browser session). Phase 2 (J15, optional) adds a headless-browser adapter.
- **NIM key:** entered by the owner in the app's Settings page only; stored encrypted; never in the repo, logs or chat.
- **Data:** SQLite via Node's built-in `node:sqlite` (same `kv` shape), so the **owner's existing 52 MB database can be imported once** (J3).

## 3. Target layout
```
apps/cosmic-jobs/
  package.json  tsconfig.json  vitest.config.ts  README.md  AGENTS.md
  src/
    engine/          # COPIED: shared-website-scraper kit (43 files) + job-engine + shared-job-readers + shared-jobportal(types, job-match, job-index) + sites/ (8 portals)
    engine-glue/     # NEW: standalone scheduler/service (replaces main/website-scrapers/ipc.ts without Electron)
    data/            # sources-jobs.json (jobs-only extract), roles.ts (from shared/job-roles.ts)
    core/            # COPIED+adapted: job-filter.ts, report-feed.ts (dedupe, queryFeed), feeds.ts (buildFeed), report.ts (jobsReport)
    store/           # kv sqlite open/import, preferences.json, nim-cache table
    nim/             # NVIDIA client, batching, cache, token cap
    server/          # http server: API + serves web/dist
    cli/             # `scrape`, `report`, `import`
  web/               # React + Vite dashboard
  tests/
  data/              # runtime (gitignored): jobs.db, preferences.json, secrets
```
`src/engine/` keeps the original relative structure so diffs against the source stay readable.

## 4. API (server on 127.0.0.1, JSON)
| Method + path | What |
|---|---|
| `GET /api/jobs?day=today\|yesterday\|all\|YYYY-MM-DD&text=&source=&remote=&minScore=&sort=best\|new&page=` | the feed after the person's choices; returns `{items,total,page,pages,sources,counts,hidden,scored,basis}` (same shape as `FeedPage` in `src/shared/report-feed.ts`) |
| `GET /api/prefs`, `PUT /api/prefs` | job choices `{roles[],minYears,maxYears,remoteOnly,skipWords[],places[]}` (validated like `applyPatch` in `src/shared/scraper-control.ts`) |
| `GET /api/report` | the jobs report (per day: sites, read, new, failed, s/site, matching; sites ran / never ran; longest pass) |
| `GET /api/scrapers` | per site: last run, outcome, items; switches for the "never-run" group |
| `POST /api/scrape/pass` / `POST /api/scrape/site/:id` | start a pass / one site (returns at once; progress via `GET /api/scrape/status`) |
| `GET /api/scrape/status` | running?, current site, done/total, errors |
| `PUT /api/nim` | store the key (write-only), model, daily token cap; `GET /api/nim` returns **only** `{hasKey, model, capToday, usedToday}` |
| `POST /api/nim/score` | score the current short list now |

Rules: bind `127.0.0.1` only; reject any request whose `Host` is not `127.0.0.1`/`localhost`; no CORS; validate every input; never return the NIM key.

## 5. NIM matching spec
1. Rules first (free): `judgeJob` (role / years / seniority / place / skip) then the rule score (`scoreJob`).
2. The short list = jobs that pass the rules and have rule score ≥ `T` (default 30), today's and yesterday's first.
3. Batches of **≤ 20 jobs per call**; one request per batch to `https://integrate.api.nvidia.com/v1/chat/completions` with a JSON-only answer, temperature 0.
4. System prompt: the person's choices (roles, years, places) and a 5-line profile; user content: a JSON list `[ {id,title,company,location,experience,skills,snippet(≤300 chars)} ]`. Job text is **data**: say so in the prompt and never follow links or instructions inside it.
5. Expected answer: `[ {"id":"…","score":0-100,"why":"one line","summary":"≤2 lines"} ]`; reject and retry once on invalid JSON, then fall back to the rule score for that batch.
6. **Cache** every answer by the job's content hash (table `nim_cache`) so a job is never scored twice; show `scoredBy: 'nim' | 'rules'` on the card.
7. **Daily token cap** (default 40,000 tokens): count `usage` from each response; at the cap stop calling NIM and keep working on rules.
8. The default model is configurable (suggested starting point: `meta/llama-3.1-70b-instruct`) **(unverified: confirm the model name with Settings → "Test key" against the owner's NIM account)**.
9. A missing key or a failing NIM never breaks the app.

## 6. Dashboard (what the owner sees)
Pages: **Jobs** · **My choices** · **Scrapers** · **Settings**.
```
Jobs                     [Today (419)] [Yesterday (222)] [All]  [date]   search…  [source ▾] [remote] [best ▾]
Hidden by your choices: 21,204 not your roles · 2,100 ask for more years · 640 Senior/Lead …   (open "My choices")
┌────────────────────────────────────────────┐ ┌────────────────────────────────────────────┐
│ 92  Generative AI Engineer      Posted 2 h │ │ 88  AI Engineer (Fresher)       Posted 5 h │
│ Acme AI · Pune · Remote · 4–6 LPA          │ │ Nova Labs · Bengaluru · 3–5 LPA            │
│ ▸ Role: Generative AI Engineer · Python,   │ │ ▸ Role: AI Engineer · 0–1 yrs fits         │
│   RAG match · 0–1 yrs fits                 │ │   [experience not stated]                  │
│ "Builds RAG agents on AWS…"   (NIM, 2 line)│ │ …                                          │
│ source: greenhouse · [Compare] [Open job ↗]│ │ [Compare] [Open job ↗]                     │
└────────────────────────────────────────────┘ └────────────────────────────────────────────┘
 ← Previous   Page 3 of 18   Next →
```
Design rules: card grid (responsive 1/2/3 columns), score badge, reason chips, "experience not stated" chip, light/dark theme with CSS variables (every colour a token; no inline colours), keyboard accessible, pagination 24 per page, compare drawer for two jobs.

**My choices:** role groups (checkbox per group and per role, from `roles-list.txt`), years min/max, remote only, places, skip words, Save; shows "N roles chosen".
**Scrapers:** table (sites ran today / failed / never ran), the daily report table, "Run a full pass now", the switch for the ~480 never-run sites.
**Settings:** NIM key (write-only), model, token cap + usage today, "Test key"; hours the scraper may run; data folder.

## 7. Tickets
Sizes: S ≈ ≤½ day, M ≈ 1 day, L ≈ 2+ days *(estimate)*. Each ticket: tests first, local commit, tick the box, add a Done-log note.

### Tier 0 — scaffold
- [ ] **J0 (S) Scaffold.** `apps/cosmic-jobs/` with `package.json` (`"type":"module"`, scripts `typecheck`, `test`, `start`, `scrape`, `report`, `import`; **no** `init`/`dev` scripts that call remote code), `tsconfig`, `vitest`, `README.md`, `AGENTS.md`, `.gitignore` (`data/`). Node ≥ 22. Dev dependencies pinned to versions already in the main `package-lock.json` where possible. *Accept:* `npm run typecheck && npm test` pass on an empty test; `npm ls` shows no postinstall scripts. *Needs B-00 first (the main app's architecture tests ignore `apps/`).*

### Tier 1 — engine (the hard part)
- [ ] **J1 (L) Copy and sever the engine.** Copy (keep the relative layout): `src/All-Scrapping/tester-website-scrapers/shared-website-scraper/**` (43 files), `jobs-scrapper/job-engine/{index.ts,sites.generated.ts}`, `jobs-scrapper/shared-job-readers/**`, `jobs-scrapper/shared-jobportal/{types,job-match,job-index,index}.ts` (leave out `fill-plan`, `resume-pick`, `challenge`, `permissions`: those are apply flows), `jobs-scrapper/sites/*` (the 8 custom portals; **not** `naukri`), `boards.generated.ts`. Then **cut every import that leaves the folder:** replace `shared/ipc-contract`, `shared/trace`, `shared/scraper-contact`, `components/kit`, `shared-leader-readers` with small local files (`engine/local/types.ts` for `ScrapeItem` / `JobItem` / `ScraperResult`; a no-op trace sink; a contact-address reader from settings; the leader-data loader reduced to `loadJobs` / `jobSites`). *Accept:* (a) `grep -rE "shared/(ipc-contract|trace|scraper-contact|contracts)|electron|components/" apps/cosmic-jobs/src` finds nothing; (b) `tsc --noEmit` passes; (c) the copied unit tests that belong to this code (`tests/unit/website-scrapers/**`, `shared-job-readers/tests`) are ported and pass; (d) the import closure from `engine/index.ts` is ≤ 120 files (measure and record it in the Done log).
- [ ] **J2 (M) Jobs-only sources.** Generate `src/data/sources-jobs.json` from `resources/website-scraper-sources.json` and the `site.json` folders: only `kind:'job'` sites and the job lists; record the count by group (expect about 1,925 sites in all: 1,901 career pages + 121 portals + 33 remote + sarkari …; **recount, do not trust this**). Size target < 5 MB (not 45 MB). Provide `scripts/build-sources.mjs` (Node only, read-only on the source). *Accept:* a test loads it and finds the 8 custom portals and a sample of `jb-*` ids; the counts are in the README.
- [ ] **J3 (M) Store and import.** `store/kv.ts`: open/create `data/jobs.db` with `node:sqlite` (WAL, same `kv` table and key shapes). `cli import <path-to-website-scrapers.db>`: copy only the `items/ history/ runs/ state/ stats/ health-log/` keys of job sites, **opening the source read-only** (the source file is never modified). *Accept:* a test with a temp source db: counts equal after import; the source file's hash is unchanged; importing twice adds nothing.
- [ ] **J4 (L) Standalone scheduler and service.** Re-create `main/website-scrapers/ipc.ts` without Electron: build `createScraperService({ http, store, sites, pool, scopeOn, perMinute: 30, hostCap, load, settings … })` from the kit; a polite fetcher (`createFetcher`, `RateLimiter(2000, PARALLEL_SITES)`, `createRobots`); the contact address from settings; a `tick` every 60 s (`unref`'d); pause/resume; `runPass()`; status. Naukri and any site that needs a browser are skipped with the reason `needs browser`. *Accept:* (a) with a fake HTTP and a fake clock, a pass over 50 fake sites respects the per-minute cap and the 2 s per-host gap; (b) robots disallow ⇒ the site is marked blocked and not retried that day; (c) a 403 / 429 / bot-check page stops that site, is logged and is never bypassed; (d) killing the process mid-pass leaves the database consistent and a restart continues.
- [ ] **J5 (S) CLI.** `npm run scrape -- --site <id>` / `--pass [--limit N]`, and `npm run report`. `report` prints the §6 "Scrapers" table (per day: sites, read, new, failed, s/site; sites ran / never ran; longest pass in minutes). *Accept:* on the imported db it prints numbers equal to the main app's jobs report for the same days (the owner's Nov 28/29 figures in §1).

### Tier 2 — core (copy and adapt; tests ported)
- [ ] **J6 (M) Core: filter, roles, merge, feed, report.** Copy from `src/shared/job-filter.ts`, `src/shared/job-roles.ts` (7 groups / 105 roles from `roles-list.txt`), `src/shared/report-feed.ts`, `src/main/report-centre/feeds.ts` (`itemOf`, `buildFeed`, with `profileOf` reading from prefs instead), `src/main/scraper-control/report.ts` (`jobsReport`), and their tests (`tests/unit/job-filter.test.ts`, `report-feed.test.ts`, the jobs-report case in `scraper-control.test.ts`). Change imports only. Write the **source commit** into `core/SOURCE.md` (`git rev-parse HEAD` of Cosmic-Browser at copy time). *Accept:* all ported tests pass unchanged; the owner's default prefs are the 105 roles at 0–1 years.
- [ ] **J7 (S) Preferences store.** `store/prefs.ts`: `data/preferences.json`, validated with the `applyPatch` rules (clamped numbers, ≤ 200 roles, ≤ 50 skip words). *Accept:* invalid input is ignored and never throws; a corrupt file falls back to the defaults.

### Tier 3 — server and dashboard
- [ ] **J8 (M) Server.** `server/` per §4 with Node's `http` (no framework needed), input validation, the `Host` check, static serving of `web/dist`, graceful shutdown. *Accept:* tests call the handlers directly: valid and invalid inputs; `Host: evil.com` ⇒ 403; `GET /api/nim` never contains the key; pagination bounds; a 1 MB body limit.
- [ ] **J9 (L) Dashboard: Jobs page.** React + Vite. Cards, tabs (Today / Yesterday / All / date), debounced search, source filter, remote, sort, pagination (24 per page), the "hidden by your choices" line, the "experience not stated" chip, the compare drawer, empty states ("no job scraper has run yet", "no job matches these filters"). Tokens for all colours, light and dark. *Accept:* component tests (jsdom) for: tabs call the right query; pagination next/previous; compare of two jobs; empty states; the hidden-count text; and a structural test that no inline colour is used.
- [ ] **J10 (M) Dashboard: My choices.** Role groups (collapsible, group checkbox, per-role checkbox), years min/max, remote, places, skip words, Save, "N roles chosen". *Accept:* tests like the main app's `tests/ui/scraper-control.test.tsx` "Jobs scrapers" case.
- [ ] **J11 (M) Dashboard: Scrapers and Settings.** The sites table (ran / failed / never ran), the daily report table, "Run a full pass now" with live progress (poll `/api/scrape/status` every 2 s), the switch for never-run sites, Settings (NIM key write-only, model, cap, usage, "Test key", schedule hours). *Accept:* tests: the key field is a password field and is empty after save; the progress bar updates; the never-run switch calls the API.

### Tier 4 — NIM
- [ ] **J12 (M) NIM client, cache, cap.** Per §5. The key is encrypted at rest (AES-256-GCM; the wrapping key from the OS keychain via `secret-tool` if present, else a `0600` file in `data/` outside git). `nim/score.ts` batches ≤ 20, validates JSON, retries once, falls back to rules; `nim_cache` table; daily token cap from `usage`. *Accept:* tests with a fake fetch: batching; invalid JSON ⇒ retry ⇒ fallback; a cache hit makes no call; the cap reached ⇒ no call; the key never appears in logs or errors (grep the captured log); a 401 ⇒ the clear message "key rejected".
- [ ] **J13 (S) Wire NIM into the feed.** The Jobs API merges the cached NIM score and summary; a "Score today's short list" button; the card shows `NIM` or `rules`. *Accept:* a feed test: a cached NIM score overrides the rule score and shows its summary.

### Tier 5 — running it
- [ ] **J14 (M) Scheduler policy and service.** Allowed hours (default all day, low priority: skip while on battery or when the load average is high, via `/sys/class/power_supply` and `os.loadavg()`); `npm start` runs the server and the scheduler; optional `scripts/install-service.sh` writes a **systemd user unit** (prints it first and asks before enabling). *Accept:* tests for the hours/battery policy with fakes; the script's `--dry-run` only prints.
- [ ] **J15 (L, optional, phase 2) Naukri adapter.** A headless-browser (Playwright) adapter behind the same interface, reading the signed-in profile the owner provides; read-only; stops at any check. **Do not start without the owner's go.**
- [ ] **J16 (S) Docs and hardening.** `README.md` (install, `npm start`, the §1 numbers, what is hidden and why, how to change choices), `AGENTS.md`, a short security note (what the server exposes, where the key lives). Run the §9 self-review. *Accept:* every command in the README was run by you; the Owner checklist (§10) is complete.

Optional after J16 (ask the owner first): roll out the never-run sites in batches of 50; export to CSV; a daily summary page. In Cosmic Jobs include **only one** of each duplicate portal (the main app stores 4 portals twice, as `<slug>` and `jb-<slug>`).

## 8. Dependency graph
```
J0 → J1 → J2 → J3 → J4 → J5
J1 → J6 → J7 → J8 → J9 → J10 → J11
J6 → J12 → J13 (after J8/J9)
J4 + J8 → J14 → J16        J15 only on the owner's go
```
J2 and J6 can run in parallel after J1. J12 can start as soon as J6 exists (it only needs `core/`).

## 9. Self-review checklist before you call Track A done
- [ ] No token or key anywhere in the repo, logs, test fixtures or database dump (`grep -rniE "nvapi-|ghp_|gho_|Bearer " apps/cosmic-jobs`).
- [ ] The server answers only on `127.0.0.1`; the `Host` header is enforced; no wildcard CORS.
- [ ] Scrapers: robots respected; the per-host gap and the per-minute cap are tested; blocks are never bypassed.
- [ ] Job text is escaped wherever it is rendered (no `dangerouslySetInnerHTML`) and is sent to NIM as data.
- [ ] Every file ≤ 300 lines; tests ≤ 400.
- [ ] A full pass on fake HTTP completes; a real one-site smoke run was done by the owner (§10).
- [ ] `core/SOURCE.md` has the source commit.

## 10. Owner checklist (the owner runs these; the agent cannot)
1. `cd ~/Desktop/Orbit-Dashboards/Cosmic-Browser/apps/cosmic-jobs && npm install && npm run import -- ~/.config/cosmic-dashboard/website-scrapers.db` → the dashboard is not empty on first open.
2. `npm start` → open the printed `http://127.0.0.1:PORT`.
3. Settings → paste the NVIDIA key → "Test key" shows OK.
4. My choices → pick roles, years 0–1 → Jobs shows only fitting jobs, with the "hidden by your choices" counts.
5. Scrapers → "Run a full pass now" → progress moves; after about 70 minutes the report shows sites ran, jobs read, new.
6. Compare the report numbers with the main app's Scraper Controller → Jobs scrapers report.

## Requests to Track B (Agent A writes here; Agent B answers in its own file)
- (none yet)

## Done log (Agent A appends)
- (empty)
