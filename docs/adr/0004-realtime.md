# ADR 0004 — Realtime: Electron IPC + Zustand, no WebSocket server

## Context

Requirements: "Backend: Node.js + TypeScript — Electron main process, no separate server; IPC between main/preload/renderer." The app is a single-process desktop monolith, not a web service with connected clients. Realtime-style updates (new message arrives, sync completes, AI reply posted) must flow from the main process to the renderer.

## Options considered

| Option | Fit | Why not chosen |
|---|---|---|
| Electron IPC main↔preload↔renderer + Zustand stores (chosen) | Exact match: no separate server, fits the monolith | None |
| WebSocket server inside Electron | Overkill | A server inside a desktop app adds a port, connection management, reconnection, and a second transport for no reason when IPC already exists |
| Separate realtime service (Pusher, Ably, Socket.io server) | Violates requirement | "no separate server"; paid service not approved |
| Periodic polling from renderer via IPC | Acceptable fallback | Used for background sync polling; event-driven IPC covers push-like updates |

## Decision

- The renderer talks to the main process exclusively through typed IPC channels (`window.api` from the context-isolated preload; `handle.ts` + feature IPC files in `src/main/ipc/`).
- The main process pushes updates to the renderer via IPC `send` / `invoke` replies and renderer-side Zustand stores that re-render on change.
- Every realtime-style message has an id, type, timestamp and payload; the client ignores duplicates by id; order is by server-assigned sequence, never client clock.
- Background sync (polling Slack/Teams/WhatsApp) runs on the main process; results are written to SQLite/delta store and pushed to the renderer.
- Reconnect/backoff and heartbeats are not applicable (no persistent socket); IPC errors surface an error state, never a blank screen.

## Consequences

- No WebSocket port to open, no reconnection logic, no cross-service auth for a socket.
- IPC is the single trust boundary: every handler authenticates the profile/card from the session context, never from the browser-sent payload.
- If a future feature needs a true long-lived connection (e.g. Slack Events API), it runs inside the main process and fans out over IPC — no separate server is added.
