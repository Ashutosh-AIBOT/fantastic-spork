# Daily and Weekly scraping, with a repair ladder for every website

Status: design for approval (2026-11-28). Written for the owner (Ashutosh) and for the agent who will build and test it. Nothing in this document is built yet.

## 1. Intent and why
The owner wants the app to collect good, fresh data from every website it follows, without hand-holding:
- **Daily** for fast-moving things: jobs, leads, trending, news (and, as my call, events and market).
- **Weekly**, one day a week, for slow collections: World Leaders, the 100 knowledge domains and World Companies.
- About **25–30 websites a minute** while it runs.
- Every website **read properly**. A website that does not read cleanly is never hidden: it is tested again and again in a fixed order, repaired where possible (a signed-in session, a dedicated reader, a similar website instead), and removed only after repeated, logged failures.
- All of it controlled from **Add Power** (what is switched on) and visible in the **logs**. This plan is handed to another agent, so it must be followable without asking the owner anything.

## 2. Goals, non-goals, anti-goals
**Goals**
1. Every readable website has a **mode** (Daily or Weekly) given by its type; Add Power shows it.
2. The scheduler starts at most **30 reads a minute** in total, Daily first, Weekly fills the rest.
3. Daily websites are read at least once a day (up to their existing adaptive rate); Weekly websites once in 7 days, all on one chosen weekday.
4. Each website carries a **health state** and a **reason**, shown in Add Power and kept in a log: `reading`, `retrying (round n of 3)`, `needs session`, `dedicated reader`, `replaced by <site>`, `removed`.
5. A **test campaign** walks every collection in a fixed order, several rounds on separate days, and produces a report the owner can read.
6. Tests at every level (unit, integration, UI, data, live acceptance) so the next agent can prove it works.

**Non-goals**
- Reading faster than the network allows. Measured on this machine: 30 reads at once is best; 70 fails (91% network errors); memory is not the limit.
- Reading sites that forbid it. robots.txt, a 403/429 refusal, terms and human checks are respected.
- Changing which websites exist, or the Naukri/job suites that already have their own readers.

**Anti-goals (a failure even if it "works")**
- Hiding a failing website, or counting it as read.
- Working around a block: no stealth browsers, no camofox, no fake identities, no scraping behind a login the owner does not have or that the site's terms forbid.
- Hitting a host faster than 1 request / 2 s, or all 20,000 sites at once.
- Deleting data. "Removed" means switched off and listed, with the history kept.

