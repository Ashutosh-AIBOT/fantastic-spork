# Cosmic Browser — Redesign build: agent prompt, plan, tickets (2026-11-28)

Design source (read-only): `/home/creator/Desktop/Orbit-Dashboards/Cosmic Browser Redesign-project/`
App to change: `/home/creator/Desktop/Orbit-Dashboards/Cosmic-Browser/` (renderer: `src/renderer/src/`)

---------------------------------------------------------------------------
## PART A — Is the design finished? (answer)
---------------------------------------------------------------------------

The summary pasted earlier is out of date. The export now contains:

| Area | State |
|---|---|
| Audit, research, dark + light design system, top bar (3 variants), 3 logo options | **Done** (design only) |
| Screens drawn | **Done**: Dashboard (1280 + 1920), Toolbox (1280 + 1920), Xomni, Scan Center, Cleanup Advisor, Approvals, Card logs, Keys & access, Account, Connectors, System health, Project card (L1–L12 pattern), Settings modal, New Tab, Voids, Split view, Embedded tab, Right-rail panel, States library |
| Coverage map (`Coverage.dc.html`) | **Done**: ~50 pages → ~12 shapes. Pages marked "Pattern" are NOT drawn one by one; they reuse a drawn shape |
| CSS handoff (`handoff/`) | **Done**: `tokens.css` 204 lines, `base.css` 60, `components.css` 210, `contrast-check.mjs`, `stylelint.config.json`, README |
| **App code** | **NOT started.** Zero lines of the real app changed |
| Rendered visual check of every board | Not verified |
| Your approvals | **Still open**: sidebar order, logo choice (3 options), whether any "Pattern" page must be drawn individually |

So: design = complete enough to build from. Build = 0%.
Known measured debt in the real app today: 1,942 inline `style={{` in TSX, ~1,600 hex literals in TSX/CSS, 22 numbered CSS folders/files under `styles/`, old indigo/violet + gold/orange gradients, Satoshi loaded from a CDN, emoji used as icons.

---------------------------------------------------------------------------
## PART B — Single-source CSS rules (how everything is changed from ONE place)
---------------------------------------------------------------------------

**One rule: only `styles/00-tokens/tokens.css` may contain a colour, size or timing value. Everything else says `var(--name)`.**

Three layers inside that file (already written in `handoff/tokens.css`):
1. **Primitives** — raw palette, no meaning (`--clay-500`, `--char-900`…).
2. **Semantic** — what a colour is *for* (`--bg`, `--surface-1`, `--text`, `--accent`, `--danger`…). Each theme redefines only this layer.
3. **Scale** — space, radius, type, shadow, z-index, motion, control heights.

How you change things later:

| Want to… | Edit |
|---|---|
| Re-colour the whole app | primitives (palette lines) in `tokens.css` |
| New accent | `--accent` / `--accent-text` / `--accent-label` per theme, then run contrast check |
| Rounder / tighter | `--radius-*`, `--space-*` |
| Faster / slower motion | `--dur-*` (reduced-motion already zeroes them) |
| Dropdown/menu look only | `--menu-*` tokens (add in T-02) — see Part C |
| 3rd theme | one new `[data-theme="x"]` block |
| One card's tint | `data-tint="gold"` on the card; never a page colour |

Hover/pressed/soft are `color-mix()` of `--accent`, so changing the accent updates all of them.

Hard rules (enforced by lint in T-30, not by memory):
- No hex / `rgb()` / `hsl()` outside `tokens.css`. No `style={{ color|background|border… }}`.
- Dynamic values via a CSS variable: `style={{ '--progress': '62%' }}` + `.bar{width:var(--progress)}`.
- Components use semantic tokens only, never primitives.
- Selected/active always has a 2nd signal (bar, check, icon). Errors always icon + label.
- Fields sit on `--bg`/`--surface-1`/`--sidebar`, never `--surface-2` (3:1 edge).
- Fonts bundled locally (Inter, Source Serif 4) — remove Satoshi CDN.
- Source file ≤ 300 lines, tests ≤ 400 (`npx vitest run tests/architecture/file-size.test.ts`).
- Theme switch: `document.documentElement.dataset.theme`; tiny pre-paint script in `index.html`; default `prefers-color-scheme`.

