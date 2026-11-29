# Report Centre + Xomni Workspace — design

Status: owner accepted the recommended answers (Q1–Q6) on 2026-11-29 and added: workspace pages must read real app values; Goals progress lives inside Report Centre; the MCP must be smart. Written by Claude; the calls marked **(my call)** are mine.

## Intent
The owner wants one place per card where they see, without asking, what the agents did and found: **Report Centre**. A second place, **Xomni Workspace**, is where an agent (Xomni, Hermes, OpenClaw, Claude Code, AGY — anything on the card MCP) can build useful things on its own.

## Goals
1. Sidebar dropdown **Report Centre** on every card (group in `smart-pages.ts`, so all cards get it): **Xomni Work** (first), **Goals progress**, **Jobs**, **Leads**.
2. **Xomni Work**: per day (today, yesterday, any past day, 90 days + weekly summaries): the plan (7–8 timed tasks) and which are done / missed, scrapes run, caches cleaned, research done, new goals added, morning targets, tokens/turns used.
3. **Goals progress**: the life goal, the 5 stages, how far each is (target vs. value, status, due), goals added or changed, and which Xomni tasks pushed each one.
4. **Jobs**: combined from the Naukri flow and every job scraper, across cards; de-duplicated; best-fit score with the reason; filters; Today posted / Yesterday / Older; pagination (25 per page); compare two jobs side by side. Read only: apply stays in the Naukri flow.
5. **Leads**: same shape for the lead scrapers (freelance, bounties, hackathons, tenders, funding signals).
6. **Xomni Workspace**: second dropdown. Agents create, edit and delete *items* (note, report, newspaper, tool page, data file). Each item can read **live app values** by name. An item may be pinned to a card as its own sidebar row.
7. A smart MCP: agents can read everything above and write the journal and the workspace, with the same tiers as card-control (read, write, act, approve).

## Non-goals / anti-goals
- No agent edits app source from the workspace (that is the Code lane, owner merges).
- No item can reach the network, other cards' private data or secrets. A page that "works" but leaks a key is a failure.
- Report pages never auto-apply, auto-send or auto-delete anything.
- No second copy of jobs/leads data: Report Centre reads the scrapers' own stores.

## Constraints
300-line file ceiling, module boundaries (new `main/report-centre`, `main/workspace`), new IPC groups in a new channels file (channels.ts is full), tokens-only CSS, no new timers outside the timers rule, localStorage only for per-viewer UI state.

## Approaches
A. **Read-only dashboards over existing stores.** Cheap, but "what Xomni did today" does not exist as one record: chats live in browser storage, schedules in main, day brain in files. Dies on the first restart / day change.
B. **One append-only work journal in main + adapters + pages (picked).** Every producer calls `record(event)`; pages read days. History is cheap (JSONL per day), survives restarts, agents can write it over MCP.
C. **Move everything into the card SQLite DB.** Cleanest long term, a big migration and risks the card-state rules. Not now.
Workspace: (1) iframe **sandboxed HTML** with a binding bridge (picked), (2) markdown only (too weak for "amazing" pages), (3) agents write React into the app (unsafe; belongs in the Code lane).

## Design
### Work journal — `src/main/report-centre/`
- `journal.ts`: `recordWork(e)`, `readDay(day)`, `listDays()`; file `~/.cosmic/report/work/YYYY-MM-DD.jsonl`; event `{id, t, cardId, kind, title, detail?, status?, source, taskId?, goalKey?}`. Kinds: `plan`, `task`, `scrape`, `cleanup`, `research`, `goal`, `target`, `note`, `turn`. **(my call)** size cap 2 MB per day, oldest `note`s dropped first; days older than 90 are folded into `week-YYYY-Www.json` summaries.
- Adapters (pure, tested): day-brain drafts → `plan`/`task`; schedule outcomes → `scrape`/`cleanup`; research runs → `research`; morning routine report → `cleanup`; profile stage/goal writes → `goal`/`target`. Agents add their own through MCP.
- Task state: the plan in a day has tasks; `task_done` / `task_missed` events update them (last event wins).
### Goals progress — `goalProgress(values, events)` pure: per stage % = value/target if numeric, else status map (todo 0, doing 50, done 100); headline from `goalFrom`.
### Jobs / Leads — `src/main/report-centre/feeds/`: `jobs.ts`, `leads.ts` read the existing stores, normalise to `{id, title, org, url, source, cardId, postedAt, seenAt, score, why[], tags}`; `rank.ts` scores from profile + resume keywords (reuse Naukri match score when present); `dedupe.ts` by canonical url, then org+title. Query: `{kind, day: today|yesterday|all|YYYY-MM-DD, text, source, minScore, page}`; page size 25. History is the seen-date, kept 90 days.
### Workspace — `src/main/workspace/`
- Items under `~/.cosmic/workspace/<id>/{item.json, index.html|body.md|data.json}`. `item.json`: `{id, kind, title, icon, createdBy, createdAt, pinTo: cardId[] , bindings: string[]}`.
- Pages render in `<iframe sandbox="allow-scripts" srcdoc>` with a CSP `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:`. The page asks the parent through `postMessage({get:'goal.headline'})`; the parent answers only for **allow-listed read-only keys** (goal, stages, today's plan, jobs top N, leads top N, stats totals, card label, date) and pushes updates when they change. So an item shows real values and nothing else. **(my call)**
- Sidebar: a **Xomni Workspace** group; each pinned item is a row; "Open all" page lists items with delete (delete waits for owner OK, like other deletes).
### MCP (card-control tiers)
read: `report_work_day`, `report_work_days`, `report_goals_progress`, `report_jobs`, `report_leads`, `workspace_list`, `workspace_read`, `workspace_bindings`. write: `report_work_log`, `report_task_update`, `workspace_create`, `workspace_update`, `workspace_pin`. approve: `workspace_delete`. Every write validates size and kind and returns the new state.

## Tickets
- R1 Journal + adapters + Report Centre group + **Xomni Work** page + **Goals progress** page.
- R2 Jobs feed, rank, dedupe, page (filters, today/yesterday/history, pagination, compare).
- R3 Leads feed + page.
- R4 Workspace store + sandbox renderer + binding bridge + sidebar group.
- R5 MCP tools for R1–R4 (can land with each stage); AGENTS.md docs.
- R6 Retention (90 days + weekly), tests, architecture baseline, end-to-end check.
Each stage: tests first, typecheck, full suite, local commit. No push without the owner.

## Status (2026-11-29)
- R1 done: journal, Report Centre group on every card (Profile Home too), Xomni Work, Goals progress; MCP `report_work_log`, `report_task_update`, `report_work_day(s)`, `report_goals_progress`.
- R1b done: automatic lines from the day brain (plan + tasks), the morning routine (sync, scan, clean-up plan, trash, backup), research jobs, scrapers (one line per 30 min), and goal/stage/target writes through the card tools.
- R2/R3 done: Best jobs and Leads (24,648 jobs read from the real database in 0.6 s; leads show an honest empty state until `ld-` scrapers have run). MCP `report_jobs`, `report_leads`.
- R4 done: Xomni Workspace with sandboxed pages that read live values; MCP `workspace_*`.
- Not done / next: tasks are only marked done by an agent or by hand over MCP (no UI button on Xomni Work yet); old-day weekly summaries are a line count only; the owner cannot yet create a workspace item by hand in the UI (agents can); no automatic "task done" detection from chats.
