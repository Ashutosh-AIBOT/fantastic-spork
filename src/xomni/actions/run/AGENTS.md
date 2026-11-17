# Agent actions (xomni/actions/run)

**Purpose:** What Xomni can do for a card when the user asks in chat: send to channels, read a channel, scrape now, change the schedule, list powers, show help, draft an AI reply, answer privately. One file per action.

**Interface:** `executeAgentAction(action, ctx)` and the `AgentAction*` types. Pure: chat, sync, store, log and trace come in through the ports in `../ports.ts`. The shell binds the real ones in `main/dashboard/agent-actions.ts`; `agent-action-engine` re-exports that.

**Rules:** every write goes through the agent-write permission of the channel (denied means nothing is sent); a failure returns a handled reply, never throws; replies carry an embedded action card through `wrapCardReply`; add an action by adding one file and one line in `index.ts`; files <= 120 lines.

**Test:** `npx vitest run tests/unit/agent-action-engine.test.ts tests/unit/agent-action-commands.test.ts tests/unit/agent-action-fuzzy.test.ts tests/unit/schedules`.
