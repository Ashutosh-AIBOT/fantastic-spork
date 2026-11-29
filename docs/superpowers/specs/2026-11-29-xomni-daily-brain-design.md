# Xomni "daily brain" — design (2026-11-29)

Status: decisions below were taken by the assistant after grilling itself (the owner said "do whatever you want, keep it proper"). The owner can change any decision; each has its reason.

## Intent
Xomni should behave like a person's day: wake up, clean and check the laptop, read what was scraped and the news, decide today's goal, write a timed schedule, review it every few hours, re-plan only when something important appears, and ask the owner in the sidebar when unsure. The owner talks to it in one chat with three modes (Normal, Goals, System), like Claude's Chat / Code switch. Answers must be well structured. The owner's goals (family safety, $5,000/mo runway, 5 stages) steer every priority.

## Goals / non-goals / anti-goals
- Goals: structured answers from every agent; layered context every agent receives; a morning plan that is a real timed schedule; re-plan loop; three modes that run in parallel and report into the chat; Hermes can do the reading/planning work.
- Non-goals (now): new scrapers; replacing the existing morning routine; any agent writing to the laptop without approval; a new database (use the card schedules + files).
- Anti-goals: a plan that changes every hour; an agent that deletes, installs or sends anything unasked; chat that blocks while background work runs; answers that are walls of text.

## Decisions (grilling, each with the default taken)
1. Writes need approval. Chat is read-only. Goals/System work may act only through the existing approval sidebar (card-control approvals). Safe system jobs (morning routine, scans, backup) keep running on their own schedule.
2. The day plan is a list of timed tasks (start, length, reason, linked goal) stored as card schedules, so it shows on "Schedules & checks".
3. Review every 3 hours while the laptop is on; keep the plan unless something changed.
4. "Important" = a security finding, something bearing on the stage goals (money, family safety), or a deadline. Anything uncertain becomes a question in the approval sidebar.
5. After a shutdown the next wake-up asks once whether yesterday's unfinished tasks still matter.
6. Normal answers at once; Goals/System jobs run in the background, each posting progress and a final result into the same chat.
7. Hermes does the reading and planning (read-only ACP first); any write still goes through approval.
8. Context is layered and rebuilt at wake-up: basic (who/what Xomni is), important work, today's morning context (a file), goals. Each layer is a small file under `~/.cosmic/context/`; every agent gets the layers it needs, not all of them.
9. Answer house style for all agents: the answer first (1–2 lines), then short sections with bullets, then "Next steps" only when there are some; no tool chatter; say plainly when something could not be read.

## Approaches considered
A. One big new "brain" service doing everything. Rejected: large, hard to test, duplicates the morning routine and schedules.
B. Small layers on what exists (recommended, chosen): context files + house style (Stage 1), mode switch in the chat (Stage 2), day planner writing card schedules (Stage 3), review/re-plan loop + approvals (Stage 4), Goals/System jobs through Hermes with results in the chat (Stage 5).
C. Let each agent plan for itself. Rejected: four plans, no single schedule.

## Stages (each shippable alone)
1. House style + layered context for Hermes, OpenClaw, Claude Code, AGY.
2. Mode switch (Normal / Goals / System) in the Xomni chat; jobs shown as messages with live status.
3. Day planner: at wake-up, read morning report + scrape highlights + goals → timed schedule.
4. Review loop (every 3 h), important-only re-plan, carry-over question, approvals page entries.
5. Goals/System jobs executed through Hermes (read-only first), results streamed into the chat, parallel with Normal chat.

## Added 2026-11-29 (owner's second round) — decisions taken
10. Each mode has its own chats, like Claude: Chat, Goals and System each list only their own conversations; switching mode switches the list and the open chat.
11. System mode gets one chat per day, created automatically (`sys-YYYY-MM-DD`). Older days stay as rows with a one-line summary (first line of that day's last answer; the agent-written summary arrives with Stage 6).
12. Weekly and monthly: each week's targets are archived (done / not done / why) and each month shows how much of its target was completed. (Stage 6)
13. Day analysis (same day or next morning): find what slowed the day. Measured, not guessed: gaps between scheduled tasks, tokens spent per answer, answer quality (retries, "could not", empty answers, user re-asks). Output: a short improvement plan for the next day. Next planning uses it (smaller gaps, shorter prompts). (Stage 6)
14. Xomni stats page inside Smart AI on every card: what the human did vs what Xomni did, day by day (tasks, time, tokens, answers, approvals), with the trend. (Stage 7)
15. Honest limits: Xomni "improving itself" means better plans and prompts from measured numbers, not changing its own code.

## Stages (extended)
2b. Per-mode chats + one System chat per day (built).
6. Day / week / month analysis, archive and the improvement plan.
7. Xomni stats page (human vs Xomni).

## Constraints
Files ≤ 300 lines (tests ≤ 400); no new dependency; local only; secrets never put into context files; the owner runs build/start.

## Left to the builder
Exact wording of the house style; the layer file formats; how job progress is stored (card activity log is the default).
