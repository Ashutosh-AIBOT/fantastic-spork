# Daily and Weekly Scraping with a Repair Ladder: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every readable website is read on a Daily or Weekly schedule at no more than 30 starts a minute, every failing website climbs a logged repair ladder, and a multi-round test campaign (Jobs first) ends with all websites either reading properly or recorded as replaced or removed.

**Architecture:** Keep the existing scraper engine (`src/All-Scrapping/tester-website-scrapers/shared-website-scraper`). Add a pure `mode` (Daily/Weekly) per website, a weekly plan, a token bucket and a per-host cap in the scheduler, a repair-ladder state machine stored in each website's `SiteState`, a health log, and Add Power row fields. The campaign is a runbook over the existing tester script, extended with `--collection` and `--round`.

**Tech Stack:** TypeScript (Electron main + React renderer), Vitest (unit and jsdom UI), Node 24 `node:sqlite` key-value store (`website-scrapers.db`), esbuild (tester script), no new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-28-scraping-daily-weekly-design.md` (read it first; this plan implements sections 5 to 7 of it).

## Global Constraints
- At most **30 website reads started per minute** in total; at most **16 reads running at once** (`PARALLEL_SITES`, unchanged); per host **1 request / 2 s** (unchanged) and **at most 2 reads running per host**.
- Respect robots.txt, 403/429 refusals, terms and human checks. **No stealth browser, no camofox, no fake identity, no login except the app's own signed-in tab** for a site where the owner has an account and the terms allow automation.
- A user-agent with no personal details. Never put the owner's name, e-mail or paths in a request.
- **Nothing is deleted.** `removed` = switched off, listed, history kept, can be revived.
- Daily = jobs (`jb-`), leads (`ld-`), trending (`tr-`), country news (`cn-`, **1 read a day**), events (`es-`), market (`mk-`). Weekly = knowledge domains (domain 0 to 999), leaders (`wl-`), companies (`wc-`); one chosen weekday, default **Sunday**.
- Ladder: **3 test rounds on separate days**, then `needs session` / `dedicated reader`, then `replaced by <similar site>`, then `removed`. `needs session` waits for the owner at most 14 days.
- A website is read **only while switched on** (global scope or a card's follow). Daily/Weekly never switches anything on by itself.
- Every new source file under `src/All-Scrapping/` and `src/cards-collection/` is **at most 120 lines** and its folder has an `AGENTS.md` (Purpose / Rules / Test); other source files at most 300 lines, tests at most 400. Existing oversized files may not grow: run `npx vitest run tests/architecture` before every commit. Never edit `eslint.config.mjs`.
- Work on a branch `feat/scraping-daily-weekly`. Commit after each task. **Do not push, merge or publish**; the owner does that.
- Never run `npm run dev`, `npm start` or the app yourself during tasks 1 to 7; tests only. Tasks 8 to 12 need the app closed (the on/off list is kept in memory), the owner restarts it.

## Review Focus
1. **App closed on the weekly day.** A weekly website that missed its day is read at the next start, once, not in a burst of thousands: pinned by Task 2 (`overdue weekly catch-up`) and Task 3 (token bucket spreads it).
2. **One host with thousands of websites** (GDELT, `cn-…`) must not starve every other website: Task 3 `host cap fairness`.
3. **Daylight-saving change** shifts a local weekly slot by an hour: Task 2 `weekly slot is stable across a DST change`.
4. **A website that finds no new items is not failing.** Only "nothing found at all" (outcome `empty`), 403/429 (`blocked`), timeouts and errors count toward the ladder: Task 4 `no new items is not a failure`.
5. **The owner switches a website off (or on) while it is mid-ladder.** Off always wins and keeps the ladder state; on resumes from where it was: Task 4 `switched off wins`, Task 6 UI test.

## File Structure (all paths relative to `Cosmic-Browser/`)
Engine, `src/All-Scrapping/tester-website-scrapers/shared-website-scraper/`:
- Create `engine/mode.ts`: class and mode of a website (pure).
- Create `engine/rate.ts`: token bucket. Create `engine/host-cap.ts`: per-host concurrency cap.
- Create `engine/ladder.ts`: repair-ladder state machine (pure). Create `store/health-log.ts`: per-site health log.
- Modify `schedule/plan.ts` (weekly plan), `engine/tick.ts` (modes, budget, host cap; remove `BOOT_PER_TICK`), `engine/service.ts` (wiring, release on finish), `engine/run-site.ts` (ladder + health-log after each run), `state/site-state.ts` (`ladder` field), `engine/stats.ts` (copy ladder summary), `index.ts` (exports), `engine/AGENTS.md`.
Main and shared:
- Modify `src/main/website-scrapers/scope.ts` (`weeklyDay`), `src/main/website-scrapers/ipc.ts` (pass `hostOf`, weekly day, bucket), `src/main/collections/scraping-handlers.ts` (rows carry `mode` and `ladder`), `src/shared/contracts/collections/types.ts` (`ScrapingSite.mode?`, `ScrapingSite.ladder?`).
Renderer: modify `src/cards-collection/freelancer/renderer/add-power/SiteList.tsx` (pills and filter; stays within its current line count: move row code to a new `SiteRowPills.tsx`).
Scripts and data: modify `scripts/test-all-websites.mjs`; create `scripts/scraping-report.mjs`, `scripts/lib/scraping-report.mjs`, `scripts/data/site-substitutes.json`, `scripts/data/site-retired.json`; modify the generators `scripts/gen-website-scrapers.mjs` (skip retired).
Tests: `tests/unit/website-scrapers/engine/{mode,rate,host-cap,ladder,tick-budget}.test.ts`, additions to `plan.test.ts`, `tests/unit/website-scrapers/health-log.test.ts`, `tests/unit/website-scrapers/scraping-report.test.ts`, `tests/ui/powers/site-health.test.tsx`.

---

### Task 0: Baseline
**Files:** none changed.
- [ ] **Step 1:** `git checkout -b feat/scraping-daily-weekly`
- [ ] **Step 2:** Run `npx vitest run tests/unit/website-scrapers tests/architecture --testTimeout=120000`. Expected: all pass (note the number of tests; it is your baseline).
- [ ] **Step 3:** Run `npm run typecheck`. Expected: no output errors.

### Task 1: Mode of a website
**Files:** Create `engine/mode.ts`, `tests/unit/website-scrapers/engine/mode.test.ts`; modify `index.ts` (export).
**Interfaces:** Produces `export type SiteClass = 'jobs'|'leads'|'trending'|'country-news'|'events'|'market'|'domains'|'leaders'|'companies'`; `export type Mode = 'daily'|'weekly'`; `classOf(site: Pick<SiteSummaryRecord,'id'|'domain'>): SiteClass`; `modeOf(site): Mode`; `DAILY_CLASSES: readonly SiteClass[]`.
- [ ] **Step 1: failing test** `mode.test.ts` with assertions: `classOf({id:'jb-acme',domain:3000})==='jobs'`; `ld-`→leads; `tr-`→trending; `cn-`→country-news; `es-`→events; `mk-`→market; `wl-`→leaders; `wc-`→companies; `{id:'bbc-com',domain:12}`→domains; `modeOf` is `'weekly'` for domains, leaders, companies and `'daily'` for the rest. Then load the real pool (`registry.sites` filtered as in `src/main/website-scrapers/ipc.ts` line 62: kind `source`, `domain >= 0`, status not `blocked`/`tool`) and assert: every site gets exactly one class, the class counts sum to the pool length, and no class is empty.
- [ ] **Step 2:** Run `npx vitest run tests/unit/website-scrapers/engine/mode.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `mode.ts`: decide by id prefix first, then by domain number (0 to 999 domains, 1000 to 1999 leaders, 2000 to 2999 companies). Keep it under 60 lines.
- [ ] **Step 4:** Re-run. Expected: PASS. Run `npx vitest run tests/architecture/file-size.test.ts`. Expected: PASS.
- [ ] **Step 5:** `git add -A && git commit -m "feat(scraping): daily/weekly mode of a website"`

