# AgentWorks → Cosmic: findings and integration plan

Branch: `feat/agentworks-connector-model`. Status: PLAN ONLY, no app code changed yet.

## What was found (read-only, via GitHub API; nothing cloned or executed)

- Closest match is **agentworks**, present on both accounts (`yamilogic/agentworks`, `ashutosh1975272/agentworks`).
- It is a **fork of a third-party project**, `manishiitg/agentworks` (MIT licence, Go backend, React + Electron, ~290 MB). It is not your own code.
- No repo or code matched the exact words "AgentWork control". Other candidates looked at: `yamilogic/AgentTeams` (fork of agentscope-ai/AgentTeams, Go, Apache-2.0) and `ashutosh1975272/Cosmic-AgentCoders` (your own, holds Building-cosmic).
- AgentWorks has Slack and WhatsApp connectors, an approval system, run logs and cost tracking. It has **no Microsoft Teams** support.

## How AgentWorks works (the parts worth taking)

1. **BotConnector interface per platform** (Slack, WhatsApp, Discord, Telegram, web simulator): start/stop listening, send, send in thread, update message, thread history, message handler. One shared conversation manager sits above all of them.
2. **One platform-agnostic conversation manager.** A message starts or continues an agent session; each follow-up builds a fresh agent from stored config plus history.
3. **Event filter** streams progress to the chat: sub-agent started, agent text, result, errors. Session is "done" only when completion arrived, no sub-agents pending, nothing waiting on the human.
4. **Blocking events** (plan approval, human feedback): the agent pauses, the human answers "approve", "reject" or free text in the same chat.
5. **Routing and safety rules:** mention-only (plain replies ignored unless a blocking question is open); ignore messages that tag a different bot; route access re-checked on every message; a saved route never grants access by itself; sessions keyed by (thread, app); one WhatsApp number per account; link code with expiry; WhatsApp in-chat commands `@list`, `@switch`, `@<slug>`, `@off`.
6. **Autonomy levels** per workflow: Ask first, Run steps, Edit workflow, Full. Anything outward-facing can require approval.
7. **Observability:** every step, tool call and cost recorded per run.

## What maps onto Cosmic (no feature is replaced)

| AgentWorks idea | Cosmic today | Plan |
|---|---|---|
| BotConnector per platform | per-platform Slack/Teams/WhatsApp suites | add one shared connector contract; existing suites implement it |
| Conversation manager | Xomni parent agent + platform child agents | keep; route through the shared contract |
| Blocking approval in chat | `permission_denied` and `draft_only` | add approve / reject / answer loop (also covers Teams) |
| Mention-only + other-bot guard | auto-reply policies | add as auto-reply guards |
| Autonomy levels | permission triad (`enabled`, `agentWrite`, `autoReply`) | map levels onto the triad; never widen it |
| Run logs and cost | tickets #17-#35 | reuse as the design for those |
| WhatsApp slugs | `@whatsapp #channel /send` | optional alias commands |

## Not copied

Go code (different language; ideas are ported, not files), goal-and-metric loop, crew, playbooks, install scripts, deployment. MIT licence requires keeping the notice if any code is adapted; add an attribution note.

## Rules for the work (do not break anything)

- Additive only, behind a setting that defaults OFF; existing send, sync and delegation paths unchanged until a slice is proven.
- One slice at a time, each with tests, typecheck, architecture tests and an isolated-worktree gate before merging.
- Never loosen permissions: `agentWrite` stays required for any post.
- Session partitions and stored data formats do not change.
- Never run AgentWorks install scripts or the fork's code on this machine.

## Slices (tracer bullets)

0. **Map**: list our current connector and agent entry points; confirm folders; no code.
1. **Shared connector contract** + adapters wrapping the existing Slack, Teams, WhatsApp suites (no behaviour change; contract tests).
2. **Conversation manager** on the contract: session per (thread/chat, platform), follow-up with history, mention-only rule, other-bot guard. Slack first.
3. **Event filter**: stream agent progress and results into the thread; done-detection rule.
4. **Blocking approvals** in chat: approve, reject, free-text answer; works on Slack, then WhatsApp, then Teams.
5. **Routing rules**: per-message access re-check, session keyed by platform, WhatsApp alias commands.
6. **Autonomy levels** mapped onto the permission triad.
7. **Observability**: run and cost records per session (shares tickets #17, #24, #31).

Open questions for the owner: Slack bot-token (official app) route vs keep session-based reading? Which slice first (recommended 1 then 2)? Keep AgentWorks attribution file?
