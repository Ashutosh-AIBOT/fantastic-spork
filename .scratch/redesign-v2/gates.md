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

## Final Verification Gate (T-50 / T-51)

- **Branch**: `feat/redesign-v2`
- **Completed Phases**:
  - Phase 3 (`T-25` shared controls, `T-26` tabs/chips/cards, `T-27` modals/toasts/tables/states, `T-28` inline-style codemod).
  - Phase 4 (`T-31` dashboards, `T-32/T-33` mailbox/naukri, `T-34` Xomni chat & engines, `T-35` embedded views, `T-36` security/malware/sandbox, `T-37` cleanup/vault/workshop, `T-38` powers/keys/MCP/AI settings, `T-39` health/observability, `T-39a` L1–L12 card pages, `T-39b` logs/activity/approvals, `T-39c` welcome/start page/modals/voids/shell).
  - Phase 5 (`T-29` deleted `aliases.css` with 0 remaining legacy var usages, `T-30` added `stylelint.config.json`, `check:tokens`, & `tests/architecture/design-tokens.test.ts`).
- **Verification**:
  - `npm run typecheck` (`tsconfig.node.json` + `tsconfig.web.json`): passed.
  - `npm run check:tokens` (`check-aliases.mjs` + `contrast-check.mjs`): 130 CSS vars (0 missing), all light & dark WCAG AA contrast pairs pass.
  - `tests/architecture` (14 files, 122 tests including `design-tokens.test.ts` & `file-size.test.ts`): passed.
  - `npx vitest run` full suite: **552/553 files** pass (only `tests/unit/all-scrapping.test.ts` fails — pre-existing on `main` unrelated to UI redesign).
- **Metrics (`node scripts/redesign-metrics.mjs`)**:
  - Non-token CSS hex literals: `473` (baseline) -> `0`.
  - Total CSS + TSX/TS hex literals: `1,647` (baseline) -> `58` (tokens + brand SVG icons/engine assets only; `0` in non-icon `.tsx`).
  - Total `rgb`/`hsl` calls: `1,316` (baseline) -> `17` (tokens + icon/theme assets only; `0` in non-icon `.tsx`).
  - CSS files / lines: `89` files / `13,894` lines.
- **Post-Redesign Gap, Wiring & Contrast Audit**:
  - Updated `src/renderer/src/lib/workspace-theme.ts` & `src/renderer/src/layout/useAppNavigation.ts` from removed legacy vars (`--sidebar-width`, `--sidebar-tint`, `--accent-dim`, `--accent-on`, `--surface`) to canonical `tokens.css` variables (`--w-sidebar`, `--sidebar`, `--accent-pressed`, `--accent-label`, `--surface-1`) and persisted explicit theme choices via `setTheme`.
  - Fixed `--accent-label` vs `--accent-text` light-theme contrast inversions across 14 CSS partials and 26 TSX components; removed dead compact-density nav rules in `src/renderer/src/styles/01-base/part-01.css`.
  - **Final Zero-Inline-Color & T-40 Gate (`feat/redesign-v2`)**:
    - `T-40` approved & implemented (`242d945d1`): 9-group sidebar order (`Home`, `Smart AI`, `Cards`, `Life`, `Toolbox`, `My Computer`, `Safety`, `Maintenance` collapsed, `Settings` collapsed).
    - `T-41` skipped per owner choice (retained existing Cosmic Browser logo).
    - Migrated all `1,060` TSX `style={{ color|background|border|boxShadow|... }}` blocks across `124` TSX files to `src/renderer/src/styles/23-utilities.css` + `--dyn-*` CSS variables (`Inline color-style lines: 836 -> 0`, `Hex literals (non-token CSS): 0`), tightened `tests/architecture/file-size-baseline.json`, and enforced the strict TS-AST `style={{` inline-color guardrail in `tests/architecture/design-tokens.test.ts`.
    - Replaced nonexistent/dark-only Tailwind classes in `App.tsx`, `AppViewRouter.tsx`, `CompanyObservabilityView.tsx`, and `UniversalApiMonitorDrawer.tsx` with tokenized `16-hubs/observability-drawer.css` classes (graduating `UniversalApiMonitorDrawer.tsx` down to 273 lines, removed from `file-size-baseline.json`); removed dead `02-components/topbar.css` and dead `agentBtnBaseStyle`.
    - Tokenized broken legacy CSS variables (`--bg-page`, `--bg-card`, `--bg-panel`, `--surface`, `--border-card`, `--border-panel`, `--text-faint`, `--accent-btn`, `--on-accent`, `--warn`, `--color-*`) and slate/indigo palette literals across `src/cards-collection/` & `src/All-Scrapping/` renderers (including `notebooklm-studio/renderer/style.ts` & `CardLiveSlackEmbed.tsx`).
    - `npm run typecheck`: passed (`tsconfig.node.json` & `tsconfig.web.json`).
    - `npm run check:tokens`: passed (137 CSS vars, 0 missing; light/dark AA contrast pass).
    - Pre-baseline-tightening full `npx vitest run` passed all 551/553 test files (4,195 tests; only the expected tightened `file-size.test.ts` on `UniversalApiMonitorDrawer.tsx` & pre-existing `all-scrapping.test.ts`), followed by `15/15` (`138/138` tests) in `tests/architecture` + `tests/ui/basic-look-navigation.test.tsx`.
- **Remaining Owner Live Check**:
  - `T-52`: Owner interactive walkthrough in the running Electron app (`1280×800` & `1920×1080`, light & dark themes).