### Task 2: Weekly plan
**Files:** Modify `schedule/plan.ts`, `src/main/website-scrapers/scope.ts`; test `tests/unit/website-scrapers/engine/plan.test.ts` (add) and `tests/unit/website-scrapers/global-scope.test.ts` (add).
**Interfaces:** Produces in `plan.ts`: `export interface WeeklySchedule { weekday: 0|1|2|3|4|5|6; windowStartHour: number; windowEndHour: number }` (0 = Sunday); `nextWeeklyRunAfter(siteId: string, s: WeeklySchedule, now: number): number`; `isWeeklyOverdue(lastRunAt: number | null, s: WeeklySchedule, now: number): boolean`. In `scope.ts`: `weeklyDay(): number` and `setWeeklyDay(day: unknown): Promise<void>` (validates integer 0 to 6; stored in `scope.json` as `weeklyDay`, default 0).
- [ ] **Step 1: failing tests** in `plan.test.ts`: (a) `nextWeeklyRunAfter` for 20 different site ids always returns a time whose local `getDay()` equals the weekday and whose hour is inside the window; (b) two calls a week apart for one id differ by exactly 7 days; (c) different ids get different times (at least 15 distinct of 20); (d) **`weekly slot is stable across a DST change`**: with `TZ=Europe/Berlin` semantics via a date range that crosses the last Sunday of March 2026, the local hour of the slot is identical before and after; (e) **`overdue weekly catch-up`**: `isWeeklyOverdue(null, s, now)` is false; `isWeeklyOverdue(now - 8*DAY, s, now)` is true; `isWeeklyOverdue(now - 2*DAY, s, now)` is false. In `global-scope.test.ts`: default `weeklyDay()` is 0; `setWeeklyDay(3)` persists across `createGlobalScope` reload; `setWeeklyDay(9)` and `setWeeklyDay('x')` throw.
- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Reuse `fraction(siteId)` for the per-site offset inside the day window; compute the slot from the local date of the target weekday (not by adding 7 x 24 h) so DST does not shift it.
- [ ] **Step 4:** Re-run. Expected: PASS. `npx vitest run tests/architecture`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(scraping): weekly plan and weekly day`.

### Task 3: Rate budget and per-host cap
**Files:** Create `engine/rate.ts`, `engine/host-cap.ts`, `tests/unit/website-scrapers/engine/{rate,host-cap,tick-budget}.test.ts`; modify `engine/tick.ts`, `engine/service.ts`, `src/main/website-scrapers/ipc.ts`.
**Interfaces:** Produces `createTokenBucket(perMinute: number, now: () => number): { tryTake(): boolean; available(): number }` (burst = perMinute); `createHostCap(max?: number, perHost?: Record<string, number>): { tryAcquire(host: string): boolean; release(host: string): void; running(host: string): number }` (default max 2). `TickCtx` gains `claim: (siteId: string) => boolean` (takes a token and a host slot, false if either is missing) and `modeOf: (siteId: string) => Mode`; `enqueue` stays. `ServiceDeps` gains `hostOf?: (siteId: string) => string` (default: hostname of the site's url) and `perMinute?: number` (default 30). `tick()` no longer uses `BOOT_PER_TICK`.
- [ ] **Step 1: failing tests.** `rate.test.ts`: with a fake clock, 100 calls to `tryTake()` at t=0 succeed exactly 30 times; after 60 s of fake time another 30 succeed; never more than 30 successes in any rolling 60 s window over a simulated 10 minutes. `host-cap.test.ts`: the third `tryAcquire('h')` is false; after `release('h')` it is true; hosts are independent; a per-host override of 6 allows 6. `tick-budget.test.ts` (build a `TickCtx` by hand like `tests/unit/website-scrapers/engine/service.test.ts` does): **`budget is never exceeded`** (200 due sites, three ticks 60 s apart: total enqueued per tick at most 30); **`daily before weekly`** (50 daily and 50 weekly due, only 30 tokens: all 30 enqueued are daily); **`host cap fairness`** (5,000 due sites on host `api.gdeltproject.org` plus 50 on 50 other hosts, tokens 30: the enqueued set contains at most 2 GDELT sites and all 28 free tokens go to other hosts, then the 50 others are all read within 2 ticks).
- [ ] **Step 2:** Run the three files. Expected: FAIL.
- [ ] **Step 3:** Implement the two modules (each under 60 lines). In `tick.ts` replace the `fresh < BOOT_PER_TICK` logic: build the due list (scheduled sites, switched-on never-run sites, retries), order it daily first then weekly then never-run, and call `claim` before each `enqueue`; a site whose `claim` is false stays due for the next tick. In `service.ts` build the bucket and host cap, give `tick` the `claim`, and in `runOne` release the host in a `finally`.
- [ ] **Step 4:** Run `npx vitest run tests/unit/website-scrapers`. Expected: PASS (including the old `service.test.ts` expectations: `tick()` returns 0, then 1, then 0).
- [ ] **Step 5:** In `src/main/website-scrapers/ipc.ts` pass `hostOf` (hostname of `site.url`) and leave `perMinute` at 30; add GDELT only after Task 12 proves it (leave the table empty now). Run `npm run typecheck && npx vitest run tests/architecture`. Expected: PASS.
- [ ] **Step 6:** Commit `feat(scraping): 30/min budget and per-host cap`.

### Task 4: Repair ladder (pure state machine plus saving)
**Files:** Create `engine/ladder.ts`, `tests/unit/website-scrapers/engine/ladder.test.ts`; modify `state/site-state.ts` (field `ladder?: LadderState`), `engine/run-site.ts`, `engine/tick.ts` (retries, skipping `removed`/`replaced`/`needs-session`).
**Interfaces:** Produces
`type LadderState = {kind:'reading'} | {kind:'retrying'; round:1|2|3; at:number; reason:string} | {kind:'needs-session'; since:number; reason:string} | {kind:'dedicated'; since:number} | {kind:'replaced'; by:string; since:number} | {kind:'removed'; since:number; reason:string}`;
`type Failure = 'blocked'|'timeout'|'empty'|'error'`; `failureOf(run: Pick<RunRecord,'outcome'|'reason'>): Failure | null` (null for `ok`, **including ok with no new items**);
`type LadderEvent = {type:'read-failed'; failure: Failure; reason: string; at: number} | {type:'read-ok'; at: number} | {type:'signed-in'; at: number} | {type:'dedicated-built'; at: number} | {type:'substitute-chosen'; by: string; at: number} | {type:'check'; at: number; canUseSession: boolean}`;
`step(state: LadderState | undefined, ev: LadderEvent): LadderState`; `ROUND_GAP_MS = 20 * 3600_000`; `isReadable(state: LadderState | undefined): boolean` (true for reading, retrying, dedicated); `nextRetryAt(state: LadderState): number | null`.
- [ ] **Step 1: failing tests** (`ladder.test.ts`), each as its own `it`: `first failure starts round 1`; `a failure less than ROUND_GAP_MS after round 1 does not advance the round`; `rounds 2 and 3 on later days`; `a success from any retrying round returns to reading`; **`no new items is not a failure`** (`failureOf({outcome:'ok',reason:undefined})` is null); `blocked after round 3 with canUseSession false goes to replaced only when a substitute is chosen, else stays retrying(3) with reason`; `blocked after round 3 with canUseSession true goes to needs-session`; `needs-session after 14 days without signed-in moves on (check event)`; `signed-in returns to retrying(1)`; `empty after round 3 asks for a dedicated reader (stays retrying(3) until dedicated-built)`; `dedicated-built returns to reading but a later failure starts round 1 again`; `substitute-chosen sets replaced and isReadable is false`; `removed is terminal for read events but a revive is a manual step() with type 'read-ok'` (documents revival); **`switched off wins`**: in `service.test.ts` add a case where a site in `retrying(2)` that is switched off is never enqueued by `tick()` and keeps its ladder state in the store.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `ladder.ts` as pure functions (no I/O, under 120 lines). In `run-site.ts`, after saving a run, compute `failureOf`, apply `step`, and `state.patch({ ladder })`. In `tick.ts`, skip sites where `isReadable(ladder)` is false; a `retrying` site is due at `nextRetryAt`; weekly sites in `retrying` are due the next day (not the next week).
- [ ] **Step 4:** Run `npx vitest run tests/unit/website-scrapers tests/architecture`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(scraping): repair ladder`.

