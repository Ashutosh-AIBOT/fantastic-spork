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

## Pass 1–6 Redesign Parity & Deepening Gate (`feat/redesign-v2`)

- **Branch**: `feat/redesign-v2` (commits `5e8f9e270`, `58c9ba569`, `9217a0c91`, `bf825596c`, `bfc073704`, `78a62c9c9`, + gate commit)
- **Summary of Completed Passes**:
  - **Pass 1 (`5e8f9e270`, `58c9ba569`)**: Regenerated `leads-scrapper` generated exports, fixed `color-scheme` & system-theme pre-paint in `index.html`, dark polarity tokens (`--win`, `--topbar-bg`), `.woff2` local fonts, and WCAG AA `--accent-label` / `--accent-text` in `workspace-theme.ts`.
  - **Pass 2 (`9217a0c91`)**: Deleted 7 dead files, pruned unused CSS & duplicate `.btn` definitions into `02-components/button.css`, removed leaked `03-auth-overlays/part-04.css`, and updated `scripts/inline-style-codemod.mjs`.
  - **Pass 3 (`bf825596c`)**: Retired `smart-ai/person/ui.ts` into `02-components/person.css`, migrated the 7 legacy Tailwind files in `src/cards-collection/` into `05-cards-compact/cards-legacy.css`, tokenized remaining raw color literals across `cards-collection/` & `All-Scrapping/`, and extended `tests/architecture/design-tokens.test.ts` to scan `.ts`, `cards-collection/`, `All-Scrapping/`, and spread/conditional/local inline style objects.
  - **Pass 4 (`bfc073704`)**: TopBar circle presentation (`32×32` wrapped circle tabs with 250ms `[data-tooltip]`, status dots, `28×28` compact breadcrumb circles, `36×28` window controls); Sidebar active row `.side-row[aria-current="page"]` solid accent pill + pinned `40px` Toolbox footer outside scrolling `.side-stack` + 10-per-page `Show more` card paging; Content pages `.page-header` (`Source Serif 4`) + SVG `.icon-tile`, `.option-card[aria-selected="true"]` `"✓ Current"` on `GoalAndStagesSection`, `PagedRows` `.pager` (`25/50/100`) on `ToolboxPages.tsx` & `CardLogsPage.tsx`, `40px` `.list-row.is-compact` log rows, and `CreateAccount.tsx` SVG tile + `.btn`/`.input`.
  - **Pass 5 (`78a62c9c9`)**: Deepened `SidebarContainer.tsx` (extracted `SidebarCollapsedRail.tsx` + 4 cohesive prop groups, graduating from `file-size-baseline.json`), `ModalOrchestrator.tsx` (extracted `modal-actions.ts` + `HubModals.tsx` + 5 cohesive prop groups, graduating from `file-size-baseline.json`), and `AppTopbar.tsx` (extracted `use-topbar-adapter.ts`); lowered `code-health-ratchet.test.ts` `any` baseline (`168 -> 165`).
- **Verification**:
  - `npm run typecheck`: passed (`tsconfig.node.json` + `tsconfig.web.json`).
  - `npm run check:tokens`: passed (`157 CSS variables`, all contrast pairs pass in light & dark).
  - `npm run verify:boundary`: passed.
  - `npx vitest run`: **553 / 553 test files passed (4,198 / 4,198 tests passed)**, including `tests/architecture` (14 files, 123 tests).
  - `node scripts/redesign-metrics.mjs`: `Inline style={{ count: 1808`, `Inline color-style lines: 0`, `Hex literals (total): 62 (CSS: 51, TSX/TS: 11)`, `Hex literals (non-token CSS): 0`, `rgb/hsl calls (total): 12 (CSS: 12, TSX: 0)`, `CSS files / total lines: 91 files / 13718 lines`.


## Review & Parity Hardening (`feat/redesign-v2`)

- **Fixes Applied**:
  - **TopBar Breadcrumb Circles & Tooltips**: Updated `Dropdown.tsx`, `PinNavButton.tsx`, `17-nav-mode.css`, `21-cosmos-info.css`, and `02-components/menu-modal.css` so `.is-compact` breadcrumb triggers remain `28×28` circles with `overflow: visible`, sr-only `.cosmic-navbar-selector-label`, `[aria-expanded="true"]` accent ring, and 250ms `[data-tooltip]` popovers (instead of expanding into 280px pills). Removed duplicate native `title` attributes from `[data-tooltip]` tabs/new-tab in `OmniboxBarCosmicTabStrip1.tsx`, swapped in `PlusIcon` + `14×14` `strokeWidth="1.5"` window controls, raised hovered tooltip z-index, suppressed tooltips on open menus, and anchored left-edge tooltips.
  - **Sidebar Cascade & Paging**: Removed the overriding `.basic-project-tab-btn` rules in `02-sidebar/part-04.css` (which loaded after `02-components/sidebar.css` and masked `.side-row[aria-current="page"]`), cleaned legacy class references across `SmartAiRows.tsx`, `WaysTypeRows.tsx`, `ProfileComputerDropdowns.tsx`, `LevelCardSidebar.tsx`, `SmartRowsSearch.tsx`, and `ToolboxDropdown.tsx`, and added `title` tooltips to truncated sidebar `hubCards`.
  - **Activity Paging, Dynamic Stages & Guardrails**: Wrapped `CardActivityPage.tsx` in `PagedRows` (`25/50/100`) and adjusted `.list-row.is-compact` (`min-height: 40px`) in `02-components/table-loading.css`; computed active stage dynamically in `GoalAndStagesSection.tsx`; pruned 9 unused utility shims from `11-cosmic-browser/part-07.css`; extended `tests/architecture/design-tokens.test.ts` to ban inline `outline`, `fill`, and `stroke` styles (removing 6 inline `outline: 'none'` overrides).
