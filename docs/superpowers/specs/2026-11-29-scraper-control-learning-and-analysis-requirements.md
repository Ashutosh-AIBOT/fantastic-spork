# Scraper Control, Learning, Jobs, Analysis and GitHub logs — requirements prompt

Status: **APPROVED v3 (2026-11-29): the owner answered "yes to all" to questions 1–17 and asked for everything to be completed.** Section 12 is the work plan. Nothing in this file is built. Written 2026-11-29 from the owner's last message. Where I added something the owner did not say, it is marked **(my proposal)**. Where two of the owner's wishes pull against each other, it is marked **⚠ CONFLICT** and listed again in section 9.

Facts measured today on this laptop (read-only): 1,444 job websites are scraped (`jb-*`); the scraper database holds about 24,648 distinct jobs (after removing duplicates); 419 were posted today and 222 yesterday; the database is 52 MB; roles-list.txt has 124 lines in several groups (AI / GenAI first, then ML / Data Science, Full-Stack, Backend / Python, and more).

---

## 0. The goal in one paragraph

The app already scrapes a lot (domains, jobs, leads, companies, events, world leaders, news). Today that data sits in the scraper database and the agent does not use it unless asked. The owner wants: (A) one **Scraper Controller** in every card's sidebar where each profile switches on only the scrapers that help its own goals; (B) a **knowledge area** (Important info, Critical learning, Today news, with history by day) that the scrapers feed automatically and that every agent on the MCP can read and add to; (C) agents that **read this knowledge by themselves** when they answer; (D) a **jobs filter** that is personal (role + years of experience) and a plan to copy it into a **separate Jobs-scraper app**; (E) a **Profile Improvements agent** that studies the day's logs and suggests improvements, with a **Today analysis** page and history; (F) **daily GitHub pushes** of logs and scraped data with clear rules for what is encrypted, what is public, and what is deleted.

---

## 1. Scraper Controller (sidebar dropdown, every card)

### 1.1 Where and what
- A dropdown in every card's sidebar named **Scraper Controller** (same style as Report Centre / Toolbox). Rows inside, in this order:
  1. **Control** (first page, the master page, 1.2)
  2. **Jobs scrapers**
  3. **Company info**
  4. **Events info**
  5. **(my proposal)** Leads, Domains and World news, so every scraping family has its own row. The owner said "multiple buttons", so the list can grow.
- Each row opens one page about that family: which sources exist, which are on, last read, items found today, errors, and a switch.

### 1.2 Control page (the "one button" page)
- One master switch per family and per source group, e.g. "Jobs: ON", "Company info: OFF".
- For the person who owns the card, each switch means: *"the agents of this profile may read, filter and keep information from this scraper family."*
- It shows, in words, **what happens when I switch it on**: which sources start, how often, how much disk, how many tokens the agent will use to learn, where the results appear (Today news / Important info / Jobs).
- Switches are **per profile** (a person with a different goal turns on different scrapers). Default for every profile: all OFF except what the profile's goals ask for **(my proposal)**.
- Goal link: the page shows the profile's goals (from Goals progress) and recommends which families help them, e.g. goal "Stage 1: $5,000/mo runway" → Jobs, Freelance leads, Funding signals. The owner decides; nothing is turned on by itself.

### 1.3 Access between profiles
- A profile can be **allowed to read another profile's scrapers** (for example, the owner's profile reads what the "WorldEScrapers" / domain-scraper profile collected). The owner grants this on the Control page, one tick per source profile.
- If the grant is on, the reading profile's agent may **check, filter and keep** only what is relevant to **its own goals**, and add it to its own knowledge. If the grant is off, nothing crosses.
- The grant is recorded (who, when) and can be switched off at any time; switching it off stops new items but does not delete what was kept.

---

## 2. Knowledge area (sidebar dropdown, every card)

### 2.1 Pages
A dropdown, at the **top** of the Smart AI side or next to Report Centre **(my proposal: name it "Knowledge Desk")**, with these pages:
1. **Today news** — what the scrapers brought today that matters to this profile. Date picker; Today / Yesterday / older days.
2. **Important info** — kept facts that matter to the profile's field (kept for all time, with the time they were added).
3. **Critical learning** — things the agent learned that change how it should act (e.g. a rule, a scam pattern, a changed deadline).
4. **History** — day by day: what was added to this profile that day, from which scraper or agent, and why it was judged important.

