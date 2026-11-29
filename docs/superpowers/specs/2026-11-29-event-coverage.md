# What the activity log records, and where (checked 2026-11-29, ticket B-07)

All events go to the card activity store (`~/.config/cosmic-dashboard/card-activity/<card>/<day>.jsonl`, masked, typed text never recorded). The Orbit Mirror reads them for the day's digest (no AI).

| What the owner wants to see | Recorded? | Where it comes from | How the digest shows it |
|---|---|---|---|
| Clicks, double-clicks, right-clicks, keys (shortcut names only), edits (that a field was edited, not its text), open/close of cards, time spent on a card (dwell) | Yes | the page capture in the renderer | `byKind`, `byHour`, `topCards`, idle gaps |
| Window minimise / maximise / restore / full screen, with real time | Yes (existing and new windows) | `watchWindowEvents` | `window` counts |
| Errors with message and card | Yes | error events | `errors` (repeats counted) |
| A question asked of Xomni or an agent in a card, and the answer (first 500 chars) | Yes | `logAgentChatActivity` | `agents['ask-xomni']` |
| An agent's MCP call (which agent, which tool, outcome) | Yes (already in the log: `log.project(…,'a2a',…)` is bridged to an `agent` event); the digest now reads who/tool/status from it | `card-control/wire.ts` audit → log bridge in `card-activity/index.ts` | `agents[<caller>]`, `agentActs` (tool, times, hours, failures), a finding when one tool fails twice |
| **The owner or an agent pressing "Read now" / running one scraper** | **Yes, added** | `website-scrapers/ipc.ts` → `logTrigger` | `triggers['scraper-read-now' / 'scraper-run']` |
| A schedule firing | Yes | `schedules/fireDue` (`schedule fire`) | `triggers['schedule']` |
| Scrapers running by themselves all day | Only as a summary line (every 30 min) in the work journal, not per event | `report-centre` journal | `work.scrapes` |
| Learning, Mirror, sync, summary runs | As lines in the work journal (`task`/`note`) | each module's `record` | `work` |
| What was typed, passwords, page text | **Never** | — | — |

Not covered yet (honest list): per-site automatic scraper runs as separate events; the duration of an MCP call (the audit entry has none); who pressed a button in the Scraper Controller (the setting is saved, the click is in the UI capture only).
