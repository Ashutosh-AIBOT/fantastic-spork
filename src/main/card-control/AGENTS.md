# Card control (main/card-control)

**Purpose:** One list of tools that lets an agent (Hermes, OpenClaw, Claude Code, Cursor…) read and change everything of one Profile Home card over MCP: the profile (answers, 5 stages, targets, tries, check-ins, chat), its project cards, logs, live laptop health/storage/security, malware scans, the Docker sandbox, Creator-Workshop repo sync, backup-aware cleanup and the morning routine.

**Interface (`index.ts`):** `createAppCardControl(projects)` builds the app's control; `handleCardControlHttp(control, req, res, path, personId)` serves `GET /api/mcp/tools` and `POST /api/mcp/call` (the token is checked by the health server first); `buildCardControl(deps, audit)` builds one from injected deps (tests). `scripts/cosmic-card-mcp.mjs` is the stdio MCP server that forwards to that HTTP API.

**Rules:**
- Every tool declares a tier: `read` / `write` / `act` run at once; `approve` (anything that deletes or promotes) is queued and runs only after the person decides in the card (Command Center → Approvals, IPC `card-control:decide`). There is no HTTP or MCP route that approves — keep it that way.
- A caller is scoped to one person: tools never return or change another person's card, project cards or logs. App-wide logs are readable only by the laptop owner's card.
- Arguments are validated against each tool's schema; unknown keys are dropped. The audit records tool, tier, caller and argument names, never argument values.
- Tools reach stores and laptop modules only through `CardControlDeps` (no imports), so each tool is testable with fakes. Project views never include vault keys.
- New tool = add it to a `tools/*.ts` group; agents see it on their next `tools/list` with no change to the MCP script.

**Test:** `npx vitest run tests/unit/card-control tests/ui/card-control-pages.test.tsx`
