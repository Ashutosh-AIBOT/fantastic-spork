# Fix the faked Xomni→Hermes task handover — design (2026-12-05)

Status: root-caused via code investigation, confirmed against the owner's own failed live test (asking Xomni to build Tic-Tac-Toe via the freelancer card; got "I can only send messages to Slack channels" / "This card has no powers yet").

## Intent

"Assign this task to Hermes" (or any controller) from the Profile Home chat, or directly inside a freelancer card's chat, must actually hand the task to that card's agent / Hermes over MCP and launch the coding agent in the editor — not silently degrade to posting a Slack message.

## Root cause (not missing functionality — a routing bug, three places)

The real, complete handover implementation already exists and works: `executeHandoverAndDispatch()` in `src/main/dashboard/freelancer-chat-actions.ts:66-99` does the whole chain (hand over the controller, register the card's scoped MCP, message the agent via `askAgentEngine`, launch VS Code/Kate via `dispatchToVsCodeAgent`). It's reached correctly from `maybeRunFreelancerChatAction()` (same file, line 102) via a broad `ASSIGN_RE` pattern (line 61) that matches natural phrasing like "assign this task to hermes".

Three things stop the owner's actual usage from ever reaching it:

1. **`src/main/dashboard/project-chat-service.ts:333-334`** runs the generic `detectAgentAction()` (Slack/schedule/scrape detector) *before* `maybeRunFreelancerChatAction()`, and only falls through to the real freelancer action if the generic detector found nothing. Since the generic detector has broad catch-all action types (`generate_ai_reply`, `chat_only_query`), it usually "wins" first and the real handover never runs.
2. **`src/main/card-control/card-agent-runner.ts:139`** — the function Profile Home's `run_task` op actually calls (`cardAgents.act`, via `d.cardAgents.act` through the A2A/MCP surface) — has its *own*, separate, narrower reimplementation of the handover fast-path: a regex requiring the literal word "handover" (`/\bhandover(?:\s+to)?\s+(xomni|hermes|openclaw)\b/i`), which does **not** match "assign this task to hermes" (no "handover" in it), and even when it does match, it only calls `handoverGoalsController`+`cuaCoordinator.handoverSession` — it never calls `registerAgentMcp`/`askAgentEngine`/`dispatchToVsCodeAgent`. So even a matching phrase here only changes an internal "who owns this" flag; nothing actually reaches Hermes or opens an editor. Anything that doesn't match falls to line 157, which builds a Slack-shaped prompt and runs it through the same generic `detectAgentAction` — this is the literal source of the Slack-only replies the owner saw.
3. **`card-agent-runner.ts:77`** — when `findCard()` can't find a real project for an id (e.g. the card doesn't exist yet as a real project), it returns a synthetic fallback object with `powers: {}`. The gate check (`isGated(powers) = powers !== undefined`) treats an empty-but-defined object as "gated with nothing turned on," so every gated action on that synthetic card is refused with the "no powers yet" message.

## Decisions

1. Export `ASSIGN_RE` and `executeHandoverAndDispatch` from `freelancer-chat-actions.ts` and reuse both in `card-agent-runner.ts`'s fast-path — one handover implementation, not two. No new dispatch logic needs writing; this is consolidation.
2. `project-chat-service.ts` tries the freelancer-specific action first; the generic action detector only runs if that returns `null` (it already returns `null` for non-freelancer cards and for freelancer cards where nothing matched — this reordering is a no-op for every case that works correctly today).
3. The synthetic fallback card gets `powers: undefined` instead of `powers: {}`, matching how a normal, real card with no `powers` field behaves (not gated at all) rather than being wrongly treated as "every power explicitly off."

## Anti-goals

- Not rewriting `executeHandoverAndDispatch`, `dispatchToVsCodeAgent`, or the MCP tools (`freelancer_handover_controller`, `assign_card_task_to_agent`) — they're correct and already tested.
- Not changing `detectAgentAction`'s own behavior for genuinely Slack-shaped requests (reading/replying in a channel) — those still need to work exactly as today.
- Not touching the `PlannedOp` vocabulary in `profile-xomni-orchestrator.ts` — `run_task` already exists and already carries a free-text `task`; the bug is downstream of it, not in its shape.