### Task 5: Health log and stats summary
**Files:** Create `store/health-log.ts`, `tests/unit/website-scrapers/health-log.test.ts`; modify `engine/run-site.ts`, `engine/stats.ts`, `src/main/website-scrapers/ipc.ts` (pass the log store).
**Interfaces:** Produces `interface HealthLogEntry { at: number; kind: 'read'|'ladder'; ok: boolean; rung?: string; count?: number; reason?: string; from?: string; to?: string }`; `createHealthLog(io: Pick<StoreIO,'read'|'write'>): { append(siteId: string, e: HealthLogEntry): Promise<void>; read(siteId: string, limit?: number): Promise<HealthLogEntry[]> }` (newest first, 200 kept, key `health-log/<id>.json`); the stats record gains `ladder?: { kind: LadderState['kind']; reason: string }`.
- [ ] **Step 1: failing tests:** `append keeps newest first`; `keeps only 200`; `unknown site reads []`; `run-site writes one read entry per run and one ladder entry per change`; `stats carries the ladder kind and reason after a failed run`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement; reuse the key-value io already passed to `createStatsStore`.
- [ ] **Step 4:** Run the same suites. Expected: PASS.
- [ ] **Step 5:** Commit `feat(scraping): health log`.

### Task 6: Add Power rows show mode and health
**Files:** Modify `src/shared/contracts/collections/types.ts`, `src/main/collections/scraping-handlers.ts`, `src/cards-collection/freelancer/renderer/add-power/SiteList.tsx`; create `src/cards-collection/freelancer/renderer/add-power/SiteRowPills.tsx`; test `tests/ui/powers/site-health.test.tsx`.
**Interfaces:** `ScrapingSite` gains `mode?: 'daily'|'weekly'` and `ladder?: { kind: string; reason: string }`. `SiteRowPills({ site }: { site: ScrapingSite }): JSX.Element` renders a mode pill (`Daily` / `Weekly`) and a health pill (`Reading`, `Retrying 2 of 3`, `Needs session`, `Own reader`, `Replaced by <id>`, `Removed`) with the reason as the pill title.
- [ ] **Step 1: failing UI test** (`@vitest-environment jsdom`, model on `tests/ui/powers/`): render `SiteList` with five sites (modes and ladders mixed). Assert: each row has `data-testid="mode-<id>"` and `health-<id>` with the texts above; a **Needs attention** filter button (`data-testid="filter-attention"`) shows only `retrying`, `needs-session`, `replaced` and `removed` rows; the on/off switch still calls `onToggle`; **`switched off wins`**: a `retrying` row that is off shows as off and its switch turns it on without changing its health pill.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. `scraping-handlers.ts` fills `mode` with `modeOf` and `ladder` from the stats record for the sites it returns (one stats read per row, as it already does for health). Keep `SiteList.tsx` at or under its current line count (move row markup into `SiteRowPills.tsx` and delete what moved).
- [ ] **Step 4:** Run `npx vitest run tests/ui/powers tests/architecture && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(add-power): show mode and health, needs-attention filter`.

