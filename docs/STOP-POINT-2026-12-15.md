# Stop point — 2026-12-15 (baseline before deep audit → improvements)

This file is the resume point. Everything below was verified on this machine
before the commit that adds this file. Work after this point is the
end-to-end audit, then improvements — in that order.

## Where we are

| Item | State |
|---|---|
| Branch | `main` (9 commits ahead of `yamiclaws/main` at snapshot time) |
| Baseline commit | `c25ca5aa5` — `chore(skills): install setup-matt-pocock-skills and add Agent skills pointers` |
| App | Cosmic — Electron 44 + React 19 + TypeScript + Vite (`README.md`, `package.json`) |
| Capabilities | Slack / Microsoft Teams / WhatsApp Web in one workstation, isolated session per profile/card, Xomni AI agent, AgentWork control panel |

## Skills setup (Matt Pocock) — done and re-verified

- 39 skills installed under `.agents/skills/` (`skills-lock.json`).
- Re-ran: `npx skills@latest add mattpocock/skills --skill=setup-matt-pocock-skills
  --skill=ask-matt` (2026-12-15) — ask-matt + setup-matt-pocock-skills refreshed.
- `setup-matt-pocock-skills` config already present and committed:
  - Issue tracker: GitHub `yamilogic/Cosmic-Workstation` via `gh` (`docs/agents/issue-tracker.md`)
  - Triage labels: five canonical labels (`docs/agents/triage-labels.md`)
  - Domain docs: single-context — root `GLOSSARY.md` + `docs/adr/` (`docs/agents/domain.md`)
  - Pointers live in `CLAUDE.md` under `## Agent skills`.
- Routing rule from now on: **ask-matt first**, then the routed skill
  (frontend → `design-taste-frontend`, code audit → `code-review`,
  failures → `diagnosing-bugs`, architecture → `improve-codebase-architecture`).

## Run verification (this machine)

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | PASS (node + web) |
| Boundary | `npm run verify:boundary` | PASS (slack/teams/whatsapp suites) |
| Build | `npm run build` | PASS in 13.78s — but see bundle notes below |
| Tests | `npm test` (Vitest) | 4723/4724 pass, 653/654 files pass, 340.65s — 1 known failure below |
| Dev smoke | `npm run dev` (30s cap) | Transforms 949 modules; Electron window itself NOT verified — no Xvfb/display in this sandbox |

Local quirk: the nvm `npm` shim under `~/.nvm/.../bin/npm` is not executable
here (`Permission denied`); use `PATH="/usr/bin:$PATH"` before npm commands.

## Known failures / noise at this stop point (fix in improvement phase)

1. `tests/unit/scanner-and-firewall.test.ts:87` — reads an external file
   (`~/Downloads/laptop-malware-scan/scan-mac-linux.sh`), `EACCES` in sandbox.
   Test must skip/guard when the external original is unreadable.
2. `tests/unit/freelancer-harness.test.ts` — 2 unhandled `spawn cua-driver ENOENT`
   errors (binary not installed; subprocess spawn leaks past test end).
3. ">300 line source file" guard exists in `tests/architecture/`; existing
   large files may not grow — check before editing any big file.

## Loading / bundle notes at baseline (audit targets)

- Renderer build: `index-*.js` ≈ 4.25 MB, `tree-model-*.js` ≈ 1.55 MB,
  CSS ≈ 495 kB — lazy chunks exist (`AddPowerPage`, `DomainScrapersTab`) but
  the main chunk dominates.
- Vite warns repeatedly: “dynamically imported … also statically imported …
  dynamic import will not move module into another chunk” — e.g.
  `src/renderer/src/lib/world.ts`, `observer-ui.ts`,
  `src/main/profiles/session-partition.ts`, the Slack/Teams/WhatsApp suite
  entry points. Intended lazy/sleep loading is partly defeated by static imports.
- Recent perf commits at baseline already target this: lazy Add Power page and
  domain-scrapers tab, sleeping longest-hidden tabs under memory pressure,
  lazy Whisper load, lazy built-in card/profile/country reads.

## Next phase (order matters)

1. Deep audit end-to-end: UI/frontend, features, loading/startup, scraping
   engines (direct API + DOM fallback), architecture/deep modules, tests.
   Report: `docs/AUDIT-2026-12-15.md`.
2. Improvements from audit findings, one ticket at a time (`/tdd` →
   `/code-review` per ask-matt routing), each verified with typecheck + tests.

## Resume

```bash
git checkout main && git pull   # or use this commit locally
export PATH="/usr/bin:$PATH"    # only if the nvm npm shim errors
npm install
npm run typecheck && npm test && npm run dev
```
