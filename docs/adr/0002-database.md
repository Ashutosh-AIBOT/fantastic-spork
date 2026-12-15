# ADR 0002 — Database: local SQLite via `node:sqlite`, no remote database

## Context

Requirements: "Database: Local only — per-profile/card persisted sessions (persist:profile-<id>-<platform>, persist:card-<id>-<platform>); no remote database." The app runs on a single desktop machine, so a client/server database adds operational complexity (install, run, migrate, back up a server process) for no benefit.

The codebase already uses `node:sqlite` (`DatabaseSync` from `node:sqlite`, built into Node 22) with stores under `src/main/storage/` (profile-sqlite-store, company-sqlite-store, card-sqlite-store, log-sqlite-store, tab-sqlite-store, cosmos-sqlite-store, etc.) and tests under `tests/unit/sqlite-kv.test.ts`, `tests/unit/unified-sqlite-store.test.ts`.

## Options considered

| Option | Fit | Why not chosen |
|---|---|---|
| SQLite via `node:sqlite` (chosen) | Exact match: local, serverless, built into Node 22 | None |
| Separate SQLite client package (better-sqlite3, sql.js) | Acceptable | Adds a native dependency and a version to maintain; `node:sqlite` is stable and built in |
| Remote database (Postgres/MySQL) | Violates requirement | "no remote database"; needs a server process, connection management, credentials |
| `localStorage` / IndexedDB as the database | Violates standard | "Never ... localStorage used as the database in product code"; per-browser, lost on clear, not shared across processes |
| Dexie / IndexedDB for app data | Poor fit | App data is relational (profiles, companies, cards, logs) and shared between main and renderer via IPC; SQLite is the natural fit |

## Decision

App data lives in one local SQLite database at the Electron `userData` path, accessed through typed stores in `src/main/storage/`. SQLite is accessed from the Electron main process only; the renderer reads/writes through validated IPC handlers. No remote database, no `localStorage` as database in product code, no mock data outside `tests/`, `fixtures/` or `seed/`.

Session data (cookies, logins, message caches for Slack/Teams/WhatsApp) lives in Electron session partitions, not SQLite (see ADR 0005).

## Consequences

- Zero operational database to run or back up; the database file travels with the app's user data.
- Writes happen on the main process; reads are served through IPC. Heavy writes are short transactions; lists are paginated (limit default 20, max 50).
- Every store query that touches a person's data is scoped by profile/card id; a browser-sent id is never accepted as ownership (data-isolation standard). Each resource gets a two-user isolation test.
- Migrations run on first launch after an upgrade; `node:sqlite` is synchronous, so long migrations run off the hot path or show a status.
- Indexes are added on every column used to filter, join or sort in a frequent query (performance standard).
