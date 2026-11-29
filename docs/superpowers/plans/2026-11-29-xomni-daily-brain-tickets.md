# Xomni daily brain — end-to-end ticket plan (2026-11-29)

Specs: `../specs/2026-11-29-xomni-daily-brain-design.md` (decisions 1–15) and `../specs/2026-11-29-agent-self-improvement-lane-design.md`.
Size: S ≤ half a day, M ≈ 1 day, L ≈ 2–3 days. Feasibility: **Yes** = built from parts that exist; **Yes, limits** = works with a stated limit; **Risky** = needs a spike first.
Rules for every ticket: files ≤ 300 lines (tests ≤ 400); `npm run typecheck && npx vitest run`; never run build/start/eslint (owner does); one ticket = one commit; no push without the owner.

## What the research found (facts that shaped the tickets)
- The Deep answer "[6]" you saw is a bug: `buildAnswer` (src/main/research/actions.ts) deletes every sentence without a valid citation; when nearly all are dropped only a bare "[6]" is left, and an empty result becomes "I could not support an answer…". → A3.
- Hermes, OpenClaw, Claude Code and AGY answered one question at a time with no card data unless a tool was allowed. AGY's tools were being auto-denied (empty answers). → fixed with a read-only allow list; Claude Code and Hermes need the same audit (A2).
- Already exist and are reused, not rebuilt: morning routine and report, system jobs, card schedules (`schedulesAdd`: daily/weekly/once), approvals sidebar (card-control), knowledge store with importance and 3 summaries, scrapers, Hermes ACP, token counts per AI call (`ai-provider.ts` `usage.total_tokens`).
- Missing: a day planner, a review loop, per-task duration, a metrics store for gaps/tokens/quality, an archive, a stats page, a background job store that survives restart.

## Done
| ID | What | Commit |
|---|---|---|
| A1 | Answer house style to every agent | 9e66afd6d |
| A2a | AGY read-only tool allow list (no more empty answers) | 0e5c03989 |
| B1 | Context layers (basic, important, today, goals) + files in ~/.cosmic/context | 9e66afd6d |
| C1 | Chat / Goals / System switch, background jobs | 7e3dc117e |
| C2 | Own chats per mode; one System chat per day + one-line summary | bbf930075 |
| — | Real conversations (many messages, rename, delete, saved) | 59e98a886 |
| A3 | Fix bare "[6]" answers | see git log |
| A5 | Format chips (Auto/Short/Detailed/Steps/Table) | see git log |
| A2b | Claude Code read-only tool list (Hermes/OpenClaw: not restrictable from the command line, see notes) | see git log |
| C3, C5 | Jobs survive closing the chat/app; max 3 parallel | 197ebd023 |
| C4, C6, D3 | Goals plan → timed tasks → schedules (on click); planner with small gaps | fce9b7b42 |
| D1 | Wake-up catch-up already existed (`runMorningCatchUpIfMissing`) | existing |
| F1, F2, F3, F4, F5, F6 | Metrics, day analysis, tomorrow plan, week/month archive, stats page, human side | e36502aa7, 0178a8f10 |
| G1, G2 | Agent lane core + runner (fake-agent tested) | see git log |

### Still open
B2 Today file from scraped items · A4 Deep/RAG quality check · A6 answer card · D2 news digest · D4 3-hour review loop · D5 importance rules · D6 carry-over question · D7 approvals for cache/scan · E1/E2 Hermes task dispatch · G3 review page + tickets in the approvals sidebar · G4 analysis → tickets.

## Phase A — Answers and powers
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| A2b | Tool parity: Claude Code, Hermes, OpenClaw get the same read-only card tools as AGY, and none can write | — | one test per engine proves the tool list; a write tool is refused | M | Yes |
| A3 | Fix "[6]": if more than half the sentences are dropped, show the model's text with a plain note "some claims had no source", never a bare citation | — | unit test with the real failing draft | S | Yes |
| A4 | Deep/RAG quality: a check step (does each claim match a read page?), a clear "what I could not find" section, retries with a different query | A3 | eval set of 20 questions; ≥ 80% answers with ≥ 2 sources | L | Yes, limits |
| A5 | Format chips under the composer (Short · Detailed · Steps · Table) sent with the question; default = house style | A1 | UI test; the agent prompt carries the chosen format | S | Yes |
| A6 | Answer card: answer first, sources folded, "how this was answered" (mode, agent, seconds, tokens) | A5 | snapshot test | M | Yes |

## Phase B — Context
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| B2 | "Today" context file: top scraped items by importance per sector + morning verdict + open approvals | knowledge store | file written each wake; ≤ 2,500 characters; test with fixture | M | Yes |
| B3 | Goals file from the profile (life goal, 5 stages, current stage targets) | B1 | edits in the profile update the file | S | Yes |
| B4 | Context budget: each engine gets only the layers it needs; token estimate shown | B1 | test: layers within budget | S | Yes |