---------------------------------------------------------------------------
## PART C — Top navbar + ALL dropdowns: same behaviour, better look only
---------------------------------------------------------------------------

Requirement from owner: "all dropdowns and the top nav must work exactly the same; only improve colour and finish."

Therefore this is a **skin-only** change. Forbidden in these tickets: changing props, open/close logic, keyboard handling, item order, IPC, routes, z-index stacking order semantics.

Real files involved (verify before editing):
- Top bar: `src/renderer/src/app/AppTopbar.tsx`, `app/AppBody.tsx`, `layout/WorldSwitchBar.tsx`, `layout/navbar-project.ts`, `layout/useCardOmnibox.ts`, `styles/17-nav-mode.css`, `styles/19-avatar-menu.css`, `styles/11-cosmic-browser/*`
- Dropdown family: `components/dropdown/{Dropdown,DropdownItem,LevelMenuParts,useDropdown}.tsx|ts`, `components/WorkspaceDropdown.tsx`, `components/SystemPick.tsx`, `components/cards/CardTypeSelect.tsx`, `components/profile-sidebar/ProfileAppsList.tsx`

Method (deep-module view, per `codebase-design`): the dropdown family is one module whose **interface** (props, keyboard, one-open-at-a-time, outside-click) must not change. Only its **implementation** styling moves to tokens. Lock behaviour first with characterization tests (T-03), re-run after skinning (T-21). If a test fails, the skin change is wrong, not the test.

New tokens to add (all point at semantic tokens, no raw values): `--menu-bg`, `--menu-border`, `--menu-shadow`, `--menu-radius`(12px), `--menu-row-h`(36px), `--menu-row-hover`, `--menu-row-selected`, `--menu-selected-marker`, `--topbar-bg`, `--topbar-border`, `--topbar-item-hover`, `--topbar-item-active`.

---------------------------------------------------------------------------
## PART D — THE PROMPT TO GIVE THE BUILD AGENT (copy from here to the line "END PROMPT")
---------------------------------------------------------------------------

You are building the Cosmic Browser UI redesign in `/home/creator/Desktop/Orbit-Dashboards/Cosmic-Browser`. The visual design is finished and lives in `/home/creator/Desktop/Orbit-Dashboards/Cosmic Browser Redesign-project/` (read-only). Your job is to apply it to the real Electron/React app **without breaking any behaviour**.

**Read first, in this order:** (1) this file, Parts B, C, E, F; (2) `Cosmic Browser Redesign-project/handoff/README.md`, `tokens.css`, `base.css`, `components.css`, `contrast-check.mjs`, `stylelint.config.json`; (3) `Coverage.dc.html` (page → pattern map); (4) `Step7.dc.html` (colour migration map + rollout order); (5) the `M-*.dc.html` board for whichever screen you are doing (serve the folder with `python3 -m http.server` and view in a browser); (6) `src/renderer/src/**/AGENTS.md`, `CLAUDE.md`, `GLOSSARY.md` in the app.