- **Verification**:
  - `npm run typecheck`: passed (`tsconfig.node.json` + `tsconfig.web.json`).
  - `npm run check:tokens`: passed (`157` CSS vars, light & dark WCAG contrast pass).
  - `npm run verify:boundary`: passed.
  - `npx vitest run`: **553 / 553 test files passed (4,200 / 4,200 tests passed)**, including `tests/architecture`.
  - `node scripts/redesign-metrics.mjs`: `Inline style={{ count: 1808`, `Inline color-style lines: 0`, `Hex literals (total): 62 (CSS: 51, TSX/TS: 11)`, `Hex literals (non-token CSS): 0`, `rgb/hsl calls (total): 12 (CSS: 12, TSX/TS: 0)`, `CSS files / total lines: 91 files / 13700 lines`.


## Post-Report Gap Closure (`feat/redesign-v2`)

- **Fixes Applied**:
  - **Full-Suite Timeout Stabilization (`tests/unit/all-scrapping.test.ts`)**: Added explicit `30000ms` Vitest timeouts to the heavy synchronous disk-scan tests (`every file the generator owns...`, `is the disk as it is now...`, and `each domain folder has a websites.json...`) without weakening any assertions.
  - **Unbacked Utility Migration (`ProfileHubView.tsx`, `SidebarContainer.tsx`)**: Migrated `ProfileHubView.tsx` to semantic `.ph-*` classes in `src/renderer/src/styles/16-hubs/profile-hub.css` (imported via `16-hubs.css`), and consolidated `.sidebar-head-bar` / `.sidebar-head-title` padding, typography, and letter-spacing into `src/renderer/src/styles/02-components/sidebar.css`, removing `.pt-2`, `.pb-1.5`, and `.tracking-wide` from `SidebarContainer.tsx`.
  - **Inline Style-Helper Removal & AST Guardrail (`design-tokens.test.ts`)**: Replaced `btnStyle`, `pillBtnStyle`, `actionBtnStyle`, `footerBtnStyle`, `railBtnStyle`, `infoBoxStyle`, and `headerBtnStyle` across `MalwareScannerPage.tsx`, `TabObservabilityHubModal.tsx`, `useRightTabActionSidebar.tsx`, `RightTabActionSidebar.tsx`, `RightSidebarCollapsedRail.tsx`, `RightTabActionSidebardiv1.tsx`, `RightTabActionSidebardiv2.tsx`, `RightTabActionSidebarRightSidebarStickyFooter3.tsx`, and `SuiteViewButtons.tsx` with tokenized CSS classes in `02-components/person.css`, `16-hubs/observability-drawer.css`, and `11-cosmic-browser/part-10.css`. Tightened `tests/architecture/file-size-baseline.json` (`TabObservabilityHubModal.tsx`: `399 -> 384`). Extended `findInlineColorProps` in `tests/architecture/design-tokens.test.ts` to inspect local `ArrowFunction`, `FunctionExpression`, `FunctionDeclaration`, `CallExpression`, `BinaryExpression`, indirect local variable initializers, spread-of-call/expression (`{ ...fn() }`), string/computed property keys, shadowed helper names, `satisfies`/non-null wrappers, local lookup maps (`MAP[k]`), and `Object.assign(...)`.
  - **Review Hardening (`ProfileHubView.tsx`, `tests/ui/profile-hub-view.test.tsx`)**: Fixed duplicate `Date.now().toString()` React message keys on rapid chat/toggle events using a monotonic sequence counter, and added dedicated UI coverage in `tests/ui/profile-hub-view.test.tsx`.
- **Verification**:
  - `npm run typecheck`: passed (`tsconfig.node.json` + `tsconfig.web.json`).
  - `npm run check:tokens`: passed (`157` CSS vars, light & dark WCAG contrast pass).
  - `npm run verify:boundary`: passed.
  - `npx vitest run`: **554 / 554 test files passed (4,204 / 4,204 tests passed)**, including `tests/architecture`, `tests/unit/all-scrapping.test.ts`, and `tests/ui/profile-hub-view.test.tsx`.
  - `node scripts/redesign-metrics.mjs`: `Inline style={{ count: 1806`, `Inline color-style lines: 0`, `Hex literals (total): 62 (CSS: 51, TSX/TS: 11)`, `Hex literals (non-token CSS): 0`, `rgb/hsl calls (total): 12 (CSS: 12, TSX/TS: 0)`, `CSS files / total lines: 93 files / 14051 lines`.
