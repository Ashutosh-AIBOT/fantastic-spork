# Architecture research & decisions — Cosmic workstation

Source of truth for the plan: `project-spec/approved/REQUIREMENTS.md` (approved by the client 2026-12-15).
This note summarizes the stack options compared, the data model, the risks and the assumptions, and points to one
ADR per costly decision in `docs/adr/`.

## 1. Product constraints (from the requirements)

| Constraint | Requirement |
|---|---|
| Product | Desktop workstation unifying Slack, Microsoft Teams and WhatsApp Web; isolated sessions per account; AI agent that can read, answer and post |
| Backend | Node.js (≥20.19, 22 LTS) + TypeScript — Electron main process, **no separate server**; IPC between main/preload/renderer |
| Frontend | React 19 + TypeScript renderer (Vite/electron-vite, Zustand, semantic design tokens); desktop UI, not API-only |
| Architecture | Monolith — single Electron app (main + preload + renderer in one repo) |
| Database | Local only — per-profile/card persisted sessions; **no remote database** |
| Sign-in | Per-profile Google account sign-in window + admin gate (username/password in .env) |
| Keys / paid services | NVIDIA NIM API key only, in `.env`, global for the app; no Slack OAuth credentials needed |
| Packaging / OS | Linux (deb, main focus), macOS (dmg/zip), Windows (NSIS) via electron-builder |
| Design | Clean, product-grade, minimal — one design-token file, semantic names, dark mode, ≥4.5:1 contrast, visible keyboard focus; fast and light |
| Done when | App launches; setup wizard (company → profile → optional AI key) works; add a project card; connect Slack/Teams/WhatsApp; sessions stay isolated; AI agent answers from recent messages; AgentWork audits run and report real results |

## 2. Decisions summary

| Decision | ADR | Summary |
|---|---|---|
| Stack | `docs/adr/0001-stack.md` | Electron 44 + React 19 + TypeScript 5.9 + Node ≥20.19 + Vite/electron-vite + Zustand + vitest |
| Database | `docs/adr/0002-database.md` | Local SQLite via `node:sqlite` (built into Node 22); no remote DB; app data in SQLite |
| Auth | `docs/adr/0003-auth.md` | Per-profile Google sign-in window + admin gate (username/password in `.env`) |
| Realtime | `docs/adr/0004-realtime.md` | Electron IPC main↔preload↔renderer + Zustand; no WebSocket server (single-process desktop) |
| Storage / sessions | `docs/adr/0005-storage.md` | Electron session partitions `persist:profile-<id>-<platform>` and `persist:card-<id>-<platform>`; isolated cookies/auth stores |
| Deploy | `docs/adr/0006-deploy.md` | electron-builder: deb (Linux), dmg/zip (macOS), NSIS (Windows); no secrets in installer |
| AI key | `docs/adr/0007-ai-key.md` | NVIDIA NIM API key only, read from env behind an interface; fake only under `tests/` |

## 3. Module boundaries

The app is a single Electron monolith with three process layers and a shared kernel:

```
main process (Node)        preload (context bridge)      renderer (React 19)
----------------           -----------------           -----------------
- profiles / sessions      - window.api (IPC invoke)     - App shell + screens
- platform suites          - expose only safe methods     - Zustand stores
- sync engine + delta store- contextIsolation, nodeIntegration:false
- IPC handlers (validated)                                     - semantic design tokens
- SQLite stores
- agent action engine
- laptop health server
```

Each module has one job and a small public interface. A card, suite or Xomni part imports only itself, `components/` and `shared/` — never a sibling (enforced by `tests/architecture/module-boundaries.test.ts`).

Key folders (from `STRUCTURE.md` / `docs/CODEBASE-MAP.md`):
- `src/main/` — Electron main process: dashboard services, profiles, IPC, storage, trace, company, hubs persistence
- `src/main/profiles/` — session partitions, browser-view manager, Google/cookie sync
- `src/main/storage/` — SQLite stores (profile, company, card, log, tab, cosmos, domain, country)
- `src/main/ipc/` — typed IPC channels (`handle.ts` + feature IPC files)
- `src/preload/` — context bridge exposing `window.api`
- `src/renderer/src/` — React shell: `app/`, `layout/`, `components/`, `platforms/`, `hooks/`, `lib/`, `styles/`
- `src/shared/` — types, contracts, a2a, isolation, keys, powers, card types (shared across processes)
- `src/xomni/` — card agent: chat, memory, powers, actions, delegation, ui
- `src/All-Scrapping/suites-collection/full-control/{slack,teams,whatsapp,agentwork}/` — platform suites
- `src/cards-collection/` — one folder per card type (freelancer, smart-ai, ...)
- `tests/` — unit, ui, contract, audit, architecture

No file in product code exceeds 300 lines (tests ≤ 400 lines), enforced by `tests/architecture/file-size.test.ts`.

## 4. Data flow (sign-in → AI answer → audit)

