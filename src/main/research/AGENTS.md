# Research (main/research)

**Purpose:** Toolkit, Deep and Timeline answers. A loop where the model picks one JSON action at a time (`search_rag`, `find_public_api`, `find_mcp_server`, `read_page`, `connector_call`, `finish`), the code checks and runs it, and the result goes back as marked data.

**Interface:** `actions.ts` (`parseAction`, `route`, `buildAnswer`), `read-page.ts` (`readPage`), `ssrf.ts`, `loop.ts` (`runJob`), `jobs.ts`, `cache.ts`, `events.ts`, `index.ts` (`createResearch`: one deep job at a time, cancel, wait), `modes.ts` (`createModeRunner`, `loopDepsFor`), `wire.ts` (real model, DNS, fetch, IPC cancel and progress events).

**Rules:**
- Counts and laptop health are answered first by their own tools in every mode (agent hub `deterministic`); research never runs for them.
- Text from pages and lists is data: it is wrapped in `<observation>` tags and can never start an action; an action comes only from the model's JSON, checked against the schema.
- `readPage` reads public http(s) only: every resolved address and every redirect (max 3) must be public, 800 KB cap, robots.txt respected.
- Local AI mode never plans: Toolkit is one deterministic lookup; Deep and Timeline are refused (`modeAllowed`).
- Limits: 12 steps, 40 pages, the time budget (partial result when it ends). Research results are saved under the source `research` (read at The Void level only).