**Non-negotiables**
1. Visual change only. No change to props, state, IPC, routes, data, copy text, item order, keyboard behaviour. Sidebar order/logo: do NOT apply until the owner approves (ticket T-40/T-41 are gated).
2. All colour/size/time values come from `tokens.css` via `var()`. Nothing hard-coded in components, pages, or TSX.
3. Migration is additive: add tokens first, keep the 57 old variable names as aliases, migrate shell → shared components → pages, delete aliases last (T-29).
4. Each file ≤ 300 lines (tests ≤ 400). Split by component, not by page.
5. Before each commit: `npm run typecheck && npx vitest run` and `npx vitest run tests/architecture/file-size.test.ts`. Never push untested code. Work on a new branch `feat/redesign-v2` off `main`; do not touch other branches; no force-push.
6. **Safety (important):** NEVER run `node init`, `npm run dev|start|build`, or `eslint` against this repo or `Building-cosmic` — a malware loader was found in `init` and `eslint.config.mjs` (2026-11-16). Inspect any such file before running. Use `npx vitest`, `tsc`, and `stylelint` only. Visual checks: render via the vitest/jsdom UI tests and static HTML previews; ask the owner to launch the app for live screenshots.
7. Do not spawn sub-agents unless the owner says so (token limit). Work ticket by ticket in order; one ticket = one commit with the ticket id in the message.
8. Report faithfully: after each ticket list what changed, what ran, and anything not verified. No placeholder/skip tests.

**Polish skill (installed, use it):** the skill `design-taste-frontend` (taste-skill, installed at `Cosmic-Browser/.agents/skills/design-taste-frontend`) must be loaded before you style any ticket in Phases 2–4, to make the result look hand-made and premium, not AI-generated: considered spacing rhythm, type hierarchy, real icons, quiet micro-interactions (hover lift/zoom, press, drawn underlines), no template look. Rules for combining it with this project:
- Use it on every screen, as requested.
- Where the skill's *marketing-site* rules would change what the app **is** (add stock photos or captions, shader scenes, hero sections, new copy, one-section-per-screen, new pages, carousels, CDN fonts/images), the design boards and the non-negotiables above win. Apply the skill's *taste* (rhythm, hierarchy, finish, motion, icon quality) and skip its *site-building* (page plans, photography, scenes).
- Its Stop hook runs `gate.mjs`, which launches headless Chrome against a page. This is a desktop app, not a site; if the hook complains it has no site to check, say so in the ticket report and do not fake a pass. Never let it write outside the repo. Do not use its photo search or CDN icon fetch for the app; icons come from the design's icon set.
- Motion must still follow the motion table in Part H (120–200 ms, `cubic-bezier(0.2,0,0,1)`, reduced-motion = instant).

**Definition of done for the whole project:** `grep -rE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(" src/renderer/src --include=*.css --include=*.tsx` returns only `00-tokens/tokens.css`; zero `style={{` containing colour props; stylelint + contrast check pass; light and dark both complete; every dropdown and the top nav behave identically to before (characterization tests green); typecheck + full vitest green.

END PROMPT

---------------------------------------------------------------------------
## PART E — Plan (phases)
---------------------------------------------------------------------------

| Phase | Goal | Tickets | Visible change |
|---|---|---|---|
| 0 Safety net | Baseline + tests that lock behaviour | T-00..T-03 | none |
| 1 Foundation | tokens, fonts, theme switch, aliases | T-10..T-14 | none (aliases) |
| 2 Shell + dropdowns | window bar, address row, thin bar, sidebar, rail, top nav, ALL dropdowns/menus | T-20..T-24 | yes, highest reach |
| 3 Shared components | button, input, tabs, chips, modal, toast, table, pager, skeleton, empty state | T-25..T-28 | yes |
| 4 Pages by shape | 12 page shapes → ~50 pages | T-31..T-42 | yes |
| 5 Enforcement | delete aliases, lint, CI contrast | T-29, T-30 | none |
| 6 Gated | sidebar order, logo | T-40, T-41 | needs owner OK |
| 7 Verify | a11y, both themes, 1280 + 1920, regression | T-50..T-52 | none |

Order inside a phase may not change; phases must not be skipped. The app stays shippable after every ticket.

---------------------------------------------------------------------------
## PART F — Tickets
---------------------------------------------------------------------------

Format: **ID — title** · files · work · acceptance (AC) · depends. "Pattern source" = board to copy from.

### Phase 0 — Safety net
**T-00 Baseline.** Branch `feat/redesign-v2` from `main`. Record in `.scratch/redesign-v2/baseline.md`: typecheck/vitest result, counts of inline `style={{` (1,942), hex literals (~1,600), CSS line counts. AC: baseline committed; numbers reproducible by a script `scripts/redesign-metrics.mjs` (read-only grep). Dep: none.