## Phase C — Modes (rest)
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| C3 | Job store: jobs survive a restart (running → "interrupted, retry?") | C1 | restart test | M | Yes |
| C4 | Goals flow: draft → you edit → "Start": choose **add to the system schedule** or **one-off task**; both create real schedules | C3, D3 | UI test; schedule appears on Schedules & checks | M | Yes |
| C5 | Parallel limit (3 jobs) with a queue; a Normal question is never blocked | C3 | test | S | Yes |
| C6 | Results of Goals/System jobs written to the chat AND the schedule/day log | C4 | test | S | Yes |

## Phase D — The day brain
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| D1 | Wake-up orchestrator: on app start / laptop wake, catch up missed morning work in order (cleanup, health, scans via the existing routine) | morning routine | test with fake clock | M | Yes |
| D2 | Digest: read the scraped news per sector, pick what matters for the goals (e.g. "a famous repo today → download, safety-check, test, decide") | B2 | digest file + sources | L | Yes, limits (quality = model quality) |
| D3 | Day planner: timed tasks (start, length, reason, goal) written as card schedules; fixes the missing duration | D2, B3 | plan for a fixture day has no overlaps; gaps ≤ 15 min by default | L | Yes |
| D4 | Review loop every 3 h: keep, or re-plan if important | D3 | test | M | Yes |
| D5 | Importance rules: security finding, stage-goal link, deadline; else keep the plan; cancel low-value tasks | D4 | table-driven test | M | Yes |
| D6 | Carry-over: after a shutdown ask once "do yesterday's tasks still matter?" in the sidebar | D3 | test | S | Yes |
| D7 | Approvals: cache deletion, scans, cleanups appear as items in the approvals sidebar; nothing runs without approval except the safe jobs | existing | test | M | Yes |

## Phase E — Hermes does the work
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| E1 | Dispatch Goals/System tasks to Hermes over ACP (read-only) with progress lines | C3 | test with fake ACP | M | Yes |
| E2 | A Hermes write request becomes an approval item; on approval it runs, result goes to the chat | E1, D7 | test | M | Yes, limits (Hermes must be running) |

## Phase F — Analysis, archive, stats
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| F1 | Metrics store: per task planned vs actual, gaps between tasks, tokens per answer, retries, empty answers, your re-asks | D3 | metrics written per day | M | Yes |
| F2 | Day analysis (same day or next morning): what slowed the day | F1 | report with numbers | M | Yes |
| F3 | Improvement plan for the next day (smaller gaps, shorter prompts, which tasks to drop); D3 reads it | F2 | planner uses it (test) | M | Yes |
| F4 | Week archive (done / not done / why) and month target progress | F1 | archive file; progress % | M | Yes |
| F5 | **Xomni stats page** in Smart AI on every card: humans vs Xomni per day, trends, visuals (SVG charts, no new library) | F1, F4 | UI test; both themes | L | Yes |
| F6 | Human activity side: what you did (check-ins, tasks done, time) from the existing card logs | F5 | test | M | Yes, limits (only what the app sees) |

## Phase G — Self-improvement lane (owner merges)
| ID | Ticket | Depends | Acceptance | Size | Feasible |
|---|---|---|---|---|---|
| G1 | Policy file, worktree, gates, local commit; canary tests (denied path, `..`, symlink, push, merge, skipped test all rejected) | — | all canaries green | L | Yes |
| G2 | Agent runner: edits only, allow rules, retry up to 3 | G1 | test with fake agent | L | Yes, limits |
| G3 | Tickets in the approvals sidebar + branch review page (diff, gates, verdict, copy merge command, discard) | G1, D7 | UI test | L | Yes |
| G4 | Day-analysis proposals become tickets (max 3 a day) | F3, G3 | test | M | Yes |

## Order of work
A3 → A5 → A2b → B3 → B2 → C3 → D1 → D2 → D3 (the point where the day plan becomes real) → C4 → C5/C6 → D4–D7 → E1–E2 → F1–F6 → A4/A6 → G1–G4.

## Can we really do all this? (honest)
- Yes: every item is built from parts the app already has, plus scheduled model calls.
- Limits: plan quality equals model quality and token budget (NVIDIA keys ≈ 40 requests/min; Local is slow); the laptop being off means "catch up on wake", not real-time; "human vs Xomni" only counts what the app can see; self-improvement is safe only because you merge.
- Risks: unattended loops can burn tokens (per-day budget in D4); a wrong plan wastes a day (hence your approval for anything that changes something).
