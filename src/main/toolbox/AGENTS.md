# Toolbox (main/toolbox)

**Purpose:** The agents' local look-up shelves: the free public APIs list and the MCP servers list as keyword indexes (SQLite FTS5, name weighted), the Toolbox switches, and (later tasks) the update pipeline and the connector. Everything is local; nothing here fetches, installs or runs a third-party tool.

**Interface (`index.ts`):** `createToolbox(dir)` → `findApi`, `findMcp`, `settings`/`setSettings`, `load(kind, markdown)` (the update pipeline calls it after its checks). `appToolbox(userData)` gives the app's single instance (`<userData>/toolbox`). The MCP tools `find_public_api` / `find_mcp_server` are in `card-control/tools/toolbox.ts` and are card-pack tools.

**Rules:**
- Catalog text is data. Descriptions are stored and returned as plain strings with a data note; they are never followed. Promo rows (campaign-tagged links) are dropped by the parser.
- The global switch (`enabled`) and each tool switch default on, except the connector, which defaults off.
- Snapshots are written atomically (`atomicWriteFileSync`).