**T-01 Screenshot-less visual inventory.** List every CSS file and every TSX with colour inline styles into `.scratch/redesign-v2/inventory.json` mapped to a page shape from `Coverage.dc.html`. AC: every file has a shape or "shared". Dep: T-00.

**T-02 Token additions plan.** Write the extra `--menu-*`, `--topbar-*` tokens (Part C) into the handoff `tokens.css` copy; each must reference semantic tokens. AC: contrast pairs added to `contrast-check.mjs`; passes. Dep: T-00.

**T-03 Characterization tests for top nav + dropdowns.** In `tests/ui/`: for `Dropdown`, `DropdownItem`, `LevelMenuParts`, `WorkspaceDropdown`, `SystemPick`, `CardTypeSelect`, `ProfileAppsList`, `AppTopbar`, `WorldSwitchBar`, avatar menu: assert open/close, outside-click, Esc, arrow keys, only-one-open, selected item, item order, disabled items, aria attributes. AC: green on current code; tests do not reference class names or colours (so a re-skin can't break them). Dep: T-00.

### Phase 1 — Foundation (no visible change)
**T-10 Create `styles/00-tokens/`.** Copy `handoff/tokens.css` (+T-02 additions); add `00-tokens.css` import first in the renderer CSS entry. AC: app typechecks; contrast check passes; load order tokens → base → components → existing files. Dep: T-02.

**T-11 Bundle fonts.** Add Inter + Source Serif 4 woff2 under `assets/fonts/`, `@font-face` in `assets/fonts.css`; remove Satoshi CDN link. AC: no network font request (grep for `fonts.googleapis`/CDN = 0). Dep: T-10.

**T-12 Theme switch module.** One module `lib/theme.ts`: `getTheme / setTheme / initTheme`, persists to localStorage, falls back to `prefers-color-scheme`; pre-paint inline script in `index.html`. Interface: `setTheme('dark'|'light'|'system')`. AC: unit test; no flash; existing theme setting (if any) keeps working. Dep: T-10.

**T-13 Alias layer.** `styles/00-tokens/aliases.css` maps the 57 old variable names → new tokens (e.g. `--surface: var(--surface-1)`). AC: script lists all old names used in code; each has an alias; screenshots/DOM tests unchanged. Dep: T-10.

**T-14 Add `01-base` + `02-components` from handoff.** `base.css` (reset, type roles, single focus ring), `components.css` split into one file per component (<300 lines). AC: nothing uses them yet; file-size test green. Dep: T-10.

### Phase 2 — Shell, top nav, dropdowns
**T-20 Window bar / address row / thin bar / right rail.** Files: `app/AppTopbar.tsx`, `app/AppBody.tsx`, `styles/06-workspace-shell`, `11-cosmic-browser`. Skin to `--topbar-*`; heights from `--h-window/--h-address/--h-thin/--w-rail`; replace emoji with the icon set. AC: T-03 nav tests green; no colour literals in these files. Pattern source: `TopBar.dc.html`, `TopBarShowcase.dc.html`. Dep: T-03, T-14.

**T-21 ALL dropdowns/menus skin.** Files: `components/dropdown/*`, `WorkspaceDropdown`, `SystemPick`, `CardTypeSelect`, `ProfileAppsList`, avatar menu (`19-avatar-menu.css`), nav-mode menus (`17-nav-mode.css`). Use `--menu-*`: 12px radius, 6px padding, 36px rows, `--shadow-lg`, selected = marker + soft fill (not colour alone), hover, focus-visible ring, disabled, `--z-dropdown`. Zero logic edits. AC: T-03 tests green unchanged; keyboard identical; both themes; grep shows no hex in those files. Dep: T-20.

**T-22 Left sidebar.** `02-sidebar/*`, `SidebarContainer.tsx`, `DualSidebarLayout`. Row 34–36px with bar+fill when selected, group header 30px collapsible. Keep order as-is (T-40 gated). AC: same rows, same order, same handlers. Dep: T-21.

**T-23 Overlays & popovers.** `03-auth-overlays`, tooltip, context menus → `--z-*` scale, `--scrim`. AC: stacking order identical (test asserts menu above content, modal above menu). Dep: T-21.

**T-24 Phase-2 gate.** Run full suite; owner launches app for live check of nav + every dropdown in both themes. AC: owner OK recorded in `.scratch/redesign-v2/gates.md`. Dep: T-20..T-23.

### Phase 3 — Shared components (replace inline styles with classes)
**T-25 Button/IconButton/Input/Select/Search/Checkbox/Toggle.** Add React wrappers only if ≥3 call sites differ today; otherwise class-only. States: default, hover, pressed, focus-visible, disabled, loading. AC: sample page `tests/ui` renders all states; no inline colours.
**T-26 Tab, Chip, Badge, Card, Page header.** Per-card tint via `data-tint` only; remove gold/orange gradients.
**T-27 Modal, Toast, Table, Pager, Progress(+Cancel), Skeleton, Empty/Error/Offline/No-results/Approval state cards** (States library board).
**T-28 Inline-style codemod.** Script that lists `style={{…}}` with colour/size props and proposes the class; apply per folder, never per screen by eye. Metric must fall monotonically (log each commit). Dep: T-25..T-27.

### Phase 4 — Pages by shape (each = one ticket; pattern source in brackets)
- **T-31 Dashboard cards** [M-Dashboard, M-Dashboard1920] — Dashboard, Money and risks.
- **T-32 Paged lists + filters** [M-Toolbox, M-Toolbox1920] — Free APIs, MCP servers (add pager/virtual rows only if already supported; else skin only).
- **T-33 Connectors list with switches** [M-Connectors].
- **T-34 Xomni chat + side panel** [M-Xomni] — `07-chat-panels`.
- **T-35 Embedded app tab + loader** [M-Embedded] — Hermes, Paperclip, OpenClaw.
- **T-36 Scan/findings/code** [M-Scan] — Scan Center, Hardening, Sandbox Lab.
- **T-37 Selectable list + action bar** [M-Cleanup] — Cleanup Advisor, Workshop Sync, Protected Items, Vault.
- **T-38 Settings forms / masked values** [M-Keys, M-Account] — Keys & access, Agent Access, Accounts, Add Power, MCP & access, About/Permissions.
- **T-39 Status gauges** [M-Health] — System health, Space & Disk, Toolkit, Observability.
- **T-39a Card pages L1–L12 + project card** [M-CardPage] — stats + empty state; Our scope/Life/Individual cards.
- **T-39b Logs table** [M-Logs] — Card Activity, Card logs, Approvals banner [M-Approvals].
- **T-39c Modals & small shapes** [M-Settings, M-NewTab, M-Voids, M-Split, M-RailPanel, M-States] — Project Settings modal, New Tab, Create account, Voids Plans home, Split view, rail panels, Welcome flow.
For each: AC = (a) content/copy/order unchanged, (b) no colour literals or colour inline styles in touched files, (c) dark + light render, (d) existing UI tests green, (e) file-size green.

### Phase 5 — Enforcement
**T-29 Delete aliases.** Only when `grep` for each old name = 0. Dep: all Phase 4.
**T-30 Lint gates.** Install `stylelint`; use `handoff/stylelint.config.json` (hex/rgb/hsl banned outside `00-tokens`); add a vitest architecture test that fails on `#hex`, `rgb(`, and `style={{color|background|border…` in `.tsx`/`.css` (no ESLint run — see safety). Wire `contrast-check.mjs` into `npm run verify`. AC: introducing `#fff` in a component fails CI.

### Phase 6 — Gated (do NOT start without owner approval)
**T-40 Sidebar order change.** Pending owner approval of the order in the design. **T-41 Logo.** Pending owner choice of 1 of 3; replace app icon + titlebar mark (`build/` icons; packaging check by owner).

### Phase 7 — Verification
**T-50 Accessibility.** Contrast script green for both themes; focus ring visible everywhere; second-signal rule audit.
**T-51 Regression sweep.** Full `npm run typecheck && npx vitest run`; characterization tests from T-03 unchanged; compare metrics vs T-00 (hex → 0, inline colour styles → 0).
**T-52 Owner acceptance.** Owner launches app; walk 1280×800 and 1920×1080, both themes, nav + every dropdown; record in gates.md.

---------------------------------------------------------------------------
## PART G — Open decisions for the owner
---------------------------------------------------------------------------
1. Approve sidebar order (gates T-40).
2. Pick logo 1/2/3 (gates T-41).
3. Any "Pattern" page you want drawn individually before build? (Coverage.dc.html lists them.)
4. Confirm `main` as base branch for `feat/redesign-v2` (current checkout in Cosmic-Browser is `main`; the sibling folder `Cosmic-Browser-redesign` exists — confirm it is not the intended target).

---------------------------------------------------------------------------
## PART H — Design reference appendix (what the boards actually specify)
---------------------------------------------------------------------------

All design files: `Cosmic Browser Redesign-project/`. Every `M-*.dc.html` board is just two copies (dark, light) of **`Screen.dc.html`** with a `screen=` key; the real spec is in `Screen.dc.html` (+ `TopBar.dc.html` for the top bar). Open it with `python3 -m http.server` in that folder.

### H1. Ticket → board → screen key
| Ticket | Board file | `screen=` | Also read |
|---|---|---|---|
| T-20 shell, T-21 dropdowns | `TopBar.dc.html`, `TopBarShowcase.dc.html` | props `menu=none|tooltip|crumb|tab|picker|wrap`, `thin`, `size` | `Step5` (top bar + rail notes), `Step6` (motion) |
| T-22 sidebar | `Screen.dc.html` (sidebar block) | any | `Step5` (order, gated) |
| T-31 Dashboard | `M-Dashboard`, `M-Dashboard1920` | `dashboard` | stages, stats, chips rows |
| T-32 Toolbox | `M-Toolbox`, `M-Toolbox1920` | `toolbox` | Step6 pager rules |
| T-33 Connectors | `M-Connectors` | `connectors` | |
| T-34 Xomni | `M-Xomni`, `M-Split` | `xomni`, `split` | engines/modes pills |
| T-35 Embedded | `M-Embedded` | `embedded` | Step6 loaders |
| T-36 Scan | `M-Scan` | `scan` | findings, progress + Cancel |
| T-37 Cleanup | `M-Cleanup` | `utility` | action bar |
| T-38 Forms | `M-Keys`, `M-Account` | `form`, `account` | masked values |
| T-39 Health | `M-Health` | `computer` | gauges |
| T-39a Card pages | `M-CardPage` | `cardpage` | stats + empty state |
| T-39b Logs/Approvals | `M-Logs`, `M-Approvals` | `logs`, `approvals` | 40 px virtual rows; banner |
| T-39c Modals/small | `M-Settings`, `M-NewTab`, `M-Voids`, `M-RailPanel`, `M-States` | `settings`, `newtab`, `voids`, `railpanel`, `states` | |
| T-41 Logo | `Logo.dc.html` | 3 options | owner picks |
| Tokens | `DesignSystem.dc.html` (dark), `DesignSystemLight.dc.html`, `handoff/*` | | `Research.dc.html` for rationale |

Screens with **no sidebar**: `newtab`, `voids`, `account`. **No thin bar**: `voids`. Frames: 1280×800 and 1920×1080; sidebar 300 px; right rail 48 px.

### H2. Exact component values from `Screen.dc.html` (use as token names, never raw)
- Button 32 px high (36 px in forms), radius 8, 13 px/500; primary = `--accent`/`--accent-label`; secondary = `--surface-1` + 1 px `--border-strong`.
- Input 36 px, radius 8, 1 px `--border-strong`, on `--surface-1`. Checkbox 18 px radius 5; toggle 40×24, knob 18 px at 3 px / 19 px.
- Card radius 16, padding 18, `--surface-1`, 1 px `--border`. List row 56 px; log row 40 px; table header 36 px caption 12 px/500 on `--surface-2`; table radius 12.
- Badge/chip: badge 22 px pill 12 px/500; filter chip 28 px; pill filter 26 px. Status badges: soft wash of status colour (≈14% on surface) + status text colour.
- Sidebar: head 44 px, title 14/600, search 34 px; group header 30 px, 12 px/600 uppercase +0.06em, `--text-muted`; row 34 px radius 8, selected = solid accent fill + `--accent-label` text + bar (second signal). Footer toolbox line 40 px radius 10.
- Page title: Source Serif 4, 28/34, 500. Section title 16/600. Eyebrow 12/600 uppercase accent-text. Big stat 34/38 600 −0.02em.
- Code block radius 10, mono 12.5/1.6. Close button 32 px radius 8. Modal 460 px (settings 760 px), max-height 560, radius 16, scrim `--scrim`.
- Right-rail panel 320 px, z `--z-drawer`. Action bar radius 12, `--shadow-md`. Banner radius 12, 1 px warning border + warning wash.
- Focus ring: 2 px `--bg` gap + 2 px `--accent-text` ring.

### H3. Top bar (from `TopBar.dc.html`) — READ THE CHANGE WARNING
Structure: window bar (min 44 px, own bg `--win`) holding **breadcrumb circles** (28 px) + divider + **tab circles** (32 px) + dashed "+" picker circle (32 px) + window controls (36×28); address bar 44 px (back/forward/reload 32 px icon buttons, pill field 32 px radius 999, clear, bolt, avatar 28 px circle); thin bar 28 px 12 px text. Tab status dot 10 px (ok/warn/bad), count badge 16 px pill. Tab menu rows 36 px: Open, Restart agent, Show logs, Open in Split, Pin, Close. Picker lists 8 pages with group labels. Breadcrumb order unchanged: Void 01 → Milky Way → Orion Spur → Solar System → Earth → Observatory → Voids Plans → person → workspace → All Profiles. Tabs: Dashboard, Hermes, Paperclip, OpenClaw, System health, New tab…; "wrap" mode shows all tabs on two rows.
Extra tokens needed: `--win`, `--field`, `--circle`, `--hover`, `--topbar-tooltip`.

**⚠ CHANGE WARNING for T-20/T-21:** the design turns breadcrumbs and tabs into *circles with tooltips* (today they are text). That is a layout change, not just colour. The owner said nav + dropdowns must keep working the same. Rule: **same data, same click/keyboard/menu behaviour, same order; only the presentation moves to circles.** Add an accessible name + tooltip to every circle so nothing is lost. If any behaviour cannot be preserved, stop and ask — do not drop it.

### H4. Sidebar groups (design shows TODAY's order; the proposed order below is GATED — T-40)
Today (as drawn): Start (Dashboard, About, Permissions, Schedules & checks) · Smart AI (Xomni, Hermes, Paperclip, OpenClaw, MCP & access) · Toolbox (Free APIs, MCP servers, Connectors) · Our scope · Project cards (L12) (0) · Life · Individual profile cards (Freelancing Project, Content Creation, Auto Knowledge Scraper, …31) · Money (Money and risks) · Journey (Targets and wishes, Tries and failures, Daily check-in) · My Computer (Overview, System health, Space & Disk, Toolkit) · Security Center (Scan Center, Hardening & Repos, Sandbox Lab) · Cleanup & Sync (Cleanup Advisor, Workshop Sync, Protected Items, Vault) · Command Center (Approvals, Agent Access, Card Activity) · Keys & Access · Logs.
Proposed (Step5, needs owner OK): Home · Smart AI · Cards (searchable, pinned first, 10 at a time + "Show more (21)") · Life (Money + Journey merged) · Toolbox (duplicate block removed; six switches become one footer line "Toolbox · 6/6 on") · My Computer · Safety (Security Center + Command Center) · Maintenance (collapsed) · Settings (collapsed: Keys & access, Card logs, Card Activity). **All item names and URLs unchanged; every page stays reachable.**

### H5. Motion (from `Step6`) — all 120–200 ms, `--ease`; reduced motion = instant
Hover rows/buttons/tabs: bg fade to `--surface-2` 120 ms · Menus/dropdowns: fade + slide down 4 px, 140 in / 100 out, one open at a time (reduced: fade only) · Right-rail panel: slide 16 px + fade 180 ms · Modal: scrim fade, dialog fades + rises 8 px 160 ms · Sidebar group: height ease + chevron rotate 90° 160 ms · Tab/page change: content fade 140 ms, active marker slides · Top-bar circle: tooltip after 250 ms slides 4 px; dropdown 140 ms · Selected row/chip/rail icon: accent pill fades + scales from 97% 160 ms · Selected card: ring + lift 3 px + "Current" chip · Toggle/checkbox: knob slides 120 ms, then "Saving…" → "Saved" (optimistic; on error revert + toast with Retry) · Toast: rise 8 px, stay 4 s, pause on hover · Skeleton shimmer 1.2 s loop (reduced: static) · Window progress: 2 px accent bar under tab row.

### H6. Loading / paging rules (from `Step6`) — apply only where the data already exists; do not change data code
Dashboard: skeleton cards at final size, stat tiles "–" · Toolbox lists (2,479 / 5,062 / 1,735 rows): skeleton rows, "Searching…", pager (count, range, size 25/50/100, first/prev/next/last, jump), fixed 56 px rows, visible rows only · Scraper lists (tens of thousands): infinite scroll, "Showing 1–50 of 41,306" pinned, filters visible · Sidebar 31 cards: search, pinned first, 10 at a time · Xomni: three dots then stream, stop button, older chats in pages of 20, offline chip + explanation, error → retry · Scan/downloads/research/scraping: spinner button + progress with percent + Cancel; findings paged 50; "approval needed" banner with Review/Approve; nothing runs until approved · Card logs: 40 px virtualised rows, filter chips, "Showing 1–100 of 12,408", empty "Nothing logged yet" · Every screen has: loading, empty, error, offline, no results, partial, approval states (`screen=states`).

### H7. Colour migration map (from `Step7`) — apply by search-and-replace per file
`#f8fafc`(214) `#e2e8f0`(74) → `--text` · `#cbd5e1`(204) `#94a3b8`(376) → `--text-secondary` (hints/meta only → `--text-muted`) · `#64748b`(237) → `--text-muted` (old value fails 4.5:1) · `#ffffff`(63) → `--accent-label` or `--text` (check each) · `#4ade80`/`#86efac` → `--success` · `#f87171`/`#fca5a5` → `--danger` (+icon+label) · `#60a5fa` → `--info` · `#6366f1`/`#a5b4fc` → `--accent`/`--accent-text` (old indigo+violet both removed) · `#2a2f3d`(52) → `--surface-2` · gold/orange/red page gradients → `--accent-soft` wash via `data-tint`, **no gradients**.

### H8. Per-ticket no-feature-lost check (run before each commit)
1. Same pages reachable from the same entry points (sidebar row, tab, picker, rail).
2. Same items, same order, same labels, same counts (e.g. 31 cards, 2,479 rows).
3. Every control still fires the same handler (characterization tests from T-03 plus per-page click tests).
4. Keyboard: Tab order, Esc closes, arrows in menus, focus ring visible.
5. Both themes, 1280×800 and 1920×1080, reduced-motion on.
6. No new colour literal; no inline colour style; files ≤ 300 lines.
7. Text content diff = none (grep the strings before/after).
