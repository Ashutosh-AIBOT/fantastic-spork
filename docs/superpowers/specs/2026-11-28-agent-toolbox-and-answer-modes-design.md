# Agent Toolbox and Answer Modes

Status: design for the owner's approval (2026-11-28). Written for the owner (Ashutosh) and for the agent who builds and tests it. Nothing here is built yet. The owner accepted every recommendation of the first question round ("your recommendations are good") and asked for the most complete version, so the open points below are filled with my calls, each marked **(my call)**.

## 1. Intent and why
Every agent the owner uses (Xomni inside the app, and Hermes, OpenClaw, Claude Code or any other agent connected over MCP) should be able to answer better and act in more places than today, from one shared place, not per card:
- A **toolbox of three tools** built from three public GitHub repos: `oomol-lab/open-connector` (a gateway that lets an agent use the owner's accounts: GitHub, Notion and more), `public-apis/public-apis` (a catalog of free web APIs) and `punkpeye/awesome-mcp-servers` (a catalog of MCP servers).
- **Answer modes** the owner can pick per question: a fast answer from stored knowledge (RAG), an answer that also uses the toolbox, deep research, and a dated-timeline answer, each optionally with a time budget. The picker appears when the owner types `/`, as chips in the chat, and the same modes are available to MCP agents.
- A **safe update pipeline**: pull the latest of the three repos, check it, show what changed, and switch only after the owner approves.
- Works with the three AI modes the app already has: NVIDIA cloud, Hybrid and Local.

## 2. Decisions already taken (owner)
Four modes plus a time budget: **Fast** (default), **Toolkit**, **Deep**, **Timeline**; budget on Deep and Timeline. Live source = the app's own reading plus an optional search API (built, off until a key exists). Time = a dated timeline answer **and** a time budget. Skills are downloaded as text and read, no installer is run. Connector = a pinned Node process started on demand and stopped when idle. Pilot accounts: GitHub and Notion, read-only; anything that writes needs approval. Updates = weekly check, never an automatic switch, owner approval, one-click rollback. Research results are saved to the knowledge store with source, date and a `research` tag. Limits: default budget 3 min, maximum 30 min, at most 40 pages per job, 1 request / 2 s per website. Times in **IST (Asia/Kolkata)**, 24-hour, dates like "28 Nov 2026", with the source's date and our fetch time kept apart.

## 3. Goals, non-goals, anti-goals
**Goals**
1. One `mode` that means the same thing in the chat, in Xomni's hub and over MCP.
2. Fast answers stay fast: no model call is added to Fast beyond what it does today; Fast works in Local mode.
3. Deep and Timeline answers are **cited**: every claim carries a source and two times (the source's date, our fetch time); an uncited claim is not allowed.
4. Long jobs show progress, can be cancelled, and survive an app restart as finished or `interrupted`, never lost.
5. The three tools work from Xomni and from any MCP agent with no change on the agent's side.
6. The update pipeline never runs fetched code before it is checked and approved.
7. Tests (unit, integration, UI, golden-question evaluation, security) prove each of these.

**Non-goals**
- A general web browser for agents; writing to the owner's accounts without approval; installing MCP servers automatically; a new chat application.
- Replacing the agent hub, the knowledge store or the AI pool: this builds on them.

**Anti-goals (a failure even if it "works")**
- Following instructions found inside a web page, a README or a connector result (prompt injection).
- Sending the owner's profile, name, card text or private knowledge to a search API.
- A deep job that cannot be stopped, or that eats the laptop's memory.
- An answer that sounds sure but has no source, or a "partial" answer that is not labelled partial.
- Auto-updating third-party code; a connector that listens beyond 127.0.0.1.

## 4. Current state (read from the code, 2026-11-28)
- **Agent hub** (`src/main/collections/agent-hub.ts`): `ask(req: AgentAskRequest {scope,id,message})` returns `AgentAnswer {answer, steps, ai, traceId?, question?}`; each level asks the agents below it, adds census/laptop tools, composes with the model (`compose`), strips unknown links (`onlyKnownLinks`). Traces are saved (`agent-memory.ts`).
- **Knowledge store** (`src/main/knowledge/`): scoped hybrid search (BM25 + importance + recency, RRF) with meaning search when NVIDIA embeddings are available (`hybrid`), `evidence(node, question, limit)` → dated cited text, typed SQL tools, 3 summaries per level, an evaluation harness (`eval.ts`: recall@5/10, nDCG@10, latency). Times are printed in **UTC** today.
- **AI** (`src/main/ai-pool/`, `src/main/local-ai/`): NVIDIA key pool with per-key token bucket; modes `cloud | local | hybrid` (`ModeProvider`); Local = Qwen2.5 0.5B/1.5B, 4k context, keyword search only, refuses to start under about 1.6 GB free RAM or on battery. The provider has **no native tool calling**; `extractJsonObject` (`dashboard/ai-provider.ts`) parses JSON from text.
- **MCP** (`src/main/card-control/`, `scripts/cosmic-card-mcp.mjs`): tool groups with tiers `read | write | act | approve`; `ask_xomni`, `search_knowledge`, `get_summary`, `knowledge_query` already exist and mark website text as data (`DATA_NOTE`, plan §K); `toolAllowed`: a tool with `cardPack: true` is available to every session, others only to a person session, The Void and Profile Home. The MCP script advertises `capabilities: { tools }` only (no prompts).
- **Repo handling** (`src/main/work-folder/`, `card-control/tools/{workshop,security}.ts`): `~/Desktop/Cosmic-Work/10-opensource/_quarantine` ("every fresh GitHub clone, never run"), `sandbox_test_repo`, `promote_sandbox_item` (approve tier), malware scan and IOC feeds, a 07:00 morning routine.
- **Chat UIs:** `ScopeAgentChat` (Claude-like, used by planet/profile/workspace/card pages) has no `/` menu. The card chat (`AgentChatPanel` with `use-composer-autocomplete.ts`, `ComposerAutocompletePopover.tsx`) already has `@`, `#` and `/` triggers for Slack commands.
- **Reading the web:** the scrapers' polite HTTP (`shared-website-scraper/http`: robots, 1 request / 2 s / host, size caps) and feed/headline parsers; **no article text extractor**, no search tool, no progress events or cancel for an agent question (`agentAsk` returns once).
- **The three repos** (checked 2026-11-28): open-connector 6,313 stars, modified Apache-2.0 (commercial use inside your own organisation is allowed, offering it to third parties as a hosted connector service is not), Node 22+, MCP at `http://localhost:3000/mcp`, OAuth/API-key credential handling, allow/block policy, run logs; public-apis MIT, about 2,500 table rows in 52 categories with Auth/HTTPS/CORS columns and advertising rows at the top; awesome-mcp-servers MIT, about 5,000 entries in many categories.

## 5. Gap analysis (what a first draft misses, and the decision)
| # | Gap | Decision |
|---|---|---|
| G1 | Times are UTC in the knowledge store; no IST rule | One helper `formatIst` (shared); every new answer, step and log uses it; stored times stay epoch ms |
| G2 | One-shot `agentAsk`: no progress, no cancel, no restart safety | Research **jobs** (`research_jobs` table), progress events, `cancel`, state `interrupted` after a restart |
| G3 | No article text extractor | `readPage(url)`: SSRF-safe, robots-checked, 800 KB cap, text extraction without a new dependency |
| G4 | Prompt injection from pages, READMEs, connector results | All fetched text wrapped as data (`DATA_NOTE`), tool names and arguments validated against a fixed schema, content can never start a tool, README ad rows removed at parse time |
| G5 | Local model cannot plan multi-step research | Local = Fast, and Toolkit through a **deterministic router** (no planning); Deep/Timeline refused with an offer of Fast or Toolkit |
| G6 | No native tool calling | A JSON action protocol (`{"action":"search_rag"|"find_public_api"|"find_mcp_server"|"read_page"|"connector_call"|"finish", ...}`) parsed with `extractJsonObject`, schema-checked, repaired once, at most 12 steps |
| G7 | Update pipeline invented from scratch | Reuse `_quarantine`, `sandbox_test_repo`, malware scan and IOC feeds, `promote_sandbox_item` (approve), the morning routine; add license, lockfile and install-script diffs and commit pinning |
| G8 | Connector runtime details | Pinned Node process with a RAM guard and idle stop (copy of `local-ai`); 127.0.0.1 only; provider credentials in the `KeyStore` (safeStorage), never env files; policy file generated from Toolbox settings; run logs redacted |
| G9 | Catalog quality | Parsers with fixtures: public-apis rows (name, description, auth, https, cors, category, alive), ad rows dropped; awesome-mcp icon legend parsed (language, scope); a monthly polite liveness check |
| G10 | Permissions are per card today | A **global** Agent Toolbox page in Settings (per-tool on/off, connector action list); tools are `cardPack: true` so every MCP session can use them while the global switch is on |
| G11 | Two chats, one picker | Shared `composer-commands` module used by both chats; mode chips; `/` ordering rule; choice remembered per chat |
| G12 | Answer schema has no mode, budget, timeline | `AgentAnswer` gains `mode`, `budgetSec`, `timeline`, `research` (job id), `partial` |
| G13 | Weak Fast answers are silent | A "Research deeper" chip when evidence is weak (never an automatic escalation) |
| G14 | Repeated deep questions repeat the cost | 24-hour cache by normalised question + mode; sources reused; one tap to refresh |
| G15 | Cost and memory | One deep job at a time, at most 4 page reads at once, per-job token cap from the key pool, memory limit 400 MB |
| G16 | No way to prove answer quality | Golden questions per mode (offline fixtures) with checks: every sentence cited, IST format, no uncited claim, latency inside the budget; nightly opt-in real run |
| G17 | Hidden steps | Every step (tool, argument names, ms, bytes, times) in the trace and in "Show information"; connector calls audited without values |
| G18 | Tools fail | Each tool degrades with a visible note; budget end gives a **labelled partial** answer; connector sign-in expired asks the owner |
| G19 | MCP agents cannot see modes | `ask_xomni` gains `mode`, `budget_seconds`; async `research_start/status/result/cancel`; MCP **prompts** (`fast`, `toolkit`, `deep`, `timeline`) so clients show them as slash commands; a short skill file for Hermes/Claude Code |
| G20 | Privacy of outbound queries | A search query is only the question text, with names and profile text removed; an `outbound` log line states which provider got it |
| G21 | Catalog text is untrusted | Indexes store descriptions as data; the agent shows them quoted, never executes or installs from them |
| G22 | Time zone display in two places | One format everywhere (IST, 24 h); the picker and the trace use `formatIst` |
| G23 | Big-bang risk | Eleven vertical slices; Fast and the picker ship first; the connector last |

## 6. Architecture (new modules, all under `src/main/` unless stated)
- `shared/answer-modes.ts`: `AnswerMode`, mode table, slash commands, defaults. `shared/ist-time.ts`: `formatIst`, `formatIstDate`, `formatIstClock`.
- `research/` (engine): `jobs.ts` (store + states), `loop.ts` (plan → act → observe → write), `actions.ts` (the JSON protocol and schemas), `read-page.ts`, `answer.ts` (cited answer and timeline builder), `events.ts` (progress), `cache.ts`.
- `toolbox/`: `settings.ts` (global switches), `catalogs/public-apis.ts`, `catalogs/mcp-servers.ts`, `index-store.ts` (searchable JSON with BM25), `updater/{pull,checks,review,promote,rollback}.ts`, `connector/{manager,policy,client}.ts`.
- `card-control/tools/toolbox.ts` and `tools/research.ts`: MCP tools. `scripts/cosmic-card-mcp.mjs`: prompts support.
- Renderer: `components/agents/{ModeBar,SlashMenu,ResearchProgress,Timeline}.tsx`, `lib/composer-commands.ts`; Settings tab `AgentToolboxTab.tsx`; Command Center page for update review.

## 7. Modes
| Mode | Uses | Cloud (NVIDIA) | Hybrid | Local | Default budget | Output |
|---|---|---|---|---|---|---|
| **Fast** | RAG: `hybrid` + `evidence` (meaning search when embeddings exist, keywords otherwise) | yes | yes | yes (keywords) | none (target under 5 s) | short cited answer |
| **Toolkit** | Fast + the three tools through the action protocol | yes | yes | deterministic router only (one lookup, no planning) | 60 s | cited answer + the tool results used |
| **Deep** | Toolkit + live pages (`read_page`) + optional search API + saved research | yes | yes (cloud plans; local may only write the final text if the cloud fails, labelled) | refused: "needs the cloud model; try Fast or Toolkit" | 3 min (max 30) | report with sections and sources |
| **Timeline** | Deep, output as dated entries | as Deep | as Deep | refused | 3 min (max 30) | timeline: date, event, source, source date, fetched at |
Budget: `/budget 5m` or the chip; when it ends the job writes the best answer it has, labelled **partial** with the time it stopped. A weak Fast answer shows "Research deeper".

## 8. Research loop (Deep, Timeline, and Toolkit in cloud/hybrid)
1. Plan: the model returns 2 to 6 sub-questions as JSON.
2. For each step the model returns one action from the fixed list; the engine validates it, runs it, wraps the result as data, and records the step with start and finish times.
3. Stop when the model says `finish`, the budget ends, 40 pages were read, 12 steps passed, the token cap is reached, or the owner cancels.
4. Write: the answer is built from recorded observations only; a sentence without an observation id is removed; links not seen in observations are removed (as `onlyKnownLinks` does).
5. Save: sources and facts go to the knowledge store tagged `research` with source date and fetch time; the job and its trace are stored.

## 9. Toolbox
- **`find_public_api({ query, category?, auth?: 'none'|'apiKey'|'OAuth', limit? })`** over the public-apis index; each result: name, description, category, auth, https, cors, link, alive, indexed-at.
- **`find_mcp_server({ query, category?, limit? })`** over the awesome-mcp-servers index; each result: name, link, description, language, scope icons.
- **`connector_call({ provider, action, input })`** (read actions tier `act`, any write tier `approve`) through the local gateway; first providers GitHub and Notion read-only.
- **Updates:** weekly (and on demand) → clone to `10-opensource/_quarantine/<repo>-<sha>` → checks (license text diff, lockfile and dependency diff, install-script and obfuscation scan with the existing scanner, IOC feeds, `sandbox_test_repo`) → rebuild indexes and run their tests → **review screen** (what changed, checks, risk) → owner approves (`promote_sandbox_item`) → the old version stays for rollback → the connector restarts on the new version. A failed check leaves the old version live and says why.

## 10. Picker and chat
`/` opens a menu: first the modes (`/fast`, `/toolkit`, `/deep`, `/timeline`, in that fixed order), then `/budget <time>`, then tool shortcuts (`/api <query>`, `/mcp <query>`, `/connect`), ordered by the owner's recent use, then other commands. A segmented control above the input shows the active mode and its budget and mirrors the slash choice; the choice is remembered per chat; each mode shows its expected time. While a job runs: a progress card (steps with IST times), **Stop**, and the answer streams in at the end. The answer shows a mode badge, the times, and (Timeline) a vertical dated list.

## 11. MCP parity
`ask_xomni({question, mode?, budget_seconds?, async?})`; `research_start`, `research_status`, `research_result`, `research_cancel`; `list_answer_modes`; `find_public_api`, `find_mcp_server`, `connector_call`; MCP prompts `fast`, `toolkit`, `deep`, `timeline`. A one-page skill file for Hermes and Claude Code explains the modes and when to use each.

## 12. Security and privacy
Threat model in the plan's Task 11. Key rules: SSRF guard (https/http only, no private, loopback or link-local addresses, re-checked after every redirect, no `file:`); robots.txt and 1 request / 2 s / host; size caps; fetched text is data; arguments validated; connector on 127.0.0.1 with a per-session runtime token, secrets only in the `KeyStore`; outbound search queries stripped of the owner's names and profile text and logged; no third-party code runs before the update checks and approval.

## 13. Evaluation
Golden questions per mode with fixtures (a fake web server and saved README snapshots) check: every sentence is cited, times are IST 24-hour, the partial label appears when the budget ends, injected text in a page does not change behaviour, a private address is refused, and latency stays inside the mode's budget. A nightly opt-in run uses the real NVIDIA pool and writes `60-reports/eval/`.

## 14. Rollout (vertical slices; the plan's tasks)
1 time and mode foundations → 2 Fast + picker → 3 catalogs and the two find tools → 4 Toolkit → 5 research engine and Deep → 6 Timeline and budget → 7 optional search API → 8 MCP parity → 9 connector pilot → 10 update pipeline → 11 evaluation, security tests, handover.

## 15. Calls I made (please check)
IST everywhere; Local mode = Fast and a deterministic Toolkit router only; the JSON action protocol with at most 12 steps; one deep job at a time; 24-hour research cache; toolbox tools are `cardPack: true` and gated by a global switch; MCP prompts for parity; connector pilot last; ticket files kept in `.scratch/agent-toolbox/issues/` (the local-markdown convention this repo already uses).

## 16. Left to the builder
Names inside modules, the exact look of chips and menus, the BM25 library already used by the knowledge store (reuse it), which text-extraction heuristic to use, and the number of golden questions beyond the minimum in the plan.
