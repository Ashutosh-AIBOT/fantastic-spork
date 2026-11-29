# Cosmic Jobs — standalone Jobs Scraper app: plan (for the owner to read before it is built)

Status: **PLAN. Nothing is built.** Written 2026-11-29. Numbers marked *(measured)* come from this laptop's own scraper records; the rest are my estimates and are marked *(estimate)*.

## 1. What it is
A separate, light application that does one thing: find the jobs that fit a person, from 1,400+ websites, and show them as good-looking cards. It is a copy of what this app already does for jobs (scraping, merging, personal filter, best-fit score), without the rest of Cosmic.

## 2. What it does for you
- Reads job websites politely (slow, robots.txt respected, no bypass), in the background.
- Removes duplicates (the same job on several sites is one card).
- Applies **your choices**: roles (from your roles list, AI / Generative AI first), years of experience (default 0–1), places, remote, words to skip. Jobs that ask for more years or are Senior/Lead are hidden, with a count of how many and why; jobs that do not say are shown with an "experience not stated" mark.
- Scores the rest against you. **Step 1 is rules (free); step 2 is NVIDIA NIM** (your API key) on the short list only: "does this fit me, in one line" and a 2-line summary.
- Shows **cards**: title, company, place, pay, fit score with the reason, posted time, source, Apply (opens the job's own page). Tabs: Today, Yesterday, All; search, filters, pagination, compare two jobs. It never applies for you.

## 3. Facts from this laptop (measured)
| Fact | Value |
|---|---|
| Job websites that run | **1,444** (`jb-*`) plus 8 custom portals; about 460–480 more exist but have never run |
| First full pass (Nov 28) | **68 minutes** from the first to the last site; 0 failures; 48,363 jobs read |
| A normal day after that | 504–2,000 site reads, ~59,000 jobs read, ~16,000 new, ~6 failures, 2.6 s per site |
| Distinct jobs stored | ~24,648 (after removing duplicates), database 52 MB |
| Code that is plain Node (no Electron) | **105 TypeScript files**, **0 imports of Electron** in the job engine, the site readers and the shared scraper kit |
| Needs a browser session | Naukri only (reads in your signed-in tab) |
**How long overall:** one full pass of all 1,444 sites ≈ **70 minutes** at the current polite speed (about 30 reads a minute, parallel across different websites). After that, each site is re-read on its own schedule, so new jobs appear through the day. Adding the ~480 never-run sites would make a full pass ≈ **90 minutes** *(estimate)*.

## 4. Approaches
| | A. Electron app again | **B. Local Node app + web dashboard (recommended)** | C. Rewrite in another stack |
|---|---|---|---|
| How | Copy the Electron shell and UI | A Node 22 program: scrapers + SQLite + a small local web server; the dashboard opens in your browser (`http://localhost:…`) | Python/Go |
| Reuse | Everything, but also its weight (Electron ≈ 300 MB RAM, its build) | **All 105 pure-Node files as they are**; filter and feed code are already plain functions | None |
| Weight | Heavy | **Light: one process, no window manager problems** | Light |
| Start | `npm run build && npm run start` | `npm start` (and optionally as a background service) | — |
| Naukri (signed-in) | Works | Phase 2, optional (a headless browser adapter) | — |
**Pick: B.** It keeps all the code that already works, removes the Electron weight, and the dashboard is just a web page (cards look better and are easier to build). You can still wrap it in Electron later if you want a window.

## 5. Design (B)
- **Folders:** `cosmic-jobs/` with `engine/` (copied job engine + site readers + shared kit, unchanged), `core/` (filter, roles list, merge, scoring: copied from `shared/job-filter.ts`, `job-roles.ts`, `report-feed.ts`), `nim/` (NVIDIA client), `server/` (API + static), `web/` (React + Vite dashboard), `data/` (SQLite, ignored by git).
- **Data:** one SQLite file using the same `kv` shape the scrapers already use, so the **existing 52 MB database can be imported once** and the first screen is not empty. Preferences in `data/preferences.json`.
- **Scheduling:** the same adaptive scheduler as today (per-site timing, host caps, 30/min). A "Run a full pass now" button.
- **Dashboard pages:** Jobs (cards), My choices (roles, years, places), Scrapers (sites ran / failed / never ran, the daily report: sites, jobs read, new, matching, seconds per site), Settings (NVIDIA key, schedule).
- **Security:** the NVIDIA key is entered once in Settings and stored encrypted with a key kept in the OS keychain (fallback: a `0600` file outside the project); never in the repo, never in logs, never sent anywhere except `integrate.api.nvidia.com`. The server listens on `127.0.0.1` only. Scraped text is data, never instructions to the model.

## 6. NVIDIA NIM use (cost control)
1. Rules first (free): role, years, seniority, place, skip words → typically 24,000 jobs → a few hundred.
2. Only the short list goes to NIM, **in batches of ≤ 20 jobs per call**, one JSON answer (`score 0-100`, `why`, `one-line summary`).
3. Every answer is **cached by the job's hash**, so a job is never scored twice; a **daily token cap** is shown and enforced; at the cap the app keeps working with rule scores only.
4. If the key is missing or NIM is down, nothing breaks: the cards show the rule score.
*(estimate)* ~300 short-list jobs a day → about 15 calls a day.

## 7. Build order (each step tested and committed alone)
1. Copy the engine and readers; run one site and one full pass from the command line; print the report (sites ran, failed, jobs read, new, seconds).
2. Core: de-duplicate, personal filter, roles list, hidden-by-reason counts; import the existing database.
3. Server + dashboard: cards, tabs, search, filters, pagination, compare, report page.
4. NIM scoring with cache and token cap.
5. Optional: run as a background service; Naukri adapter (headless browser); export.
Time *(estimate)*: steps 1–3 are the bulk of the work; step 4 is small.

## 8. What I need from you before building
1. **Approach B** (local Node app + web dashboard) — yes?
2. Name: **Cosmic Jobs** — or another?
3. Keep the signed-in **Naukri** reading out of version 1 (phase 2) — yes?
4. Where should the folder live: **a new folder next to Cosmic-Browser** (`~/Desktop/Orbit-Dashboards/Cosmic-Jobs`) — yes?
5. The NVIDIA key: you will enter it in the app's Settings yourself (I will never ask for it in chat) — yes?
