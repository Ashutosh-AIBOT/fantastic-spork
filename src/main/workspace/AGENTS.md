# main / workspace

**Purpose:** The Xomni Workspace: notes, reports, newspapers, tool pages and data files that agents (over the card MCP) and the owner make inside the app. One JSON file per item in `~/.cosmic/workspace`.

**Interface:** `registerWorkspace()`, `workspace()` from `main/workspace`; MCP tools in `card-control/tools/workspace.ts` (`workspace_create|update|pin|list|read|bindings`, `workspace_delete` = approve tier).

**Rules:**
- Items are TEXT (md, html, json), at most 200 KB, at most 100 items. An item is never code of the app and never runs in the app's own window.
- HTML runs in a frame with `sandbox="allow-scripts"` only and the CSP in `shared/workspace-frame.ts`: no network, no storage, no forms, no parent access. The only way out is `postMessage` for a NAMED app value; `resolveBinding` answers only names in `BINDINGS` (read-only: goal, today's work, best jobs and leads). Adding a binding is a security decision: it needs a test.
- Ids are cleaned to `[a-z0-9-]`; no id can name a path.
- An agent's delete waits for the owner's approval; the owner's own Delete click (two clicks) goes straight through.

**Test:** `npx vitest run tests/unit/workspace.test.ts tests/ui/workspace.test.tsx`

**By hand (B-11):** the Workspace page has '＋ New item' (title, kind, Markdown body; saved as the owner's item, shown in every card) and a 'Today newspaper' starter (`shared/workspace-starters.ts`, bound only to names in `BINDINGS`).
