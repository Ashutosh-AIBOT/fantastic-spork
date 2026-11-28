# Agent Toolbox: what exists and how to use it

**Answer modes** (`/fast /toolkit /deep /timeline /budget /api /mcp` in any Xomni chat, chips under the box, same over MCP `ask_xomni({mode})`):
Fast = stored knowledge; Toolkit = + free-API / MCP-server finders + connector; Deep / Timeline = multi-step research with sources (cloud AI only; Timeline gives dated entries in IST). A budget ending gives a labelled partial answer. Counts ("how many cards / sites") and laptop health are always answered first by their own tools, in every mode, with no model call.

**Toolbox dropdown** (every card sidebar): per-card on/off for Free APIs, MCP servers, GitHub connector (read-only), Deep research. The master switch lives in the Toolbox settings; when it is off all switches are disabled. "Download the lists" fetches the two public README lists (plain text, nothing about you is sent).

**Safety:** page text and list text is data in `<observation>` tags and can never start an action; `read_page` only reads public http(s) (every address and redirect checked, robots.txt respected); nothing is installed or run from the lists; the connector is read-only by policy and off by default; keys go through the encrypted KeyStore only.

**Not done yet:** a settings screen for the GitHub token (enter it through Keys & access; the connector reads it from the KeyStore), the update pipeline UI (the core is in `src/main/toolbox/updater`), Hermes↔Xomni ACP bridge.

Tests: `tests/unit/{research,toolbox,card-control}`, `tests/ui/{answer-mode-bar,toolbox-dropdown}.test.tsx`.