### Task 7: Campaign tooling (tester rounds and report)
**Files:** Modify `scripts/test-all-websites.mjs` and `scripts/apply-website-tests.mjs`; create `scripts/lib/scraping-report.mjs`, `scripts/scraping-report.mjs`, `tests/unit/website-scrapers/scraping-report.test.ts`. (The tester already uses the app's real readers and a cap of 2 reads per host; keep both.)
**Interfaces:** CLI: `node scripts/test-all-websites.mjs --collection=<class> --round=<1|2|3> --parallel=30`. It selects the pool websites of that class (class names as in `SiteClass`; order inside `jobs`: portals (`jb-` websites that are not ATS career pages) first, then career pages), writes lines to `.scratch/site-tests/rounds/<class>/round-<n>.jsonl` with an added field `day: 'YYYY-MM-DD'`, and refuses to run round n+1 on the same local day as round n (prints "round n+1 must be on a later day"). Produces in `lib/scraping-report.mjs`: `buildReport(rounds: Record<number, Row[]>): { total: number; reading: number; blocked: number; empty: number; failed: number; byReason: Record<string, number>; stillFailing: string[] }` where `stillFailing` are ids that failed in every round recorded; and `renderMarkdown(collection: string, r): string`. `scripts/scraping-report.mjs <collection>` writes `docs/scraping/health-report.md` (all collections, one section each). `scripts/scraping-report.mjs --live` instead reads `~/.config/cosmic-dashboard/website-scrapers.db` read-only (`node:sqlite`, `mode` read-only) and prints reads per minute (from `runs/` timestamps), the count of Daily websites read in the last 24 h and of Weekly websites read in the last 7 days. `buildPassList(rounds): string[]` (in the lib) returns the ids whose **last** round read at least one item with health healthy or degraded; `apply-website-tests.mjs` now reads `.scratch/site-tests/rounds/*/round-*.jsonl` through it (falling back to `results.jsonl` only when no rounds exist).
- [ ] **Step 1: failing test** `scraping-report.test.ts`: `buildReport` on three rounds where site A fails, ok, fails gives `reading: 1`-style counts per the last round and A is not in `stillFailing`; site B failing all three is in `stillFailing`; `byReason` groups `The site answered 403.` and `robots.txt … unavailable`; `renderMarkdown` contains the collection name, a table row for each reason and the ids of `stillFailing`. `buildPassList` returns A (ok in the last round) and not B (failed in the last round), and ignores a site that was ok only in round 1.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the lib and the two scripts. Add the same-day refusal to the tester and `--collection` filtering through `classOf` exported from the esbuild entry.
- [ ] **Step 4:** Run `npx vitest run tests/unit/website-scrapers/scraping-report.test.ts`. Expected: PASS. Smoke: `node scripts/test-all-websites.mjs --collection=leads --round=1 --parallel=10 --limit=5`. Expected: prints "5 websites to test" and ends with `DONE 5 websites`, and `.scratch/site-tests/rounds/leads/round-1.jsonl` has 5 lines.
- [ ] **Step 5:** Commit `feat(scraping): campaign rounds and report`.

### Task 8: Data files for substitutes and retired websites
**Files:** Create `scripts/data/site-substitutes.json` (`{ "<failing id>": "<similar website id>" }`), `scripts/data/site-retired.json` (`{ "<id>": { "reason": string, "rounds": number[], "at": "YYYY-MM-DD" } }`), `tests/unit/website-scrapers/substitutes.test.ts`; modify `scripts/gen-website-scrapers.mjs`.
- [ ] **Step 1: failing test:** every substitute key and value is a real registry id; no value equals its key; a substitute chain never loops (A to B to A); no retired id is in the pool built by `src/main/website-scrapers/ipc.ts`'s rule; the generator output (`websites.json`) does not contain a retired id as a pool site.
- [ ] **Step 2:** Run. Expected: FAIL (files missing).
- [ ] **Step 3:** Create both files as `{}`; make the generator skip ids found in `site-retired.json` and keep them in a `retired` list in `websites.json` stats.
- [ ] **Step 4:** Run the test and `node scripts/gen-website-scrapers.mjs`. Expected: PASS; `git diff --stat` shows only the expected generated files.
- [ ] **Step 5:** Commit `feat(scraping): substitutes and retired lists`.

### Task 9: Campaign 1, Jobs (portals, then career pages)
**Files:** `.scratch/site-tests/rounds/jobs/*`, `docs/scraping/health-report.md`, `scripts/data/site-substitutes.json`, `scripts/data/site-retired.json`, possibly new dedicated readers under `src/All-Scrapping/jobs-scrapper/sites/<site>/` (follow `src/All-Scrapping/jobs-scrapper/sites/internshala/` for layout, tests and fixtures).
The app stays closed during these runs. Run on **three different days** (a round per day, same time of day shifted by at least 3 hours between rounds).
- [ ] **Step 1 (day 1):** `node scripts/test-all-websites.mjs --collection=jobs --round=1 --parallel=30`. Expected: ends with `DONE <n> websites` and writes `rounds/jobs/round-1.jsonl`; the guard "STOPPED: 85 of the last 100 reads failed" must not appear (if it does, check the network and rerun with `--resume`).
- [ ] **Step 2:** `node scripts/scraping-report.mjs jobs`. Read `docs/scraping/health-report.md`. Record counts reading / blocked / empty / failed.
- [ ] **Step 3 (day 2):** round 2 with the same command (`--round=2`). Then (day 3) round 3. Expected after round 3: `stillFailing` lists only websites that failed three times.
- [ ] **Step 4 (repairs, for each id in `stillFailing`, in report order):** (a) 403 or robots: do not force; if the owner has an account and the terms allow automation, mark `needs session` in the report notes for the owner to sign in; (b) timeout: retest alone with `--only=<id>`; if it answers within 120 s, note "slow, keep"; (c) empty: open its real page, find a feed, sitemap or structured data; write a dedicated reader with a saved HTML fixture and a test (`tests/unit/website-scrapers/sites/<site>.test.ts`, model on an existing one); (d) still failing: choose a similar website (same kind of jobs), add it to the registry through the data file that owns it (`scripts/data/world-jobs.mjs` or `ats-boards.json`), regenerate (`node scripts/add-board-sources.mjs --board=jobs && node scripts/gen-website-scrapers.mjs && node scripts/gen-all-scrapping.mjs`), record the pair in `site-substitutes.json`, and test the new website for three rounds too.
- [ ] **Step 5:** A website that is still failing after all of the above in three rounds: add it to `site-retired.json` with its reason and the three round numbers, regenerate. Expected: `npx vitest run tests/unit/website-scrapers/substitutes.test.ts tests/architecture` passes.
- [ ] **Step 6:** Re-run round 4 on the repaired set only (`--only-file`). Acceptance: **every jobs website is in exactly one of: reads items, has a dedicated reader that reads items, has a substitute that reads items, is `needs session` waiting for the owner, or is retired with reasons.** Write the counts into `docs/scraping/health-report.md`.
- [ ] **Step 7:** Commit `chore(scraping): jobs campaign result` (reports, data files, readers, fixtures).

### Task 10: Campaign 2, Leads, Trending, Country News, Events, Market
Repeat Task 9 steps 1 to 7 for each collection **in this order**: `leads`, `trending`, `country-news`, `events`, `market`. Collection-specific rules:
- `country-news`: GDELT answers in about 22 s and its robots.txt in about 10 s; use `--parallel=30` (the tester's cap of 2 per host applies) and expect about 3 hours for the round; a timeout here is retested alone before it counts as a failure; **before the round, measure GDELT tolerance** with 6 searches in parallel for 5 minutes: if any answer is 429, keep the host cap at 2; if none, set the GDELT cap to 6 in `ipc.ts` `hostCap` table and record the measurement in the report.
- `leads`: websites with `kind: 'link'` are not read; list them in the report as link-only.
- `market`: crypto and share websites read prices; a changing price is "new items", not a failure.
- [ ] After each collection: commit `chore(scraping): <collection> campaign result`.

### Task 11: Campaign 3, Leaders, Companies, Domains (the Weekly set)
Repeat Task 9 for `leaders`, `companies`, `domains` in that order. Rules:
- Rounds are still on three different days (Weekly websites are tested by the campaign script, not by the weekly schedule).
- `domains` is the largest (about 8,400 websites): run it in four slices by domain group if a run exceeds 6 hours (`--resume` continues after an interruption; the `STOPPED` guard protects against a collapse).
- Acceptance as in Task 9 step 6 for each collection.
- [ ] After each collection: commit `chore(scraping): <collection> campaign result`.

### Task 12: Switch everything on, soak, and hand over
**Files:** `docs/scraping/health-report.md`, `docs/scraping/handover.md` (create).
- [ ] **Step 1:** Ask the owner to close Cosmic. Run `node scripts/apply-website-tests.mjs` (summary only). Then `node scripts/apply-website-tests.mjs --really`. Expected: prints `switched ON <n> more websites`; a backup file `website-scrapers.db.before-apply` exists next to the database.
- [ ] **Step 2:** The owner starts Cosmic. Expected within 5 minutes: the log shows reads starting; Add Power rows show Daily or Weekly and a health pill.
- [ ] **Step 3 (soak, 7 days):** each day run `node scripts/scraping-report.mjs --live` (reads the database read-only) and record: reads started per minute (peak must be at most 30), peak memory of the app (at most 600 MB), share of network errors (at most 10%), and for every Daily website the day's read count (at least 1). On day 7 every Weekly website must have exactly one read on the weekly day.
- [ ] **Step 4:** Check GDELT: no host is above its cap in the log; no other website was starved (every Daily website has at least one read per day).
- [ ] **Step 5:** Write `docs/scraping/handover.md`: counts per collection (reading, dedicated, substitute, needs session, retired), the retired list with reasons, how to revive a website (`site-retired.json`, regenerate), how to change the weekly day, and the open items for the owner (sessions to sign in).
- [ ] **Step 6:** Run the full checks: `npm run typecheck && npx vitest run`. Expected: all pass. Commit `docs(scraping): handover`. **Do not push.**

---
## Self-Review (done by the author)
- **Spec coverage:** goals 1 to 6 map to Tasks 1 (mode), 3 (30/min, host cap), 2 and 3 (daily/weekly timing), 4 to 6 (ladder, logs, Add Power), 7 to 11 (campaign), tests in every task and live acceptance in Task 12. Non-goals and anti-goals are in Global Constraints. The three calls the spec marks (Events and Market daily, Sunday, 3 rounds) are in Global Constraints.
- **Type consistency:** `Mode`, `SiteClass`, `LadderState`, `HealthLogEntry`, `TickCtx.claim`, `ServiceDeps.hostOf` are defined once (Tasks 1, 3, 4, 5) and used with the same names later.
- **Honest limits:** the pass rates in the spec are estimates from a small sample (the first tester used the wrong reader for board websites); real numbers come from Tasks 9 to 11. GDELT tolerance is unknown until Task 10 measures it. A website that needs the owner's sign-in cannot finish without the owner.