Every item shows: title, one-paragraph summary, source link, **date and time added**, who added it (scraper name or agent name), and the reason it was kept.

### 2.2 What gets added (the importance gate)
- A scraped item is added **only if it is relevant and important** for the profile's goals and field; otherwise it is not added. The decision and its reason are stored with the item.
- Order of decision (cheap to expensive) **(my proposal)**: (1) rules on keywords/fields of the profile; (2) a small model score; (3) an agent reading only the shortlist. This keeps tokens low.
- A question the owner asks can also create knowledge: if the agent judges the answer important and the owner liked it or accepted it, it is added with source "chat".
- Nothing is added twice (same link or same content = one item, last seen updated).

### 2.3 Learning times
- The agent does not learn continuously. There are **4–5 fixed learning times a day** (default **(my proposal)**: 07:30, 11:30, 15:30, 19:30, 22:30; the owner can change them).
- At a learning time the agent processes everything collected since the last one, applies the importance gate, writes the items to the knowledge pages, and logs one line to Xomni Work ("Learning 15:30: read 212 items, kept 9").
- It respects the hardware guard (no learning while the laptop is on battery or busy) and a daily token budget **(my proposal: a visible budget on the Control page)**.

### 2.4 MCP access
- Any agent connected over the card MCP can **read** these pages and **add** an item (title, summary, link, kind, reason). Tools: `knowledge_today`, `knowledge_important`, `knowledge_critical`, `knowledge_history(day)`, `knowledge_add`.
- Writes by an agent are marked with the agent's name and go through the same duplicate check. An agent cannot delete (deleting needs the owner's approval, like everything else).

---

## 3. Agents read the knowledge by themselves (answer quality)

- When the owner asks a question, the agent first looks in this profile's Important info, Critical learning and Today news (and the Jobs/Leads feeds when the question is about work), adds the few relevant items to its context, and **says which items it used** ("used: 3 items from Today news, 1 from Important info").
- It does not paste the whole database: top few items only, within a token cap.
- If nothing relevant is found it says so and answers from its own knowledge, clearly marked.

---

## 4. Task 2 — Jobs: counts, personal filter, and a separate Jobs app

### 4.1 First: measure and report (before any change)
Produce a short report **in the app and in chat**:
- how many job websites are scraped, how many succeeded in the last full pass, how many failed and why;
- how many jobs are read per day, how many are **new** per day (not seen before), how many remain after removing duplicates;
- how long a full pass takes (start to end) and how long one site takes on average; at the current polite limit of about 30 reads a minute, 1,444 sites cannot take less than roughly 50 minutes **(my estimate; to be measured)**;
- how many of the new jobs match the owner's filter (4.2), per day, for 7 days.

### 4.2 Personal filter (not fixed for everyone)
- Each profile has a **Job preferences** form (inside Scraper Controller → Jobs scrapers): which **roles** (checkbox groups built from `roles-list.txt`: AI / GenAI first, ML / Data Science, Full-Stack, Backend / Python, …), **years of experience** (min–max, e.g. 0–1), country/city, remote, and words to skip.
- The owner's own default: roles from `roles-list.txt` in its priority order, **0–1 years of experience**.
- Matching rules: the role words must appear in the title; the experience range written in the job must fit; jobs that clearly ask for more years are hidden (not deleted); jobs with no stated experience are **shown with a mark "experience not stated"** **(my proposal)** instead of silently dropped.
- Result: the **Best jobs** page (already built) shows only relevant jobs for that profile, with the score reason, today / yesterday / date, pagination, and the "Apply" link. The app never applies by itself unless the owner has turned that on in the Naukri flow.
- Another person who logs in sets their own roles and years and sees their own list.

