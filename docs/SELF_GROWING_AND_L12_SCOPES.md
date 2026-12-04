# Cosmic Browser: Self-Growing Architecture, Hierarchy MCPs & L12 Scope Matrix

> **Audience**: Coding agents, MCP agents, and maintainers. Everything below reflects implemented, tested modules on branch `feat/self-growing-browser-computer-use`.

---

## 1. Cosmic Hierarchy (`L1`–`L12`) & Whole-Hierarchy Controller MCPs

| Level | Blueprint | System Mode Schedules | MCP Scope |
| :--- | :--- | :--- | :--- |
| **L1** | The Void | *None* (`LEVEL_SYSTEM_SCHEDULES.L1 = []`) | Full tools (`president`) |
| **L2** | Void Instance (`Void 01`) | Count galaxies & cosmic discoveries (Daily) | `cardPack: true` |
| **L3** | Galaxy (`Milky Way`) | Scan galaxy star systems & research (Daily) | `cardPack: true` |
| **L4** | Spiral Arm (`Orion Spur`) | Check spiral arm star sectors (Daily) | `cardPack: true` |
| **L5** | Star System (`Solar System`) | Check explored planets & life status (Daily) | `cardPack: true` |
| **L6** | Celestial Body (`Earth`) | Check Earth observer & regional pulse (`2h–2h30m` jitter) | `cardPack: true` |
| **L7** | Observatory (`WorldEScrapers`) | Distinct per-scraper schedules (`world-jobs`, `world-news`, `2h–2h30m` jitter) | `cardPack: true`, OR **Observer Whole-Hierarchy Controller MCP** (`--hierarchy observer`) |
| **L8** | Identity (`Earthly Identity`) | **Runs FIRST** on launch & `powerMonitor` wake: centralized whole-laptop scan → Workspace | `cardPack: true`, OR **Identity Whole-Hierarchy Controller MCP** (`--hierarchy identity`) |
| **L9** | Workspace / Company | Relays Earthly Identity scan verdict to Profile Home (`startup`) | `cardPack: true` |
| **L10** | Profile / Account | `2h–2h30m` profile-wide progress delta; **Browser Use allowed** | `cardPack: true` + `browser_use_*` |
| **L11** | Profile Home | Whole-day schedule init + Earth→Workspace handoff + **MyGoals** Today-first UI; **Browser Use allowed** | Full tools (`president`) + `browser_use_*` |
| **L12** | Project Card | Domain execution check (`2h–2h30m` jitter) | Strictly scoped by `card-roles.ts` (see Section 2) |

### Whole-Hierarchy Controller MCPs
- **Observer Controller (`L7`)**: `cosmic-observer-controller` (`node scripts/cosmic-card-mcp.mjs --card <id> --hierarchy observer`) — controls `L7` and all descendant cards (`L7`–`L12`).
- **Identity Controller (`L8`)**: `cosmic-identity-controller` (`node scripts/cosmic-card-mcp.mjs --card <id> --hierarchy identity`) — controls `L8` and all descendant cards (`L9`–`L12`), never sibling Identities.
- Implemented in `src/main/card-control/registry.ts`, `src/main/card-control/http.ts`, `src/main/card-control/tools/hierarchy.ts`, `src/main/laptop/mcp-connect.ts`, and `CardMcpPage.tsx`.

---

## 2. L12 Project Card Scopes, Limits & Skill Isolation (`src/shared/card-roles.ts`)

Every `L12` card has hard server-side boundaries enforced in `toolAllowed()` (`src/main/card-control/registry.ts`) and resolved via `resolveAppCardWithProjects()` (`src/main/card-control/wire.ts`):

| Property | Profile Cards (`L10` / `L11`) | `💻 Freelancer Coding Project` (`L12`, `freelance` / `freelancer`) | All Other `L12` Project Cards |
| :--- | :--- | :--- | :--- |
| **`canReadWorld`** | `true` (shared `world-*`, `wl-*`, `research:public`) | `true` (shared world truth only) | `true` (shared world truth only) |
| **`canReadSiblingCards`** | `true` (`L11`) | **`false`** (strictly isolated) | **`false`** (strictly isolated) |
| **`canUseBrowser` (`browser_use_*`)** | **`true`** (isolated Playwright/Chromium) | **`false`** (blocked on all `L12`) | **`false`** (blocked on all `L12`) |
| **`canUseComputerUse` (`computer_use_*`)** | **`false`** | **`true` (EXCLUSIVE)** (`tier: 'approve'`, `run_shell` off) | **`false`** |
| **Memory Wing (`MemPalace`)** | `person:<personId>` / `world` | `card:<cardId>` | `card:<cardId>` |
| **Guardrails File** | `~/.cosmic/card-guardrails/<id>.md` | `~/.cosmic/card-guardrails/<id>.md` | `~/.cosmic/card-guardrails/<id>.md` |

