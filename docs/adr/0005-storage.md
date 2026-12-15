# ADR 0005 — Storage & sessions: per-profile/card Electron session partitions

## Context

Requirements: "Database: Local only — per-profile/card persisted sessions (persist:profile-<id>-<platform>, persist:card-<id>-<platform>); no remote database." Platform sessions (Slack, Teams, WhatsApp Web cookies and logins) must be isolated per profile and per card so a client's credentials and messages never leak to another client.

The codebase already implements this: `src/main/profiles/session-partition.ts` defines `partitionForProfile(profileId, platform)` → `persist:profile-<id>-<platform>`, and `src/main/profiles/card-session-registry.ts` defines card-tab partitions `persist:card-<id>-web`. Tests `tests/unit/session-partition.test.ts` and `tests/unit/card-session-partition-isolation.test.ts` verify the naming and isolation.

## Options considered

| Option | Fit | Why not chosen |
|---|---|---|
| Electron session partitions named `persist:profile-<id>-<platform>` / `persist:card-<id>-<platform>` (chosen) | Exact match to requirements; already implemented | None |
| One shared Electron session for all platforms | Violates isolation | Cookies/logins would cross platform and profile boundaries |
| Per-profile partition only (no per-card split) | Partial | Meets profile isolation but not card-scoped isolation; card tabs need their own partition |
| Cookies/localStorage in the renderer | Violates standard | Not shared with main process; lost on clear; not the specified partition scheme |

## Decision

- Each platform session for a profile runs in its own Electron session partition: `persist:profile-<id>-<platform>` (slack, teams, whatsapp). Card-scoped tabs use `persist:card-<id>-<platform>` / `persist:card-<id>-web`.
- Cookies, localStorage, IndexedDB and auth stores are isolated per partition; they never cross profile/card/platform boundaries.
- Views remain attached offscreen when hidden (preserves window handles for background IME/clipboard/DOM evaluation); sensitive tokens are redacted before logs or IPC.
- `contextIsolation: true` and `nodeIntegration: false` are enforced on all renderers and web views.

## Consequences

- Signing out of one platform or deleting one card wipes only that partition's data; other sessions are unaffected.
- Session data is not in SQLite (see ADR 0002); SQLite holds app records (profiles, companies, cards, logs), not credentials.
- Deleting a card must clear its partition (`monitor-store.deleteProject` + session clear); this behavior is tested, not assumed.
