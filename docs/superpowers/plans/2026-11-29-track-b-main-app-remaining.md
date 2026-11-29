# Track B — Main app: fix, finish and verify (ticket plan for Agent B)

Read [the master plan](2026-11-29-master-plan-two-agents.md) first (rules, ownership, definition of done). This track owns everything in `Cosmic-Browser/` **except** `apps/cosmic-jobs/**` (Track A).

Written 2026-11-29. Evidence tags: *(checked)* = I opened the code; *(measured)* = read from the owner's data; *(unverified)* = not checked, verify before acting; *(owner)* = only the owner can do/see it.

## 0. State today (what already works, so you do not redo it)
Built and tested (local commits, nothing pushed): Report Centre (Xomni Work, Goals progress, Best jobs, Leads) · Xomni Workspace (sandboxed pages, MCP `workspace_*`) · Scraper Controller (per-profile switches, grants, learning times, job choices, jobs report) · Knowledge Desk (zero-token gate, learning times, pages, MCP `desk_*`, Keep button) · Orbit Mirror (digest, findings, improvements, pinned last dropdown, MCP `analysis_*`, window events) · GitHub sync (retention rules, sealed logs, per-repo approval, one account per repo) · chat mirror (copy). Module notes: `AGENTS.md` in each `src/main/<module>`. Full suite at last run: **582 files, 4,421 tests**, typecheck clean.

**Nothing has been run inside the real app** (the owner starts it). Treat every "works" below as "tested with fakes" until the Owner checklist (§5) is ticked by the owner.

## 1. Priorities
- **P0 (functional gaps; the feature does not do what the owner asked):** B-02, B-03, B-04.
- **P1 (owner asked for it, partly missing):** B-05 … B-10.
- **P2 (quality, risk, housekeeping):** B-11 … B-18.
- **P3 (owner-only or optional):** B-19.

## 2. Tickets
Sizes: S ≤ ½ day, M ≈ 1 day, L ≈ 2+ days *(estimate)*. Every ticket: tests first, local commit, tick the box, add a Done-log note.

### P0

- [x] **B-00 (S) Is `apps/` isolated from the main app's checks?** *Checked:* the architecture tests walk `SRC_ROOT` and `TESTS_ROOT` only; `vitest.config.ts` includes `tests/**` only; `tsconfig.node.json` / `tsconfig.web.json` include `src/**` and a few named folders. `apps/` is outside all of them ⇒ **no change needed**; Track A is not blocked. *If* a later config change makes `apps/` visible, add the ignore here.

- [x] **B-01 (S) Family prefixes.** Fixed and committed: Company info = `wc-`, Events = `es-` (were `co-`, `ev-`), per `src/shared/system/board-users.ts`. Other prefixes: `jb-` jobs, `ld-` leads, `tr-` trending, `mk-` market, `cn-` country news, `wl-` leaders (all of the last four are "news").

- [x] **B-02 (M) The Scraper Controller switches must make the scrapers run (P0).**
  *Gap (checked):* `scraperControlSet` only saves per-profile settings; the scrapers fetch what the **global** scope allows (`src/main/website-scrapers/scope.ts`, file `scope.json`, `scope.on(id)` used by `scopeOn` in `ipc.ts:77`). So switching "Leads" or "Events info" on today filters data that never arrives.
  *Do:* when a family switch (or a grant) changes, compute the **union of switched-on families across all profiles** and apply it to the global scope with the existing `scope.toggleMany(ids, on)` (keys are `s:<siteId>`, regex `^[a-z0-9-]+$`, max 2,000 ids per call: chunk it). Switch a site off only when **no** profile needs it. Never touch sites the owner switched on by hand in the Scraping page (record which sites the controller switched on in `~/.cosmic/scraper-control/owned-sites.json` and only switch those off). Roll out in batches (default 50 sites per tick) so a family of 1,900 sites does not start at once; the scrapers' own per-minute cap (30) still applies.
  *Needs:* a handle from `main/website-scrapers` to the scope (`scope` is created inside `registerWebsiteScrapersIpc`: export a small `scraperScope()` accessor, not the internals). The site ids per family come from `siteIdList()` / `familyOf` in `main/scraper-control`.
  *Accept (tests):* (a) switching Leads on turns on exactly the `ld-*` sites known to the registry; (b) two profiles both on, one switches off ⇒ sites stay on; both off ⇒ the controller's sites go off, hand-switched sites stay on; (c) batches: first tick enables ≤ 50; (d) an id that fails the regex is skipped, never throws; (e) with the scrapers paused (`scope.pause`) nothing is lost when resumed.
  *Files:* `src/main/scraper-control/apply-scope.ts` (new), `index.ts`, `src/main/website-scrapers/ipc.ts` (accessor only), tests.
  *Owner checklist:* switch Leads on, wait 10 min, the Leads page counts "sites ran" go up.