### L12 Domain Mapping (`workDomain`) & Denied Tools
- **`pm`** (`saas_startup`, `company_creation`, `business`, `web_agency`, `seo_agency`): Denied `clean_laptop_cache`, `sandbox_test_repo`, `promote_sandbox_item`, `discard_sandbox_item`, `vault_backup`, `sync_workshop_repo`, `execute_cleanup`, `hierarchy_overview`, `hierarchy_run_all_schedules`.
- **`dm`** / **`content`** (`social_media`, `newsletter`, `content_creation`, `youtube_channel`, `podcast`, `blog_writing`): Denied `ask_card_agent`, `run_card_agent_task`, `clean_laptop_cache`, `sandbox_test_repo`, `promote_sandbox_item`, `discard_sandbox_item`, `vault_backup`, `hierarchy_overview`, `hierarchy_run_all_schedules`, `system_mode_run_queue`, `system_mode_run_delta`, `system_mode_set_enabled`.
- **`trading`** (`auto_trading`, `crypto_trading`), **`jobs`** (`auto_job_apply`, `freelancer`), **`security`** (`bug_bounty`), **`research`** (`research_study`, `knowledge_scraper`), **`general`**: Use `LEAF_DENIED_TOOLS` (same strict boundary as `dm`).

---

## 3. Core Subsystems Added / Upgraded

1. **System Mode (`src/shared/system-mode.ts`, `src/main/system-mode/`)**:
   - Auto-starts on app launch and `powerMonitor` (`resume` / `unlock-screen`) wakeups.
   - `L8` Identity runs **first** (centralized laptop scan → `L9` Workspace → `L11` Profile Home).
   - Non-blocking busy queue (`processQueueStep`) defers busy tasks (`+2m` retry) and runs ready tasks immediately with **120–150m per-card jitter**.
   - **2h–2h30m Delta Analyzer** (`delta-analyzer.ts`) logs *only* new improvements since `cardLastAnalyzed[cardId]` into **MyGoals → Today System Logs** (`MyGoalsSystemSection.tsx`).
2. **MyGoals Today-First UI (`src/renderer/src/components/smart-ai/person/MyGoals*.tsx`)**:
   - Auto-selects local `todayIso` (`YYYY-MM-DD`) on open instead of `days[0]`.
   - **The Goal**, **Year**, **Month**, and **Week** cards start collapsed by default with `Expand ▾` toggles and responsive overflow-safe CSS (`my-goals.css`).
3. **Self-Growing Memory, RAG & Evening Research (`src/main/laptop/self-growing-boot.ts`)**:
   - **MemPalace Bridge** (`src/main/mempalace-bridge/`): Wing-isolated verbatim recall (`memory_recall`, `memory_remember`).
   - **Field Criteria & Dual-Axis Timeline** (`src/main/knowledge/field-criteria.ts`, `person-timeline.ts`, `store.ts`): `published_at` Event Time + `first_seen_at`/`last_seen_at` System Time + `item_versions`.
   - **Cache-First RAG Gate → Browser Escalation** (`src/main/knowledge/research-gate.ts`, `src/main/research/browser-read.ts`): Checks `catalog.db` + MemPalace before launching isolated Playwright/Chromium; sanitizes external text (`DATA_NOTE`).
   - **Goal-Driven `WorldEScrapers` Subscriptions** (`src/main/card-runtime/goal-subscriptions.ts`, `src/main/website-scrapers/ipc.ts`): Watches `MyGoalsStore` targets and registers child `GoalScrapeSpec` jobs in `goal-jobs.json`.
   - **Per-Card Randomized Evening Log Research** (`src/main/mirror/card-evening-research.ts`): Runs jittered `19:00–22:30` daily log research (`card-activity`, `scrapeRuns`, `appLogs`, `traces`) for `L11`/`L12` cards, proposing improvements via `ApprovalQueue` and saving lessons to `knowledge-desk` + MemPalace.
4. **Xomni Voice (`src/main/xomni-voice/`, `src/renderer/src/components/xomni-voice/`)**:
   - Clean circular Mic button beside Send in `ScopeChatComposer` across all engines, using `faster-whisper` (`ffmpeg` → 16 kHz mono PCM) / Groq STT, Groq / NVIDIA NIM LLM fallback, and `edge-tts` + `piper` offline TTS.


## 6. Multi-Layer Self-Evolution, Xomni Workspace Files & MCP Access Control

