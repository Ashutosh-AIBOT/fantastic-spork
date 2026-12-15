# ADR 0001 — Stack: Electron + React 19 + TypeScript + Node.js monolith

## Context

The product is a desktop workstation that unifies Slack, Microsoft Teams and WhatsApp Web, with an AI agent that can read, answer and post. It must run locally on Linux (deb, main focus), macOS (dmg/zip) and Windows (NSIS). The requirements fix several choices:

- Backend: Node.js (≥20.19, 22 LTS) + TypeScript — Electron main process, **no separate server**; IPC between main/preload/renderer.
- Frontend: React 19 + TypeScript renderer (Vite/electron-vite, Zustand, semantic design tokens).
- Architecture: monolith — single Electron app (main + preload + renderer in one repo).

The codebase already builds on this stack (Electron 44, React 19, TypeScript 5.9, Vite/electron-vite, Zustand) and passes typecheck and tests.

## Options considered

| Option | Fit | Why not chosen |
|---|---|---|
| Electron monolith (chosen) | Exact match to requirements | None — this is the spec |
| Electron main + separate Node/HTTP server | Poor | Requirement says "no separate server"; adds a network boundary, CORS, a second process to package and update |
| Tauri / Electron-forge / NW.js | Poor | Would require rewriting the existing codebase and diverging from the specified stack |
| Web-only / PWA | Poor | No access to native desktop packaging (deb/dmg/NSIS), no Electron session partitions for isolated platform sessions |

## Decision

Use the existing Electron monolith stack:

- Runtime: Node.js ≥20.19 (target 22 LTS)
- Desktop: Electron 44 (main + preload + renderer, one repo)
- Frontend: React 19 + TypeScript, Vite/electron-vite, Zustand stores, semantic design tokens (one design-token CSS file)
- Packaging: electron-builder (deb primary on Linux; dmg/zip macOS; NSIS Windows)
- Testing: vitest (unit) + Playwright (UI/E2E); typecheck via `tsc` on node and web tsconfigs
- Lint/format: eslint + prettier

## Consequences

- One process to build, sign, ship and auto-update — matches the "no separate server" constraint.
- IPC is the only main↔renderer boundary; every IPC handler validates input and scopes data to the signed-in profile/card.
- Bundle size and startup time must be watched (current renderer chunk ~4 MB) — lazy chunks and code splitting per route are required.
- No remote database and no API server to scale horizontally; performance target is local p99 under 500 ms.
- Version pins: Electron 44 tracks Chromium; the user-agent spoofs stock Chrome so Slack/Teams do not serve an unsupported-browser banner.