- [x] **B-03 (M) Never-run job sites, duplicate portals, scope keys (P0).**
  *Gap (checked/measured):* 1,444 job sites run; about 460–480 more exist and never ran; 4 portals are stored twice (`arbeitnow`, `himalayas`, `internshala`, `jobicy` and their `jb-` copies).
  *Do:* (1) On Scraper Controller → Jobs scrapers add a switch **"Also read the other job sites (≈480)"**, off by default, using B-02's batches; show how many are on. (2) De-duplicate the 4 portals at the **source**: keep one id per portal in the scope (prefer the custom portal reader) and stop the other; the feed de-duplication stays as a safety net. (3) **Verify** (unverified claim from a review): `scraping-handlers.ts` `KEY = /^(g:\d{2}|d:\d{3}|[sr]:…)$/` and `scope.ts` `RULE_KEY` accept only 3-digit domain keys while job/leader domains are numbered ≥ 1000 (`board-users.ts` bases 3000…8000; people from 1000). If confirmed, widen to `\d{2,5}` for `d:` and add a test that `d:3000` is accepted; sites use `s:` keys which already work.
  *Accept:* tests for the switch (never-run ids only), the portal de-dup (each portal id appears once in the scope), and the key regex (`d:3000`, `d:1000` accepted; `d:12abc` rejected).

