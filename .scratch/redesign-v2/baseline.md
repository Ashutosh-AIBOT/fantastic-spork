# Redesign v2 — T-00 Baseline (2026-11-28)

Branch: `feat/redesign-v2` (branched from `main` at `58999449b`; `bab905002` committed `design-taste-frontend` skill and `REDESIGN-PLAN-AND-TICKETS.md`).

## Verification baseline (`main` / `feat/redesign-v2`)

- `npm run typecheck` (`tsc --noEmit` node + web): **PASS** (exit 0)
- `npx vitest run tests/architecture/file-size.test.ts`: **PASS** (2/2 tests passed)
- `npx vitest run` (full suite):
  - **545 passed | 1 failed** (546 test files)
  - **4,168 passed | 1 failed** (4,169 tests)
  - Pre-existing failure on `main`: `tests/unit/all-scrapping.test.ts` (`All-Scrapping/leads-scrapper/community-requests` out of step with generator from commit `58999449b`, unrelated to renderer UI).
  - All `tests/ui/**` and `tests/architecture/**` tests passed.

## Reproducible code metrics (`node scripts/redesign-metrics.mjs`)

- Scope: `src/renderer/src`
- Inline `style={{` occurrences: **1,995**
- Lines with `style={{` + colour property / hex / rgb / hsl: **856**
- Hex literals total: **1,647** (CSS: **473**, TSX/TS: **1,174**)
- Hex literals in non-token CSS: **473**
- `rgb()`/`rgba()`/`hsl()`/`hsla()` calls total: **1,316** (CSS: **391**, TSX/TS: **925**)
- CSS files / total lines: **76 files / 12,835 lines**

## CSS file line counts by group

| Group / file | Files | Lines |
|---|---:|---:|
| `01-base` (`01-base.css` + `part-01..04`) | 5 | 898 |
| `02-sidebar` (`02-sidebar.css` + `part-01..04`) | 5 | 1,033 |
| `03-auth-overlays` (`03-auth-overlays.css` + `part-01..05`) | 6 | 1,244 |
| `04-dashboard-grid` (`04-dashboard-grid.css` + `part-01..04`) | 5 | 865 |
| `05-cards-compact` (`05-cards-compact.css` + `part-01..04`) | 5 | 985 |
| `06-workspace-shell` (`06-workspace-shell.css` + `part-01..05`) | 6 | 1,064 |
| `07-chat-panels` (`07-chat-panels.css` + `part-01..04`) | 5 | 884 |
| `08-content-views` (`08-content-views.css` + `part-01..04`) | 5 | 993 |
| `09-settings` (`09-settings.css` + `part-01..04`) | 5 | 879 |
| `10-add-platform` (`10-add-platform.css` + `part-01..04`) | 5 | 999 |
| `11-cosmic-browser` (`11-cosmic-browser.css` + `part-01..09`) | 10 | 2,111 |
| `12-start-page.css` .. `22-naukri.css` + `assets/` + `demo/` | 14 | 880 |