1. **Strict 5-Gate Promotion Bar (`src/main/skills-evolution/promotion-gate.ts`)**:
   - Required before any skill is promoted to a parent: non-empty `{ cue, lesson, evidence }`, `trajectoryClosed === true`, non-triviality check, `fellBack === false`, and `verifiedRuns >= 1` (`L12 -> L11`) or domain-general with `>= 2` child cards / `>= 3` closed trajectories (`L11 -> L10/L8`, rejecting any `containsPrivatePersonData`).
2. **Parent-Gated Distribution & Persistent Vault (`vault-store.ts`, `parent-distributor.ts`, `archive-on-delete.ts`)**:
   - Child cards never push directly to siblings. They submit to the parent agent, which persists approved skills in `~/.cosmic/skills-vault/` (surviving card deletion via `trash_profile_project`, `delete_profile_project`, and `card-trash-sweeper.ts`) and asks matching active child cards via `ask_card_agent`.
   - **Precedence**: `Local Card Rules (guardrails.md + custom-rules.md) > Inherited Parent Skills (inherited-skills.md)`.
3. **Xomni Workspace Sidebar Pages (`L1`–`L12`)**:
   - **🧪 Xomni Workspace** includes `🧬 Skills & Evolution`, `🩺 Issues & Improvements`, and `📁 Agent Files`.
   - External MCP agents can **READ** core Xomni files (`xomni_files_list`, `xomni_file_read`), receive `403 read_only_for_mcp` on writes to core files, and can only append proposals to `mcp-suggestions.md` via `xomni_suggest_rule`.

## 7. Reference GitHub Repositories (Used / Not Used)

| Repository | Status | What Was Used (or Why Not Used) |
| :--- | :--- | :--- |
| `https://github.com/google-research/harness2.git` | **Used (Patterns)** | 8-component harness taxonomy, `{cue, lesson, evidence}` Experience Library, non-triviality check, and `fellBack` regression gate. |
| `https://github.com/EverMind-AI/EverOS.git` | **Used (Patterns)** | Markdown-first source of truth + JSON index for ranking, trajectory closure gate, `source_case_ids` lineage, and `retired` frontmatter flag (recommended design). |
| `https://github.com/ANative-Lab/EvoAgentX.git` | **Partial (Patterns)** | Async HITL approval gate (`ApprovalQueue`) and niche-per-`cardType` archive pattern (`MapElites`). Python workflow engine not used. |
| `https://github.com/mem0ai/mem0.git` | **Partial (Patterns)** | `PROCEDURAL` memory separation for reusable skills and server-side scope enforcement. Runtime vector store not used. |
| `https://github.com/iSEngLab/Awesome-Self-Evolving-Coding-Agents.git` | **Not Used** | Curated survey / paper list only. |
| `https://github.com/selfimproving-agent/Awesome-Self-Improving-Agents.git` | **Not Used** | Curated survey / paper list only. |
| `https://github.com/MemPalace/mempalace.git` | **Used (Patterns)** | Wing/hall/room isolation structure implemented natively in TS (`src/main/mempalace-bridge/`). Full Python repo not needed at runtime. |
| `https://github.com/snakers4/silero-vad.git` | **Used** | Local Silero VAD WASM (`@ricky0123/vad-web` staged in `src/renderer/public/vad/`) for human voice detection. |
| `https://github.com/pipecat-ai/smart-turn.git` | **Used** | `smart-turn-v3.2-cpu.onnx` (`8 MB` int8) in `src/main/xomni-voice/smart-turn.ts` for natural time-gap / turn-end detection. |
| `https://github.com/k2-fsa/sherpa-onnx.git` | **Used** | `sherpa-onnx-node` (`sherpa-onnx-whisper-small` int8 STT + `kokoro-multi-lang-v1_0` offline fallback TTS). |
| `https://github.com/rany2/edge-tts.git` | **Used** | Primary unified bilingual TTS (`hi-IN-MadhurNeural` for English, Hindi & Hinglish). |
| `https://github.com/TEN-framework/ten-vad.git` | **Not Used** | Evaluated for VAD; chose `snakers4/silero-vad` + `pipecat-ai/smart-turn` for Node/Electron WASM compatibility. |
| `https://github.com/ggerganov/whisper.cpp.git` | **Not Used** | Evaluated for STT; chose `k2-fsa/sherpa-onnx` for unified C++ ONNX STT + Kokoro TTS in one Node package. |
| `https://github.com/thewh1teagle/kokoro-onnx.git` | **Partial** | Used via `sherpa-onnx`'s `kokoro-multi-lang-v1_0` ONNX package (`sherpa-engine.ts`) as offline TTS fallback. |