- [x] **B-04 (M) MCP tools for what the owner can switch (P0).** *Done (Claude): see Done log.*
  *Gap (checked):* no MCP tool exists for the Scraper Controller, job choices, GitHub sync or cleaning (`grep` of `src/main/card-control/tools` finds none). The owner wants any connected agent to be able to run the analysis, cleaning and security scan, and to read/add the knowledge.
  *Do:* new `src/main/card-control/tools/scraper.ts` (+ register in `build.ts`, + `AGENTS.md` line): `scraper_control_get` (read), `scraper_control_set` (write: families, learning times; **a family switch is `write`; granting another profile's scrapers is `approve` tier**), `job_prefs_get` / `job_prefs_set` (read / write, same validation as `applyPatch`), `sync_status` (read: settings, last reports, outbox count), `sync_run` (act: runs the daily sync now; only if the owner enabled it), `sync_settings` (**approve** tier: enabling the sync, approving a repo, changing an account), `cleaning_run` is the same as `sync_run` (document it), `security_scan` already exists in `tools/security.ts` (mention it in the descriptions). Every tool returns only data, never tokens.
  *Accept:* tier tests (like `tests/unit/card-control/tools.test.ts` "puts exactly the deleting/promoting tools behind approval": add the new `approve` tools to the expected list), validation tests, the card-pack list in `card-sessions.test.ts` updated, a test that `sync_settings` queues an approval and does not change settings until approved.

### P1

- [x] **B-05 (M) Learning for every profile, with a real budget.**
  *Gap (checked):* the daily token budget is stored and shown (`ProfileControl.learning.tokenBudget`) but nothing spends tokens (the gate is rules only), so the number means nothing; the shortlist step by an agent does not exist; GitHub sync's `related()` judges with the **owner's** choices only.
  *Do:* (1) Optional agent step in `DeskLearner`: after the rule gate, the top N (≤ 15) `news`/`important` candidates are sent in **one** agent call that returns, for each, a one-line "why it matters to the goals" and may upgrade/downgrade kind; count approximate tokens (chars/4) against `tokenBudget`; stop when used; default **off** (switch on the Control page). (2) A visible "tokens used today" line next to the budget. (3) `related()` in `registerGithubSync` picks the **profile that owns the data** when a per-profile split exists; until then document that the sync is owner-only. *Accept:* tests with a fake agent: budget stops the call; invalid JSON keeps rule results; off ⇒ zero calls.

- [x] **B-06 (M) Smart cleaning of chats and research (owner's rule: keep important, summarise, never lose).**
  *Gap:* chats are mirrored (copy) but nothing summarises or archives them; deep research is only pushed as raw sealed day files.
  *Do:* a daily step (after the Mirror) that, for mirrored chats **older than 14 days** and research jobs older than 14 days, asks one agent call per card for a ≤ 600-char summary + a list of "important facts" (each with the chat/message address `cosmic://chat/<card>/<msg>`), and writes them to the Knowledge Desk (kind `important`, source `chat-summary`) and into the next sealed private-logs file. **Nothing is deleted from the app's chat list** (owner's rule: history is kept). *Accept:* tests with a fake agent: only old chats are summarised; each important fact keeps its address; running twice does not duplicate (desk dedupe); no delete call exists in the code path.

- [x] **B-07 (M) Mirror: collect the events the owner listed.**
  *Gap (unverified, verify first):* the owner wants every card's minimise/maximise, double-clicks, scraper searches/runs, and any agent question logged with real time and trigger. Today: clicks/keys/open/close/dblclick exist; window events are logged only for windows that exist when the app starts and new ones (`watchWindowEvents`); scraper runs reach the journal only as a 30-minute summary; agent MCP calls go to the project log (`log.project(…, 'a2a', …)`), not the activity store; schedule runs are not logged.
  *Do:* (1) write a `docs/…/event-coverage.md` table of what is recorded where (verify by reading `card-activity/store.ts`, `capture.ts`, `agent-log.ts`); (2) add the missing kinds as activity events with `source.layer` = `agent`/`main`: MCP calls (caller name, tool, outcome, duration), scraper search/run triggers (family, site count), schedule runs (id, outcome); (3) make `buildDigest` count them under `agents` and `triggers`. Typed text is **never** recorded. *Accept:* store tests for each new kind; a digest test showing which agent did what at which hour.

- [x] **B-08 (S) Morning schedule steps visible on Xomni Work.**
  *Gap:* the owner wants each agent's morning schedule to include, as timed steps, the analysis of yesterday, the push and the cleaning. Today they run on their own and log a line after the fact.
  *Do:* when the day brain drafts a plan (and when no day brain is on, on the first Xomni Work open of the day), add three **system tasks** with their real times (`learning` times from the controller, Mirror time, sync time) as `task` journal events with status `open`; each job marks its task `done`/`missed` when it finishes. *Accept:* test: the day has the system tasks; a finished sync marks its task done; a skipped one (hardware guard) stays open and is reported as missed after its window.

- [x] **B-09 (S) Xomni Work: mark tasks yourself.**
  *Gap (checked):* tasks are marked done/missed only through MCP (`report_task_update`); the page has no buttons.
  *Do:* a small status select per task on the Xomni Work page (open / done / missed), calling a new IPC `reportTaskUpdate` that writes the same journal event with `source: 'owner'`; also show the goal link if `goalKey` is set. *Accept:* UI test: changing the select calls the IPC and the row shows the new status after reload.

- [ ] **B-10 (M) Day brain: automatic re-plan and cancel; first real code-lane run.**
  *Gap (from the earlier plan, "Still open"):* at 12:00/15:00/18:00 only reminders exist; no automatic re-plan when something important changed; the code lane has only run with fake agents.
  *Do:* (1) at each review time, if a `critical` desk item arrived since the last plan, or ≥ 2 tasks are `missed`, draft a **proposed** re-plan (never applied by itself) and show it in the sidebar approvals; (2) a "cancel today's plan" button that marks open tasks `missed` with a note. (3) **Owner checklist:** one supervised code-lane ticket (the owner watches; the agent edits only its worktree). *Accept:* tests for (1) with a fake clock; (2) status change; no schedule is created without a click.

### P2

- [ ] **B-11 (S) Workspace: owner can create and edit by hand; a "Today newspaper" starter.**
  *Gap (checked):* only agents create items; the owner can pin and delete. *Do:* "New item" (title, kind, a Markdown body, Save) on the Workspace page, and an optional built-in starter that creates a newspaper item bound to `desk`/`jobs`/`goal` values (`data-bind="jobs.top"` …). *Accept:* UI tests; the created item passes `cleanItem`; the frame still has the same CSP.

- [ ] **B-12 (M) MCP: create a project card; UI: edit the life goal.** *Gap:* read/update/delete project cards exist, creating does not; the life goal can be set by MCP only. *Do:* `create_profile_project` (write; same validation as the Create-card UI) and a "Life goal" edit box on Goals progress that writes `GOAL_HEADLINE`/`GOAL_LINES` through the people store. *Accept:* tool test (name/type validated, scope enforced, appears in `list_profile_projects`); UI test (save sends both keys; empty = reset).

- [ ] **B-13 (S) Observation placement.** *Unverified:* a review said `CompanyObservabilityView.tsx` (233 lines, used by `AppViewRouter.tsx`) shows mock rows. I found no `mock/sample/demo` markers: **read the file's data source first**; if it shows invented rows, replace them with real data (the sync report line, the Mirror finding count, hub counts) or an honest empty state. Show the daily sync/cleaning report (`SyncReportLine`) on the Profile Home morning banner and the Workspace strip (done) **and** this view. *Accept:* a test that the view renders only data from its hooks.

- [ ] **B-14 (M) Security review of the new surfaces.** Checklist: (1) Workspace frame: `sandbox="allow-scripts"` only, CSP (`default-src 'none'; … form-action 'none'; base-uri 'none'`), only `BINDINGS` answered, postMessage `source` checked — try to break it with an HTML item that tries `fetch`, `window.parent.localStorage`, `top.location`, a `<form>` post, an `<img src=http://…>`; (2) `GitHubFiles`: path allow-list, no token in URL/log, repo-name regex; (3) MCP tiers on every new tool (writes that change owner data = write, anything that changes what leaves the laptop = approve); (4) public repo content has no cosmic:// chat answers and no key/token patterns (add a scanner test with `redact`/`prepare` from `main/data-vault/guard`); (5) `removeHistory` opens a write connection to the scrapers' database: confirm `busy_timeout` and that it only deletes `history/%`. *Accept:* the attempts above are tests that fail to escape; the scanner test finds a planted `ghp_`/`nvapi-`/`AKIA…` string and blocks the push.

- [ ] **B-15 (M) Performance.** *Measured/unverified:* `buildFeed` reads every `items/*` document (about 1,500 lists) and de-duplicates ~25,000 jobs every 5 minutes on the main process; the Mirror reads a day of events from every card; `readHistory` reads ~29 MB. *Do:* measure each on the real data with a throwaway script (copy the pattern in the earlier real-feed check, read-only), record ms and MB in the Done log; move the heavy ones off the main thread (`worker_threads`) or cache incrementally (only re-read lists whose `fetchedAt` changed) if any takes > 300 ms. *Accept:* a test for the incremental cache (unchanged list ⇒ not re-parsed).

- [ ] **B-16 (S) Flaky test.** `tests/unit/all-scrapping.test.ts` failed once under full-suite load and passed alone and on rerun. Find the shared state or timeout (it reads the generated tree) and make it deterministic. *Accept:* 10 consecutive full runs pass.

- [ ] **B-17 (S) Settings and data housekeeping.** Retention of the new stores: journal 90 days (done), desk (kept for all time by design), mirror analyses (60 days → fold to a one-line summary), github-sync reports (60, done), `~/.cosmic/chats` (per card, overwritten), outbox (cleared after verify). Add a "Where my data is" list to Settings (paths and sizes) so the owner can see everything the app writes under `~/.cosmic`. *Accept:* a test that the list matches the folders created by the modules.

- [ ] **B-18 (S) Docs and memory.** Update every module's `AGENTS.md` for changes made here; keep `docs/superpowers/specs/2026-11-29-scraper-control-learning-and-analysis-requirements.md` §12 progress current; update the owner's memory file `scraper-control-desk-mirror-sync.md` when a ticket changes what is live. *Accept:* each ticket's Done log names the doc lines changed.

### P3 (owner-only or optional)

- [ ] **B-19 Owner-only / hardware (do not attempt as code):** (a) the Hermes "auto-minimise on sidebar click" problem is **unconfirmed fixed** (KDE Wayland guard has no log entries) — the owner reproduces it with the logs from B-07; (b) the NVIDIA GPU still fails to initialise (driver 580 / GSP) — a BIOS and cold-boot job; (c) Hermes and OpenClaw cannot be limited to read-only tools from the command line (only Claude Code and AGY can) — note in the UI, no code fix; (d) MCP `ui://` app panels — skipped by decision; (e) enabling `J15` Naukri adapter in Track A — the owner's call.

## 3. Dependency graph
```
B-02 → B-03 (batches)     B-02 → B-04 (set tools call the same apply)
B-07 → B-08 (event kinds, system tasks)     B-05 and B-06 are independent
B-14 reviews everything built by B-02…B-13: do it last among P2
```

## 4. Changes Track A may want (Agent B appends when it changes copied code)
- (none yet) — Track A copied `src/shared/job-filter.ts`, `job-roles.ts`, `report-feed.ts`, `main/report-centre/feeds.ts`, `main/scraper-control/report.ts`; if B changes them, write the commit and the reason here.

## 5. Owner checklist (the owner runs these in the real app)
Start: `cd ~/Desktop/Orbit-Dashboards/Cosmic-Browser && npm run build && npm run start`.
1. **Sidebar** (any card): groups in this order: Start · Smart AI · Report Centre · Knowledge Desk · Scraper Controller · Xomni Workspace · Toolbox · Keys & access · Logs; and **Orbit Mirror last, pinned under the Toolbox**.
2. **Chat modes:** Chat / Goals / System switch sits above "+ New chat".
3. **Scraper Controller → Control:** switch Leads on; after ≈ 10 minutes the Leads page counts "sites ran" rise (needs B-02).
4. **Jobs scrapers:** pick roles and years 0–1; Best jobs shows the "hidden by your choices" line; the report table shows today's row.
5. **Knowledge Desk → Today news:** press "Learn now"; items appear with "Why kept"; Keep a chat answer and find it in Important info.
6. **Orbit Mirror → Today analysis:** press "Analyse now"; findings with times appear; mark one improvement done; run again: it is not suggested again.
7. **GitHub & cleaning:** (data vault set up first) press "Run now": the private logs appear sealed in `yamiclaws/cosmic-private-logs`; research in `yamilogic/cosmic-research`. The page shows the report. Nothing local is deleted unless a file was verified.
8. **Workspace:** ask an agent (MCP) to create a newspaper; its row appears in the sidebar; the page shows live values.

## Done log (Agent B appends)
- **B-02 done.** `main/scraper-control/apply-scope.ts` (pure `planScope` + `runScopePlan`), `useScraperScope` in `scraper-control/index.ts`, `toggleMany` accessor in `website-scrapers/ipc.ts`, wired in `collections/scraping-wire.ts`; the family pages show "N sites can be read · M switched on". Facts found while building it (checked on `websites.json`): readable (status pending/custom) sites are **leads 30, events 112, companies 745, jobs 1,925, news ≈18,400**; the rest are link-only (`tool`). So the controller auto-switches only leads, events and companies (rolling out 50 per call, a 10-minute check continues); **news and jobs are not auto-switched** (thousands of sites): jobs get the B-03 switch, news stays under the Scraping page. Only sites the controller switched on (`~/.cosmic/scraper-control/owned-sites.json`) are ever switched off. Tests: `tests/unit/scraper-scope.test.ts` (8), UI test extended.
- **B-02 done.** `main/scraper-control/apply-scope.ts` (pure `planScope` + `runScopePlan`), `useScraperScope` wired from `collections/scraping-wire.ts` through a new `toggleMany` accessor on `registerWebsiteScrapersIpc`; a family switch now applies at once and a 10-minute check rolls the rest out 50 at a time. Facts found: the registry has 27,822 sites; readable (status pending/custom) per family: jobs 1,925 (481 never ran ✓), companies 745, events 112, leads 30 (the rest are link-only `tool` sites), news ≈18,400. So only **leads, events, companies** are auto-switched; **news (≈18,400) and jobs (1,925) are not** (jobs: B-03 switch). Only sites the controller switched on are ever switched off (`~/.cosmic/scraper-control/owned-sites.json`). Tests: `tests/unit/scraper-scope.test.ts`, UI line in `tests/ui/scraper-control.test.tsx`. Owner check: switch Leads on, wait ~10 min, Scraping page shows the 30 readable `ld-` sites on.
- B-00 verified no change needed; B-01 fixed (commit "Company info and Events info match the real site prefixes").

- **B-04 done.** `src/main/card-control/tools/scraper.ts`: `scraper_control_get`/`set`, `job_prefs_get`/`set`, `sync_status`/`run` (read/write/act) and `scraper_control_grant`, `sync_settings` (approve: queued for the owner, nothing changes until approved). Wired in `card-control/wire.ts`; `syncViewOf` in `github-sync/index.ts` is shared by the page and the MCP. Tests: `tests/unit/card-control/scraper-tools.test.ts` (7), approve list in `tools.test.ts`. The new tools are not `cardPack`, so `card-sessions.test.ts` is unchanged. Not checked live: an agent calling them through the running MCP.

- **B-03 verified done (Claude).** Built by the other agent, checked here: `moreJobSites` switch (planScope enables only never-run ids, 50 at a time; UI `sc-more-jobs`), `dedupePortals` (keeps the custom reader, switches off `jb-arbeitnow/himalayas/internshala/jobicy`, once), and `d:\d{3,5}` in `scraping-handlers.ts` and `website-scrapers/scope.ts` with a test for `d:3000`, `d:1000`, `d:012`. `tests/unit/scraper-scope.test.ts` + `tests/ui/scraper-control.test.tsx`: 16 pass. Not checked live: that the ~480 never-run sites really read (needs the app and the switch on).

- **B-05 done (Claude).** `knowledge-desk/agent-step.ts` + `learn.ts`: optional agent step (switch `learning.agent`, default off; checkbox on the Control page), one call for the best 15, chars/4 token count per profile per day against `tokenBudget`, invalid reply / error keep the rules, off = zero calls; the page shows how the last learning went (`sc-tokens`). Wired with `askAgentEngine` (the Mirror's engine). `related()` stays owner-only (documented in `github-sync/AGENTS.md`). Tests: `desk-agent-step.test.ts` (6), unit + UI additions. Not checked live: a real agent call and its token use.

- **B-06 done (Claude).** New `src/main/chat-summary/` (`ChatSummariser`, `registerChatSummary`, AGENTS.md): chats older than 14 days (copies in `~/.cosmic/chats`) and research jobs older than 14 days → one agent call each (≤ 6 a day) → Desk `important` items with `cosmic://chat/<card>/<conv>/<msg>` addresses; run twice = nothing twice; a bad reply retries next day; no delete code (tested by reading the source). Wired in `laptop/index.ts` with the Mirror's engine. Not checked live: a real agent reply, and that the chat copies exist (they appear once the app runs and a chat changes; `~/.cosmic/chats` did not exist yet).

- **B-07 done (Claude).** Checked first on the real logs: the digest named agents `agent`/`Q`/`from` (the first word of the text) and MCP calls never reached the activity store. Now: `card-activity/system-events.ts` (`logAgentCall`, `logTrigger`), MCP audit → agent events (caller, tool, tier, outcome; no argument values), scraper Read now / run → trigger events, schedule fires counted; `buildDigest` adds `agents` by real name (`ask-xomni` for card chat), `agentActs` (who, what, n, hours, errors) and `triggers`. Table of what is recorded: `docs/superpowers/specs/2026-11-29-event-coverage.md`. Tests: `tests/unit/system-events.test.ts`. Not done: duration of an MCP call, per-site automatic scraper run events.

- **B-09 done (Claude).** `report-centre/tasks.ts` `markTask` (same journal line as the MCP tool, `source: 'owner'`), IPC `report:task-update` (`ReportTaskUpdate`, preload `reportTaskUpdate`), a status select per task on Xomni Work (`rw-status-<id>`), the goal key shown, `TaskRow.goalKey` carried by the rollup. Tests: unit (`report-centre.test.ts`) and UI (`report-centre.test.tsx`). Not checked live.

- **B-08 done (Claude).** `report-centre/system-tasks.ts` (`SystemTasks`, `registerSystemTasks`, wired in `laptop/index.ts`, checked every 5 min): each day gets open tasks `sys-learning-<HH:MM>`, `sys-mirror-<HH:MM>`, `sys-sync-<HH:MM>` (only when the sync is on) and `sys-summary-23:50` with their real times; a task turns `done` when that job wrote its own journal line after its time (sources `knowledge-desk`, `mirror`, `github-sync`, `chat-summary`), `missed` two hours after its time without one; a mark by the owner or an agent is never overwritten. Nothing was wired into the jobs themselves. Tests: `tests/unit/system-tasks.test.ts` (4). Not checked live. Note: a laptop-guard skip leaves the task open, then missed.

- **B-15 partly done (Claude), measured on the real 24,723 jobs / 52 MB database (read-only script):** `buildFeed('jobs')` 250–575 ms (every 5 min, main thread; 126 MB heap), `buildFeed('leads')` 32 ms, `queryFeed` page 29–57 ms. **`applyPrefs` (the owner's personal filter, run on every Best jobs request) took 3,222 ms** and froze the main process: the cause was `roleOf` rebuilding the role list's cache key for every title. Fixed in `shared/job-filter.ts`: roles prepared once per list (WeakMap by array), longest role first, token set per title, `hay` only built when there are skip words, and `applyPrefsCached` (same feed + same choices = same result object) used by `runFeed`: now 333 ms the first time, ~0 ms for the next pages. Tests: `job-filter.test.ts` (same answers, cache identity). **Still open:** the incremental `buildFeed` cache (only re-read lists whose `fetchedAt` changed; 250–575 ms every 5 min is tolerable but not good), and measuring the Mirror's day read and `readHistory` (~29 MB).

- **B-16 mitigated (Claude), not fully accepted.** Cause: the file's tests walk the whole generated folder tree (each ~0.7–1.1 s alone) and hit the 15 s default timeout when the full suite runs in parallel. `vi.setConfig({ testTimeout: 90_000 })` added to `tests/unit/all-scrapping.test.ts`; it passes alone and 3 times under 8 workers with two other heavy files. The acceptance (10 consecutive FULL runs, about 3 minutes each) was not run; one full run is in the next entry.
