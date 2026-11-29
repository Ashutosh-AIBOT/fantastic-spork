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

| D2, D4 (manual) | One-click starters (Morning digest, Plan my day, Review my plan, Approvals & health); adding a plan also adds 3-hourly review reminders | 39e6802a8, 525bfad6f |
| E1 | Goals/System jobs go to Hermes (read-only) when Xomni is picked; results land in the chat | C1 |

| G3, G4 | Kill switch, tickets, branch review page ("Code lane"), per-ticket worktrees; proposals from the day analysis | 8b389d599, 27bc8d0fb |
| D5, D6 (as rules) | Importance test and the yesterday carry-over question live in the Plan my day / Review my plan prompts | 601b28086 |

| B2 | Morning digest saved as today's context file; every agent's "Today" layer includes it | 4e93958cf |
| A4 | Deep/Timeline: honest note when claims are dropped; "what I read / what to try" instead of a bare apology | a78a14f73 |
| A6 (minimal) | Each answer shows the agent and seconds | 1908f4c01 |
| D1/D2/D4 (reminders) | Daily rhythm: one click adds reminders for plan 08:00, reviews 12/15/18, analysis 21:00 | 1908f4c01 |
| D7, E2 | Satisfied by existing mechanisms: nothing the planner creates runs by itself (reminders only), and writes by Hermes through the card MCP already wait for approval in the app | existing |

| H1 | **Day brain**: opt-in automatic 08:00 digest + draft plan (drafts only), 2 agent runs a day, hardware guard, no retry storm; draft shown in Goals mode; switch and settings on the stats page | see git log |

### Still open (not built)
- **Automatic re-plan/cancel** (today the agent follows the importance rules in the prompt when you click Review my plan; the rhythm reminds you at 12/15/18).
- **Running the real code-lane agent on this repo** (G2/G3 are tested with a fake agent and real temporary git repos; the first real run should be watched by you).
- Hermes and OpenClaw cannot be limited to read-only tools from the command line (their own config), so the tool-list limit covers Claude Code and AGY only.