## 3. Current state (read from the code, 2026-11-28)
- One rule per website: `{ timesPerDay 1–24, window 0–24h }`, set on `*`, a group `g:NN`, a domain `d:NNN` or a site `s:id` (`src/shared/scraping/schedule.ts`). Default 3 a day, 06:00–22:00. There is **no weekly rule**.
- The scheduler (`shared-website-scraper/engine/tick.ts`) runs every 60 s. A never-read website starts at most **25 per tick** (`BOOT_PER_TICK`). A blocked website rests 7 days; one with 5 bad reads rests a day.
- The adaptive rate (`schedule/adaptive.ts`) starts at 1 a day, rises to 6 when 7 of the last 10 reads found something new, rests 3 days after 14 days with nothing new.
- At most **16 websites** are read at once (`engine/queue.ts` `PARALLEL_SITES`); per host 1 request / 2 s (`http/rate-limit.ts`).
- Health (`health.ts`): healthy / degraded / broken / blocked, from the last runs. Per-site files in the app's `website-scrapers.db` (kv keys `runs/`, `state/`, `stats/`, `items/`, `history/`, `scope.json`).
- Boards (Jobs `jb-`, Leads `ld-`, Trending `tr-`, Events `es-`, Market `mk-`, Country News `cn-`) are **not in the groups** that rules attach to (`main/collections/scraping-handlers.ts` `scopeIndex` knows the 100 domains, leaders and companies only). Today they can be scheduled only one website at a time.
- Readable websites (pool, status pending or custom): **20,826**: Domains 8,368 · Country News 5,202 · Leaders 3,270 · Jobs 1,526 (1,510 career pages + portals) · Market 1,199 · Companies 745 · Trending 384 · Events 112 · Leads 20. (6,565 "tool" and 17 blocked websites are links only.)
- **How a website is read:** a website with a reader of its own (`CUSTOM_SITES`, job/lead/leader/board loaders) uses it; every other website uses the generic reader (feed, JSON-LD, sitemap, headlines) — `main/website-scrapers/ipc.ts` `loaderOf`. The ~5,200 **Country News** websites (`cn-…`) are **GDELT searches on one host**.
- **Measured (2026-11-28):** with the generic reader only, on 200 random websites: 35% gave items, 38% blocked (403/robots), 17% timed out, 10% found nothing; 30 and 50 reads at once gave identical results and 30 was faster (70 fails: 91% network errors). **These numbers are not valid for board websites** (jobs, leads, trending, news, events, market), which the tester read with the wrong reader; `scripts/test-all-websites.mjs` now uses the app's real readers and must be re-run per collection (T7–T10). First check of the fixed tester on 60 random websites (small sample, so only a hint): leaders 12 of 12 read, companies 4 of 4, jobs 2 of 2, Country News 9 of 17 (6 blocked, 2 errors), knowledge domains 8 of 18 gave items (7 blocked), Market 1 of 5. The 3,600 earlier results in `.scratch/site-tests/results.jsonl` were made with the wrong reader and must be discarded.
- **GDELT is slow:** its robots.txt answers in about 10 s and one search takes about **22 s**. With 30 websites at once, thousands of Country News websites queue on that one host (1 request / 2 s) and fill every slot, so **everything else starves and times out** (this is what broke two full test runs). The app has the same hazard: 16 slots and no limit on how many slots one host may hold.
- Already built and kept: `scripts/test-all-websites.mjs` (tests each website once, no saving, results in `.scratch/site-tests/results.jsonl`) and `scripts/apply-website-tests.mjs` (turns results into the on/off list).

## 4. Approaches considered
| | What | Trade-off |
|---|---|---|
| **A. One engine, new fields (chosen)** | Keep the scheduler, queue, state, logs and Add Power rows. Add a mode per website, a 30/min token bucket and a repair state per website. | Smallest change; one place to test; Add Power and logs get it for free. |
| B. Two services (Daily and Weekly) | Separate queues, logs, tests. | Cleaner on paper; doubles the code and the tests; Add Power must merge two worlds. |
| C. Campaign only | Run scripts, hand-edit lists. | Fastest to start; nothing repairs itself; goes stale in a week; Add Power cannot show health. |

The owner described outcomes, not mechanics, so the choice is mine (A). Reason: the existing engine already has the hard parts (politeness, robots, adaptive rate, state, logs).

## 5. Design

### 5.1 Mode of a website
`modeOf(siteId)` (pure, new `engine/mode.ts`) from the website id and its domain number:

| Class | Id / domain | Mode |
|---|---|---|
| Jobs: portals and career pages | `jb-…` | Daily |
| Leads | `ld-…` | Daily |
| Trending | `tr-…` | Daily |
| Country News | `cn-…` | Daily |
| Events | `es-…` | Daily *(my call)* |
| Market | `mk-…` | Daily *(my call)* |
| Knowledge domains (100) | domain 0–999 | Weekly |
| World Leaders | `wl-…` / domain 1000–1999 | Weekly |
| World Companies | `wc-…` / domain 2000–2999 | Weekly |
Add Power only switches on/off (the owner's decision); the mode is shown, not chosen.

### 5.2 Schedule
- **Daily:** the existing rule and adaptive rate, with a floor of 1 read a day for every switched-on Daily website (a site that "rests" still gets one read a day unless it is `removed`).
- **Weekly:** one read per website per 7 days, on one **weekday** (default Sunday, a setting in `scope.json` as `weeklyDay`), spread through that day by the stable per-site offset (`fraction(siteId)`) inside the window 00:00–24:00. A weekly website that missed its day (app closed) is read at the next start (overdue by more than a day).
- Pure function `nextRunAfter` gets a weekly variant (`plan.ts`), tested with a fake clock over several weeks.

### 5.3 Rate: at most 30 starts a minute, and no host can fill the slots
- Replace `BOOT_PER_TICK = 25` by a **token bucket** (30 tokens a minute, burst 30). Order when tokens are short: Daily due websites, then Weekly due websites, then first reads.
- **Per-host cap:** at most **2 reads running per host** (default; a host table can raise it, e.g. GDELT, only after a live check that the host tolerates it). A website whose host is at its cap is skipped for now (not queued in a slot), so one host can never occupy the pool. This is a hard requirement and has its own test (6).
- **Country News (GDELT) is paced separately:** 5,202 searches at about 22 s each on 2–6 concurrent reads means one full pass takes many hours, so Country News is **Daily at 1 read a day (my call; the data file says 3)**, spread across the 24 h (about 3.6 a minute) and counted inside the 30-a-minute budget. If GDELT answers 429, the host backs off (the existing blocked rest of 7 days applies to the website, a 10-minute pause to the host). `PARALLEL_SITES` stays 16 (enough for 30/min; raising it gave nothing in tests). Per host 1 request / 2 s stays. Expected load (estimate, to be re-measured with the real readers): Daily ≈ 3,000 websites × a few reads ≈ 12,000 reads a day (≈ 9/min) plus Country News 5,202 a day; Weekly ≈ 4,300 websites on one day ≈ 2.5–3 h at 25–30/min.

### 5.4 Repair ladder (per website, stored in `SiteState.ladder`)
```
reading ──(a test round fails)──► retrying(1) ─► retrying(2) ─► retrying(3)
                                                              │ still failing
              ┌───────────────────────────────────────────────┘
              ▼
   needs session ──(own session + terms allow)──► dedicated reader ──► reading
        │ not possible / still failing
        ▼
   replaced by <similar site> ──► (the similar site follows the ladder too)
        │ no similar site works
        ▼
   removed  (switched off, listed with its history and reasons; can be revived)
```
- A **test round** = one read at a different time of day; rounds are on **separate days** (3 by default, my call) so one outage does not condemn a website. In steady state a failed scheduled read counts as a round at most once per 24 h, and a **Weekly** website that fails its weekly read is retried on the next two days (not a week later), so a Weekly website also finishes its 3 rounds in 3 days. During the campaign (5.6) the campaign script runs the rounds.
- `needs session` is a state that waits for the owner: the Add Power row shows a **Sign in** button that opens the website in the card's own tab (the existing session machinery); the website is not read until the owner has signed in, and after 14 days without sign-in it moves on to `replaced`.
- Failure kinds decide the next rung: *403 / robots* → never forced, skip to `needs session` only if the owner has an account and the terms allow automation (as Naukri), else `replaced`; *timeout / network* → retries with a longer wait (120 s) and one at a time; *empty* (no feed, no headlines) → try sitemap and structured data harder, then a **dedicated reader** written by the builder from the site's real pages (with a saved fixture and a test).
- `replaced by` points to a similar website (same topic, same kind of items) chosen by the builder from `scripts/data/site-substitutes.json`; the substitute is added to the same collection and follows the ladder.
- `removed` keeps everything (items, runs, reasons) and is recorded in `scripts/data/site-retired.json`; the generators skip it.

### 5.5 Logs and what the owner sees
- Every read and every ladder step is logged with time, website, kind of result and reason (kv `health-log/<site>.json`, newest first, 200 lines kept) and appears in the existing run logs of the card and in the Add Power row.
- **Add Power rows** show for each website: mode (Daily / Weekly), health state, reason and last read. Filters: "needs attention" (retrying, needs session, replaced, removed).
- A generated **report** (`docs/scraping/health-report.md`, by `scripts/scraping-report.mjs`) lists per collection: sites, read OK, retrying, session, dedicated, replaced, removed, with reasons.

### 5.6 The test campaign (order is fixed)
1. Jobs · portals → 2. Jobs · career pages → 3. Leads → 4. Trending → 5. Country News → 6. Events → 7. Market → 8. Leaders → 9. Companies → 10. Domains.
For each collection: round 1, 2, 3 on separate days using `scripts/test-all-websites.mjs --collection=<name> --parallel=30` (to be added), review the report, repair the failures by the ladder, run the next round. Minimum wall clock: **about 3 days** (rounds on different days) plus the building time for dedicated readers.

### 5.7 Add Power and permissions
A website is read **only while switched on** (global scope or a card's follow), exactly as today. Daily/Weekly never switches anything on by itself. The campaign and `apply-website-tests.mjs` switch on only websites that passed a test round, and only after the owner runs the final step (Cosmic closed, backup of the list first).

### 5.8 Rules the builder must keep
robots.txt first; 1 request / 2 s / host; descriptive user-agent without personal details; nothing behind a login except the app's own signed-in tab for a site where the owner has an account and the terms allow it; no stealth or camofox; no file over 300 lines (cards-collection and All-Scrapping: 120); run `npx vitest run tests/architecture` before any commit; never push without the owner.

## 6. Tests (what "done" means)
**Unit** (`tests/unit/website-scrapers/engine/`): `mode.test.ts` (every pool website has exactly one mode; class table above), `plan.test.ts` (weekly slot, a week with a fake clock, overdue catch-up), `rate.test.ts` (token bucket: never more than 30 starts in any rolling minute, Daily before Weekly), `ladder.test.ts` (every transition in 5.4; 3 rounds on separate days; a success resets to `reading`; `removed` is terminal but revivable), `adaptive.test.ts` (floor of 1 a day for Daily).
**Per-host fairness** (`queue`/`tick`): 5,000 websites of one slow host plus 50 of other hosts: the 50 are all read within their slot while the slow host never holds more than its cap.
**Integration** (`tick` + `service` with a fake clock and fake fetch): 60 Daily + 60 Weekly websites for 8 simulated days: each Daily read ≥ once a day, each Weekly exactly once per week on `weeklyDay`, 30/min never exceeded, a switched-off website never read.
**UI** (`tests/ui/`): Add Power rows show mode and health with the reason; the "needs attention" filter; on/off still works; a removed website shows its history.
**Data** (`tests/unit/all-scrapping.test.ts` style): every substitute id exists in the registry; no retired id is in the pool; the report generator output matches the stored states.
**Live acceptance** (run by the builder, reported to the owner): (1) 30 reads/min measured over 60 minutes with peak memory under 600 MB and no more than 10% network errors; (2) after the 3-day campaign every website has a final state and a reason; (3) the report numbers equal the Add Power numbers.

## 7. Tickets (in order; each ends with typecheck + architecture tests)
- **T1** `engine/mode.ts` + tests (5.1).
- **T2** Weekly plan in `plan.ts` and `weeklyDay` in `scope.json` + tests (5.2).
- **T3** Token bucket replacing `BOOT_PER_TICK`; priorities; **per-host cap** and the GDELT pacing; tests (5.3).
- **T4** `SiteState.ladder`, ladder module and transitions + tests (5.4).
- **T5** Health log (kv `health-log/`) written by every read and ladder step (5.5).
- **T6** Add Power rows: mode, health, reason, filter + UI tests (5.5/5.7).
- **T7** `test-all-websites.mjs` already uses the app's real readers and a per-host cap of 2 (done 2026-11-28); add `--collection` and `--round` (records the round and the day) and `scraping-report.mjs` (5.6).
- **T8** Campaign 1–2: Jobs portals and career pages (rounds 1–3, repairs, report).
- **T9** Campaign 3–7: Leads, Trending, Country News, Events, Market.
- **T10** Campaign 8–10: Leaders, Companies, Domains.
- **T11** Substitutes and retired data files, generators skip retired (5.4).
- **T12** Live acceptance run and the owner's report (section 6).
T1–T3 are independent; T4 needs T1; T5 needs T4; T6 needs T4–T5; T7 can start with T1; T8–T10 need T4–T7.

## 8. Calls I made (please check)
Events and Market are Daily; Country News is Daily at 1 read a day; per-host cap of 2 reads; Weekly day is Sunday; 3 test rounds on separate days; the rate cap is 30 starts a minute with 16 reads at once; "removed" keeps history and can be revived; sessions are used only where the owner has an account and the terms allow automation.

## 9. Left to the builder
File and function names; the exact Add Power layout; which similar website replaces which; how each dedicated reader is written; the order of repairs inside a collection.