1. **Launch** — main process starts, runs migrations, seeds SQLite, opens the admin gate / sign-in window.
2. **Admin gate** — username/password checked against `.env` values on the main process (server side of the monolith); no database trust of browser-sent ids.
3. **Profile / company** — user creates or selects a company and a profile; persisted in SQLite (`profile-sqlite-store`, `company-sqlite-store`).
4. **Google sign-in** — per-profile Google sign-in window runs in an isolated Electron partition; credentials never cross profile boundaries.
5. **Add project card** — card record created in SQLite, scoped to profile id.
6. **Connect platform** — Slack / Teams / WhatsApp WebContentsView opened under its own partition `persist:profile-<id>-<platform>` (or `persist:card-<id>-<platform>` for card-scoped); cookies and auth stores isolated per partition.
7. **Ingest messages** — sync engine polls (direct API where tokens available, DOM fallback) and writes normalized messages to the delta store (SQLite + in-memory LRU).
8. **AI answer** — Xomni agent loads the 15 most recent messages (RAG grounding), calls NVIDIA NIM behind an interface reading the key from env, generates a reply, dispatches via the platform suite only when `agentWrite` + policy allow.
9. **Audit** — AgentWork audits run and write real results to SQLite (`log-sqlite-store`); reported in the UI.

Every read/write of a person's data is scoped to that person's profile/card id on the main process; a browser-sent id is never accepted as proof of ownership (see data-isolation standard).

## 5. Data model (local SQLite, `node:sqlite`)

App data lives in SQLite (one database file per user data directory, path from `app.getPath('userData')`). Key stores already present in the codebase:

- `profile-sqlite-store` — profiles (`id`, `displayName`, company id, created/updated)
- `company-sqlite-store` — companies (`id`, `name`, created/updated)
- `card-sqlite-store` — project cards (`id`, profile id, company id, card type, settings)
- `log-sqlite-store` — card run logs, tab activity, system logs, audit results
- `session-partition.ts` — partition names `persist:profile-<id>-<platform>` / `persist:card-<id>-<platform>`

Session data (cookies, logins, message caches) lives in Electron session partitions, **not** in SQLite — this matches the requirement "per-profile/card persisted sessions" and keeps credentials out of the app database.

No remote database, no `localStorage` as database in product code, no mock data outside `tests/`.

## 6. Risks & failure modes

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Platform DOM changes break scraping (Slack/Teams/WhatsApp) | High | High | Dual-engine (direct API + DOM fallback); normalize before storing; surfaced errors in UI |
| Google sign-in / cookies blocked by platform | Medium | High | Isolated partitions per platform; re-auth flow in sign-in window; clear error state |
| NVIDIA NIM key missing or rate-limited | Medium | Medium | Key behind interface; clear "not configured yet" state; never fake success; tests may use a fake only under `tests/` |
| Electron auto-updater / native module breakage on a platform | Medium | Medium | Build per platform in CI; deb as primary Linux target; smoke-test launch on Linux |
| Single-process main blocks UI on heavy sync / AI call | Medium | Medium | Heavy work in background with visible status; timeouts on outbound calls; paginated lists |
| Data leakage across profiles/cards | Low | Critical | Partition-per-session + server-side owner scoping on every IPC/store; two-user isolation tests |
| Bundle size / startup slow | Medium | Medium | Lazy chunks, code split per route, lazy heavy libs; p99 API < 500 ms locally |

## 7. Assumptions

- Node ≥20.19 is available on the developer machine; `node:sqlite` (built into Node 22) is sufficient — no separate DB server or client package needed.
- The only paid service is NVIDIA NIM; no Slack OAuth credentials are needed (per requirements), so no OAuth callback server is required.
- The admin gate is a single-workstation gate (username/password in `.env`), not a multi-user identity system; "per-profile" isolation is profile/card scoping, not SSO.
- The app runs as a local desktop app; there is no remote server to authenticate against, so authorization checks live in the Electron main process on IPC handlers and stores.
- Linux is the primary packaging target (deb); macOS/Windows are best-effort via the same electron-builder config.

## 8. Open questions (need the client / Head-Agent)

- Confirm no Slack OAuth credentials will ever be added (requirements say none needed) — affects whether an OAuth redirect server is ever built.
- Confirm the admin gate credentials in `.env` are acceptable as the sole sign-in control (no database-backed user table).
- Confirm `node:sqlite` (built-in) is acceptable vs adding a SQLite client package.
- Any preferred location for the SQLite database file on each OS (default: Electron `userData`).

## 9. What the Planning-Agent must plan around

- One ticket per page or endpoint group; vertical slices first (thin end-to-end flow, then deepen).
- Every must item in REQUIREMENTS.md needs a ticket; every flow needs an end-to-end test ticket.
- ADRs must exist before the tickets that depend on them (stack, database, auth, realtime, storage, deploy).
- Tests run in one command (`npm test` = vitest); typecheck in one command (`npm run typecheck`); architecture/size guards enforced by `tests/architecture/`.
- The 300-line source file rule and the `tests/` / `fixtures/` / `seed/` rule for fakes must be ticket acceptance criteria.