### 4.3 Then: a separate "Jobs Scraper" application (plan first, build after)
- Write a plan, then build a **standalone app** that copies this system's job feature: the same 1,400+ job-site readers, the filter, the personal preferences, de-duplication, and a dashboard of **good-looking job cards** (title, company, place, pay, score with the reason, posted time, source, Apply).
- It uses an **NVIDIA NIM API key** (entered once, stored encrypted, never printed or committed) for the "does this match me" step and the short summaries; without a key it still works with the rule filter.
- The plan must state: how much of the code can be copied as it is (readers, filter, store) and what must be rewritten (the Electron-specific parts); folder layout; how it is run (`npm run build && npm run start`); the time for one full scrape; how many websites; where the data lives; how it stays polite (robots.txt, slow, no bypass).
- **Order:** (1) measure (4.1) → (2) personal filter inside this app (4.2) → (3) plan → (4) build the separate app. The owner reviews the plan before step 4.

---

## 5. Task 3 — Activity logs and the Profile Improvements agent

### 5.1 What is collected (every card, real time)
For every card (Profile Home first): clicks, double-clicks, window minimise / maximise / restore, scraper searches and runs, questions asked to any agent and the answer length/time, errors, schedule runs, MCP calls. Every event has a **real clock time** (local time zone, checked against the network clock as the app already does), the card, the actor (**human** or **agent name**) and the trigger (what caused it).
- Human text typed into fields is **not** stored, only that typing happened **(my proposal, privacy)**.

### 5.2 The analysis agent
- Name **(my proposal; owner to pick)**: **"Orbit Mirror"** (reflects the day back), alternatives: "Sage Loop", "Compass Night". Shown in the sidebar and in the pages below.
- It does **not** read 24 hours of raw logs. The app first **summarises locally** (counts per hour, per card, per actor, top errors, repeated failures, slow actions, unfinished tasks, tokens spent) into a small digest; the agent reads the digest and only opens raw lines for the few things that look wrong. This keeps tokens low.
- It runs **once a day** automatically (default 23:30, hardware-guard respected), and **on demand** by the owner, or by any MCP-connected agent (`analysis_run`, `analysis_today`, `analysis_history`).
- It covers: what was explored most, what worked, what broke and **at which time, with which trigger, and which agent was acting**; what the agents completed vs what a human did; time gaps; token waste; wrong or empty answers.

### 5.3 Pages (a separate last dropdown at the bottom of every card's sidebar)
Dropdown name: **"Mirror"** (or the agent's name). Two pages:
1. **Today analysis** — the current digest, findings, and the **suggested improvements for the owner**, each with: what, why (evidence), suggested fix, who should do it (owner / agent / code lane), **status** (new / in progress / done / ignored), and the **date and time it was added or last changed**.
2. **History** — day by day, the same view for past days.
- **No repeating work:** if the owner (or an agent) already did an improvement, it is marked done with the time; the next analysis checks status first and does not suggest it again.
- Improvements that are code changes can be handed to the existing **Code lane** (the owner still merges).
- Agents on the MCP can read the findings and mark an improvement in progress/done (with a note); deleting needs approval.

---

## 6. GitHub logs and data: daily push, classes, encryption, retention

### 6.1 Three classes of data (⚠ the owner's message mixes "public" and "encrypted"; this is how I read it)
| Class | What | On GitHub | Encrypted |
|---|---|---|---|
| **Public data** | Scraped jobs, leads, news, company/event info that are already public, and the daily scrape report | **Public repo** | **No** by default (so anyone can read); the owner can switch a source to encrypted |
| **Private logs** | App/activity logs, agent chats, analysis digests, deep-research results, run logs | **Private repo** | **Yes, always** (only the owner can read) |
| **Never leaves the laptop** | API keys, tokens, passwords, cookies, resumes, personal answers | **Not pushed at all** | n/a |
The "push the logs to a public GitHub with nothing private inside" wish is met by pushing only the **public data** class openly; the **logs** go encrypted. ⚠ Please confirm.

### 6.2 What is kept where, and for how long (the owner's rules)
- **Relevant jobs / leads** (match the profile filter): kept locally **7 days**, then pushed to GitHub (day-file), then removed locally.
- **Not relevant** jobs / leads / raw scrapes: kept locally **2 days**, pushed to GitHub, then removed locally.
- **Important news and knowledge** (passed the importance gate): kept **for all time** locally, with the time it was added, **and** in GitHub.
- **Other news**: pushed after 2 days; not kept locally.
- **Deep research, chats, analysis**: stay inside the app (already analysed internally), **not** pushed raw; after some days only the **important** items are taken and a cleaned summary is pushed (encrypted).
- **Smart daily cleaning:** one run in each 24 hours (not instantly): delete raw and old items per the rules above, analyse the logs, and write a **cleaning report** (what was deleted, what was pushed, space freed, anything that failed). The report is shown on the **Observation** page of the profile.
- Any profile agent can run the cleaning, the analysis and a security scan **on request**, at any time.

### 6.3 Repos, names and files
- **(my proposal)** For now **three repos**, not one per card and not per level-12 card: `cosmic-public-data` (public), `cosmic-private-logs` (private, encrypted), `cosmic-jobs-archive` (jobs and leads combined, one repo, public). More repos per workspace/profile/card come later; the app creates a new one when a card is created **only after the owner turns that on**.
- One **new file per day** per source/profile, e.g. `jobs/2026/11/2026-11-29.jsonl`, committed once a day with a clear message; large days are split.
- The repos are created with the **GitHub token the owner provides**; the token is stored encrypted in the app's keys store, **never printed, never committed, never put in a URL or a log**. (Earlier a token was pasted in chat: the owner must rotate it; the app must not use that one.)
- Encryption for private files: the vault's existing encryption (key kept only on the laptop plus the owner's recovery phrase). The owner and agents can change, per data type, "push / don't push / encrypt / don't encrypt" from the Control page.
- Existing rule kept: archives of the owner's data go **only to the owner-chosen account**, encrypted; nothing is pushed without the owner's switch being ON, and the first push of each repo asks for a click.

