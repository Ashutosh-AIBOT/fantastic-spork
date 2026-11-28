# Redesign v2 — Verification Gates

## Phase-2 Gate (T-24)

- **Branch**: `feat/redesign-v2`
- **Completed tickets**: `T-20` (shell chrome, topbar, bookmarks, right rail, thin bar), `T-21` (all dropdowns & menus to `--menu-*`), `T-22` (left sidebar & base tree to 34px/bar+fill/30px group headers), `T-23` (overlays, popovers, `WorldSwitchBar` to `--z-*` & `--scrim`).
- **Fixes verified during gate**:
  - `src/renderer/src/styles/01-base/part-02.css`: split `.sidebar-bottom-actions-pinned` border-top properties so jsdom parses `border-top-style: solid` alongside `var(--border)`.
  - `src/renderer/src/styles/17-nav-mode.css` & `tests/unit/nav-pin-css.test.ts`: tokenized navbar pin fit/full indicators to `--warning` and `--success`.
- **Checks after final Phase-2 edits**:
  - `npx vitest run tests/ui tests/architecture tests/unit/theme.test.ts tests/unit/nav-pin-css.test.ts`: **190 passed (190 files, 1,200/1,200 tests)**.
  - Pre-fix full suite (`npx vitest run`): 547/550 files passed (`all-scrapping.test.ts` is the sole pre-existing `main` failure; the other 2 were fixed and re-verified above).
  - `npm run typecheck`: passed (`tsconfig.node.json` + `tsconfig.web.json`).
  - `node scripts/check-aliases.mjs`: passed (182 CSS vars, 0 missing).
  - `node scripts/contrast-check.mjs src/renderer/src/styles/00-tokens/tokens.css`: passed (light & dark).
- **Metrics (`node scripts/redesign-metrics.mjs`)**:
  - Non-token CSS hex literals: `473` (baseline) -> `180` (after T-23).
  - Total CSS + TSX/TS hex literals: `1,647` -> `1,333`.
  - Total `rgb`/`hsl` calls: `1,316` -> `1,097`.
- **Owner Live Check**: Ready for optional live preview of nav/menus/sidebar in light & dark themes; autonomous execution continues into Phase 3 (`T-25..T-28`) & Phase 4 (`T-31..T-39c`), keeping `T-40`/`T-41` gated for owner sign-off.
