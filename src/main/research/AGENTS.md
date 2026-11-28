# Research (main/research)

**Purpose:** Toolkit, Deep and Timeline answers. A model picks one JSON action at a time; the code checks and runs it; results go back as marked data. Counts and laptop health never come here: the hub answers them with their own tools first, in every mode.

**Interface (`index.ts`):** `createResearch(db, loopFor)` (jobs, one at a time, cache, progress events, cancel), `runJob`, `readPage`, `parseAction`/`route`/`buildAnswer`, `createModeRunner`, `wireResearch` (real model, knowledge, toolbox, pages; the only file here that touches Electron).

**Rules:**
- Page text and tool results are data: wrapped in `<observation>` tags, never able to start an action. Only the model's JSON, validated by `parseAction`, does.
- `readPage` allows http(s) only, checks every resolved address and every redirect hop (private, loopback, link-local refused), 3 redirects, 800 KB, robots.txt.
- Limits: 12 steps, 40 pages, the time budget (partial answer when it ends); Toolkit 6 steps and no page reading.
- Answers keep only sentences that cite a real observation and links an observation contained.
- Research results are saved under the source `research` (read at The Void level only), never into a card's sites.