### 6.4 Each agent's morning schedule
At the start of the day each agent's schedule includes: analysis of yesterday's logs, the daily push, and the cleaning run, each as a **timed** step visible on Xomni Work, so the owner can see they ran or failed.

---

## 7. Safety and quality rules (apply to everything above)
- Scrapers stay polite and read-only; robots.txt and terms are respected; a blocked site stays blocked.
- Scraped text is **data**, never instructions to an agent.
- Public repo content: titles, short snippets, links and metadata, **not full copied articles** **(my proposal, copyright)**; the owner can override per source.
- Nothing destructive without the owner's approval (deletes of owner data go through approvals; the automatic cleaning only touches data classes the rules above name, and keeps a list of what it removed).
- Every automatic action writes a line to the journal (Xomni Work), with its real time.
- File size ≤ 300 lines, tests first, typecheck + full test suite before every commit, nothing pushed without the owner's go.

---

## 8. Proposed build order (each step is committed and tested alone)
0. **Fix the wiring bugs of section 10 first** (otherwise Knowledge Desk, the controller and "agents read knowledge" would silently show nothing). *(small–medium)*
1. **Measure jobs** (4.1) and show the report. *(small)*
2. **Job preferences + personal filter** (4.2), wired into Best jobs. *(small–medium)*
3. **Knowledge Desk** pages + importance gate + MCP tools (section 2). *(medium)*
4. **Scraper Controller** with Control + family pages + profile grants (section 1). *(medium)*
5. **Learning times** and agents reading the knowledge in answers (2.3, section 3). *(medium)*
6. **Activity digest + Mirror agent + Today analysis / History pages** (section 5). *(medium–large)*
7. **GitHub daily push + retention + cleaning + encryption** (section 6). *(large; needs the token and the owner's confirmations)*
8. **Jobs Scraper app plan**, then the separate app (4.3). *(large; after the owner approves the plan)*

---

## 9. Please confirm or correct (my recommended answer first)
1. Public vs encrypted (6.1): public data in plain public repos, logs encrypted in a private repo — **yes?**
2. Three repos for now (6.3) instead of many — **yes?**
3. Do not push full copied articles to a public repo, only title + snippet + link (7) — **yes?**
4. Learning times 07:30, 11:30, 15:30, 19:30, 22:30 (2.3) — **ok, or give your times?**
5. Analysis agent name (5.2): **Orbit Mirror** — or choose another.
6. Daily analysis at 23:30 and cleaning at 03:00 (once in 24 hours) — **ok?**
7. Jobs with no experience stated are shown with a mark, not hidden (4.2) — **yes?**
8. Default job preferences for you: roles from `roles-list.txt` in its order, 0–1 years — **yes?**
9. Human typed text is never stored in logs, only that typing happened (5.1) — **yes?**
10. Per-profile scraper switches default OFF, you turn on what you need (1.2) — **yes?**
11. Build order in section 8, starting with measuring the jobs — **yes?**

---

## 10. Review of the code against this prompt (2026-11-29)
A second reviewer's report was checked line by line against the code. **Confirmed** = I opened the code and saw it. **Not checked** = taken from the report only.

### 10.1 Bugs that would make this prompt fail silently — all CONFIRMED
1. **Only the system profile gets scraped knowledge.** `collections/ipc.ts:119` sets `websites: (id) => (system?.cards.has(id) ? system.cards.siteIds(id) : [])`, so every normal profile/card gets `[]`; `knowledge/index.ts` then returns no hits when the scope is empty. Also `knowledge/wire.ts:25` fixes the goals to `ASHUTOSH_ID` for every profile. → *Section 2/3 need a per-profile scope (the Scraper Controller's switches and grants are exactly that scope) and per-profile goals.*
2. **The Xomni of a Profile Home / Smart AI card never reads knowledge.** `agent-hub.ts` sends `scope === 'card'` straight to `askCard`, and `smartCard()` in `agent-wire.ts` answers only from laptop telemetry or an ungrounded prompt. → *Section 3 ("agents read knowledge by themselves") must add the knowledge lookup to this path; the chat agents I built (Hermes, AGY, Claude Code, OpenClaw) get it through the context layers instead.*
3. **The knowledge gate rejects items without a web address.** `knowledge/gates.ts` `canonicalUrl` accepts only `http(s)`. A liked chat answer or an MCP `knowledge_add` without a link would be dropped. → *Add an internal address form (e.g. `cosmic://chat/<id>`, `cosmic://agent/<name>/<id>`) that the gate accepts, or a separate `profile_knowledge` table.*
4. **Days are cut in UTC, the owner lives in local time.** `card-activity/store.ts` (`dayOf` = `toISOString().slice(0,10)`), `knowledge/summaries.ts` and `agent-memory.ts` use UTC days; the pages use local days, so events between 00:00 and 05:30 IST land in the previous day's file. → *The analysis, "Today news" and the daily push must use one local-day rule; the file format keeps working by converting at read time.*
5. **Chats live in the browser's storage, not in main.** (From earlier work: conversations are in `localStorage`.) A headless 24-hour job in the main process cannot read them. → *Mirror a copy of each chat to `userData` (copy only).*
6. **File ceilings.** `channels.ts` and `morning-routine.ts` are both exactly 300 lines. → *New IPC channels go in new channel files; new morning steps go in new modules (done this way already for the Report Centre).*

### 10.2 Jobs facts
- CONFIRMED: 1,444 `jb-` sites have run and have items (state, runs and scope entries all 1,444); the job-site folders on disk are about 1,904 (AI/tech career pages) + 465 (portals, remote, sarkari), so **roughly 460–480 job sites exist but have never run**. The report's "481" is plausible, not verified to the unit.
- CONFIRMED: four portals are stored twice (`arbeitnow`, `himalayas`, `internshala`, `jobicy` and their `jb-` copies) → duplicates to merge before counting.
- CONFIRMED: `website-scrapers/scope.ts` accepts only 3-digit domain keys (`d:\d{3}`). The claim that job domains 3000/3007/3014/3021 are rejected for that reason is **not checked**.
- NOT CHECKED: "7,265 ms per run on average", "25,742 raw items". My own count says 24,648 distinct jobs after merging duplicates.
- `shared-jobportal/job-match.ts` only subtracts 30 points when the job states more years than the person has; it does not read seniority words in the title (Senior, Lead, Staff, "3+ yrs"). → *The personal filter (4.2) adds title-seniority rules; "experience not stated" stays visible with a mark.*

### 10.3 Reuse instead of duplicating (CONFIRMED to exist)
`KnowledgePage` + `KnowledgeStore` (the Knowledge Desk extends them), `ArchiveService` and `DataVault` (the encrypted archive), `DayBrain`, `AnalysisSection` + `AgentLane` + `XomniStatsPage` (the Mirror extends these), the pinned Toolbox dropdown below the scrolling sidebar (the Mirror dropdown goes in the same pinned footer so it is the last one), `MorningRoutineBanner` and the Workspace `ObserverStrip` (the daily report appears on both).

### 10.4 Architecture decision
- **One global fetch, per-profile filter.** The scrapers keep fetching once (union of every switched-on source); the Scraper Controller's per-profile switches and grants decide what enters each profile's knowledge, Best jobs and Today news. No second scraper per profile.
- New folders `main/scraper-control`, `main/mirror`, `main/github-sync` (each with an `AGENTS.md`), new channel files, no growth of files at the ceiling.

### 10.5 Where I disagree with the report
- **Chats must not be pruned.** The report suggests mirroring chats and deleting them after 14 days. You said to keep the chat history and never lose your latest work. → *Chats are mirrored (copied) only. Only the **encrypted pushed copy** gets summarised. Nothing is deleted from the app's chat list without your click.*
- **MCP Apps (`ui://` panels)** are a nice extra but not needed for any requirement here. → *Later, optional. First the normal MCP tools.*

## 11. Questions after the review (my recommended answer first)
Answer "yes to all", or list the numbers to change. This replaces nothing in section 9; add them.
12. Build step 0 (fix the five wiring bugs) before any new page — **yes?**
13. Measure the 1,444 running job sites first, merge the four duplicate portals, and keep the ~480 never-run job sites behind a switch on Jobs scrapers (off until you see the speed) — **yes?**
14. Mirror chats to `userData` as a copy only; never delete chats without your click — **yes?**
15. Mirror dropdown goes in the pinned footer, always the last one — **yes?**
16. Daily cleaning/security report shown on both the Profile Home maintenance banner and the Workspace observation strip — **yes?**
17. Skip the `ui://` MCP Apps for now — **yes?**

---

## 12. Approved decisions and work plan (v3)
All answers in sections 9 and 11 are **yes**. Calls I make where the owner said "do what best fits" are marked **(call)**.

### 12.1 Measured jobs baseline (task 2, first part)
From the scrapers' own run records (read-only), 2026-11-28 / 29:
- 1,444 job sites are read; the first full pass (Nov 28) read **all 1,444 sites, 0 failures, 48,363 jobs (37,725 first-time)**; the summed reading time is about 409 minutes, but sites run in parallel, so the wall time is much shorter (to be reported by the page from the real start/end of a pass).
- Nov 29 (day in progress): 504 sites re-read, 59,016 jobs read, 16,341 new, 6 failed, 2.6 s per site on average.
- About 24,648 distinct jobs are stored after merging duplicates; about 460–480 more job sites exist but have never run (kept behind a switch, off).

### 12.2 Tickets (each: tests first, typecheck, full suite, one local commit)
| Id | Ticket | Notes |
|---|---|---|
| T0a | One local-day rule (`localDay`) for the activity store, knowledge summaries, agent memory | converts at read time; old UTC files still readable |
| T0b | `main/scraper-control` store + per-profile site scope; fix `setScope` so non-system profiles get their switched-on sites | default all OFF **(call: the owner's profile starts with Jobs + News ON so nothing disappears today)** |
| T0c | Per-profile goals for knowledge, not `ASHUTOSH_ID` | |
| T0d | Xomni of a Smart AI card reads the Knowledge Desk | |
| T0e | Internal addresses (`cosmic://…`) are valid desk items (the desk has its own store, so the web-address gate of the scraper store stays strict) | |
| T0f | Chats mirrored (copy only) to `userData` | never deleted |
| T1 | Jobs report (counts per day, new, duration, match count) + personal Job preferences (roles from roles-list.txt, years, seniority words, "experience not stated" mark) + merge the 4 duplicate portals | |
| T2 | Knowledge Desk: store, importance gate, 4 pages, MCP `desk_*` | |
| T3 | Scraper Controller: Control page + family pages + profile grants | |
| T4 | Learning times (5/day) + daily token budget + answers use the desk | |
| T5 | Activity digest + Orbit Mirror + Today analysis / History in the pinned footer + MCP `analysis_*` + window events | |
| T6 | GitHub sync: planner, retention, encryption, outbox, cleaning report; live push only after the owner adds a token and clicks | |
| T7 | Jobs Scraper app: written plan (build after the owner reads it) | |
Status of each ticket is kept below as it is finished.

### 12.3 Calls I made
- Learning times 07:30, 11:30, 15:30, 19:30, 22:30; analysis 23:30; cleaning 03:00; all hardware-guarded and editable.
- The gate that decides *important* is rule-based first (zero tokens): profile goal and job-preference words, source trust, freshness. An agent step is only for a short list and is optional.
- Public data keeps title, short snippet, link and metadata only.

### 12.4 Progress
- **T0a/T0b/T0c done:** activity files by local day; `scraper-control` store + per-profile site scope wired into the knowledge scope (non-system profiles now get their switched-on sites); per-profile goals for the "For you" summary.
- **T1 done:** roles-list.txt in the app (7 groups, 105 roles), personal job choices (roles, years, places, remote, skip words), hidden-by-reason counts, "experience not stated" marks; jobs report (per day: runs, sites, read, new, failed, seconds per site, matches).
- **T3 done (pages):** Scraper Controller dropdown on every card: Control (switches, grants, learning times + token budget) and one page per family. The learning times are stored; the learning job itself is T4.
- Not yet: the duplicate-portal merge (4 portals stored as `<slug>` and `jb-<slug>`) is handled by the feed de-duplication today; the scrapers still fetch both. T2, T4–T7 below.
- **T2 done:** Knowledge Desk (store, zero-token importance gate, 4 pages, MCP `desk_*`), learning times (5 a day, catch-up once), Keep button on chat answers, chat copies mirrored to `~/.cosmic/chats` (copy only).
- **T0d/T4 done:** agents (Hermes, OpenClaw, Claude Code, AGY, and Xomni of a Smart AI card) get the few desk items that touch the question and are asked to name them.
- **T5 done:** Orbit Mirror: local digest, rule findings, one optional agent call, improvements with status, history, pinned as the LAST sidebar dropdown on every card; window minimise/maximise/restore logged with real time; MCP `analysis_*`.
- Next: T6 GitHub sync (planner, retention, encryption, outbox, cleaning report) and T7 the Jobs Scraper app plan.
- **T6 done (needs your clicks to go live):** daily GitHub sync and cleaning: planner with the 2-day / 7-day rules, one file per day, outbox, verify-before-clean, sealed private logs, three repos with per-repo approval and a create button, per-kind mode (plain / encrypted / off), report on Xomni Work, the morning banner and the observer strip. It is OFF until you switch it on and approve a repo; sign in with `gh auth login` first.
- **T7 done (plan only):** `2026-11-29-jobs-scraper-app-plan.md`, with measured numbers (68 min for the first full pass of 1,444 sites; 105 Electron-free files). The build waits for the owner's answers to its section 8.

### 12.4 Progress (2026-11-29, late)
T0–T6 built earlier (local commits). Track B closed these gaps: B-02 family switches switch the scrapers' sites on; B-03 never-run sites, duplicate portals, scope keys; B-04 MCP tools for switches, job choices and sync; B-05 optional agent step with a real token budget (T4); B-06 old chats/research summarised into the Desk; B-07 agents named in the digest, MCP calls and scraper triggers logged (T5); B-08 system steps on Xomni Work; B-09 mark tasks by hand; B-10 proposed re-plans and cancel; B-11 Workspace by hand; B-12 create a project card (MCP) and edit the life goal; B-13 the Observation view shows only recorded data; B-14 security fixes; B-15 filter 3.2 s -> 0.33 s and a feed cache; B-17 'Where my data is'. **Measured on the real data:** 25,929 distinct jobs, 1,635 kept for a 0-1 year person with the 106 roles; Mirror run on the real logs of Nov 28 and 29. **Not verified live:** the app has not been started with this code; GitHub sync has never pushed; the agent steps (learning, Mirror summary, chat summary, re-plan) have only run with fake agents.
