# ADR 0006 — Deployment: electron-builder, deb primary on Linux

## Context

Requirements: "Runs on: Local desktop — Linux (deb for now), macOS (dmg/zip), Windows (NSIS) via electron-builder." The app is packaged and installed on the user's machine; there is no remote server to deploy. The codebase already has `electron-builder.yml` targeting AppImage + deb on Linux, zip + dmg on macOS, zip + NSIS on Windows, plus CI workflows (`ci.yml`, `build-all-platforms.yml`).

## Options considered

| Option | Fit | Why not chosen |
|---|---|---|
| electron-builder (chosen) | Exact match; already configured | None |
| OS-native packaging only (dpkg, brew, winget) | Inconsistent | One tool for all three platforms; electron-builder is the Electron standard |
| AppImage-only on Linux | Partial | Requirement explicitly asks for deb "for now" |
| Snap / Flatpak | Out of scope | Not in the requirements; deb is the stated Linux target |
| Remote server / cloud deploy | Violates requirement | Local desktop app only; no remote database or server |

## Decision

Package with electron-builder:

- Linux: deb (primary target) + AppImage, x64
- macOS: dmg + zip, x64 and arm64 (codesign + notarization configurable; notarize: false by default)
- Windows: NSIS installer + zip, x64
- The installer carries no secrets (`!{.env,.env.*,...}` in `electron-builder.yml`); packaged installs read keys from the app's encrypted Global Settings or a `.env` in the user data folder.
- Build and CI run on Linux (main focus); Windows/macOS builds are produced by the same config.

## Consequences

- One-command build (`npm run build`) plus per-platform package scripts (`package:linux`, `package:win`, `package:mac`).
- No secrets are baked into the installer; a missing NVIDIA NIM key produces a "not configured yet" state in the app, not a failure.
- Auto-update publisher is configured (generic) but not the focus of v1; offline install is the primary path.
- Linux is the primary tested platform; macOS/Windows builds are produced but smoke-tested on Linux unless a device is available.
