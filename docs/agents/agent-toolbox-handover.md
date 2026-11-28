# Agent Toolbox: what exists and how to use it

**Answer modes** (`/fast /toolkit /deep /timeline /budget /api /mcp` in any Xomni chat, chips under the box, same over MCP `ask_xomni({mode})`):
Fast = stored knowledge; Toolkit = + free-API / MCP-server finders + connector; Deep / Timeline = multi-step research with sources (cloud AI only; Timeline gives dated entries in IST). A budget ending gives a labelled partial answer. Counts ("how many cards / sites") and laptop health are always answered first by their own tools, in every mode, with no model call.

**Toolbox dropdown** (every card sidebar): per-card on/off for Free APIs, MCP servers, GitHub connector (read-only), Deep research. The master switch lives in the Toolbox settings; when it is off all switches are disabled. "Download the lists" fetches the two public README lists (plain text, nothing about you is sent).

**Safety:** page text and list text is data in `<observation>` tags and can never start an action; `read_page` only reads public http(s) (every address and redirect checked, robots.txt respected); nothing is installed or run from the lists; the connector is read-only by policy and off by default; keys go through the encrypted KeyStore only.

**Connector:** GitHub read-only is built into the app (api.github.com only, 5 read actions, writes need approval and are off). Save the token on the card's Connectors page; it is encrypted with the OS key store and never sent back to the window.

**Verified live:** the real public-apis list parses to 2,483 APIs (51 categories), awesome-mcp-servers to about 5,000 servers; `read_page` read example.com and Wikipedia and refused 169.254.169.254.

**Gateway:** open-connector (1,736 services, 22,388 actions) is built from the checked download as the Docker image `cosmic-open-connector:current` and runs only on 127.0.0.1:3000 (1 GB, 1 CPU, no capabilities, read-only root, as your user), started when a call needs it. Reads run; writes are refused. Data and tokens: `~/Desktop/Cosmic-Work/10-opensource/toolbox-sources/gateway-data`. Credentials for a service are added in its console at http://127.0.0.1:3000.

**Not done:** Hermes↔Xomni ACP bridge; a run against the real NVIDIA model (needs your key and the app running).

Tests: `tests/unit/{research,toolbox,card-control}`, `tests/ui/{answer-mode-bar,toolbox-dropdown}.test.tsx`.
