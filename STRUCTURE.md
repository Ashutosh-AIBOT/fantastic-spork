# Project structure

What every folder and file at the top of `Cosmic-Browser/` is for. For the inside of `src/`, read [docs/CODEBASE-MAP.md](docs/CODEBASE-MAP.md) and the `AGENTS.md` in each folder.

## Folders

| Folder | What is inside | Needed? |
|---|---|---|
| `src/` | All application code (see below). | Yes |
| `tests/` | `unit/` (logic), `ui/` (screens), `architecture/` (rules that guard the folder layout and file sizes), `audit/` (security and quality checks), `helpers/` (shared test helpers). | Yes |
| `docs/` | Written guides: `ARCHITECTURE.md`, `CODEBASE-MAP.md`, `COSMIC_SYSTEM_SPECIFICATION.md`, `PERMISSIONS_AND_HIERARCHY.md`, `CONTROLLER_PAGE_GUIDE.md`, `SUITES.md`. | Yes |
| `scripts/` | Small command-line tools: `clean-env.mjs` (launcher), `gen-collections.mjs` (builds the registry door), `move-files.mjs` (safe file mover that rewrites imports), `verify-cosmic-boundary.mjs`, mac signing helpers, icon generators, `install-desktop-launcher.sh`. | Yes |
| `build/` | Packaging resources for electron-builder: icons (`icon.png`, `.ico`, `.icns`, `icons/`), `entitlements.mac.plist`, `afterPack.cjs`. | Yes |
| `resources/` | Images the running app loads: `icon.png`, `dockIcon.png`, `trayIcon.png`. | Yes |
| `.github/workflows/` | CI: `ci.yml` (typecheck and tests), `build-all-platforms.yml` (installers). | Yes |
| `.agents/` | Project skills for coding agents (one folder per skill, each with `SKILL.md`). Locked by `skills-lock.json`. | Yes, for agent work |
| `.scratch/` | Planning notes kept with the code: `architecture-v2/` (plan, review, tickets, roadmap, progress, hub design), `refactor-plan/`, `remediation/`, `freelancer-project-card/`, `issues/`. | Optional; delete when the plans are done |
| `.vscode/` | Editor settings, debug launch config, recommended extensions. | Optional |
| `node_modules/` | Installed packages (not committed). | Generated |

Removed as not needed: `dist/` and `out/` (build output, rebuilt by `npm run build`), `.tmp/` and `.superpowers/` (empty or leftover), `tsconfig.node.tsbuildinfo` (cache), `init` (a stub that did nothing useful and was once used to hide malware; removed from every npm script), `pnpm-lock.yaml` and `pnpm-workspace.yaml` (the project uses npm and `package-lock.json`), `FINAL_COSMIC_DUAL_REPO_STABILIZATION_POLICY.md` (about a second repository that no longer exists), `.env_dashboard` (an unused template), and four one-off scripts (`capture-*`, `dev-add-workspace`, `dev-read-dashboard`).

## Files

| File | What it is |
|---|---|
| `package.json`, `package-lock.json` | Dependencies and npm scripts (`dev`, `build`, `test`, `typecheck`, `gen:collections`, `verify:collections`). |
| `tsconfig.json`, `tsconfig.node.json`, `tsconfig.web.json` | TypeScript settings: the main process and the screens are checked separately. |
| `electron.vite.config.ts` | Bundler settings for main, preload and renderer. |
| `electron-builder.yml` | Installer settings (AppImage and deb, dmg and zip, NSIS). Carries no secrets. |
| `vitest.config.ts` | Test runner settings. |
| `eslint.config.mjs` | Lint rules. |
| `.prettierrc.yaml`, `.prettierignore`, `.editorconfig` | Formatting rules. |
| `.gitignore` | What git skips (`node_modules`, `dist`, `out`, `.env`). |
| `.env` | Your local secrets and settings (not committed). `.env.example` shows the names. |
| `README.md` | How to install, run and build. |
| `GLOSSARY.md` | Shared words used in code and docs (also read by the agent skills). |
| `run.sh` | Linux helper: `./run.sh dev`, `unpack`, `pack`, `appimage`. |
| `launch-cosmic.sh` | Starts the built app (unpacked binary if present, otherwise dev). |
| `skills-lock.json` | Versions of the skills in `.agents/`. |
| `STRUCTURE.md` | This file. |

## Inside `src/`

| Folder | Job |
|---|---|
| `registry.json` | Names of the cards and suites. The only file to edit to add one. |
| `cards-collection/` | One folder per card type: `freelancer/` (with all its screens in `renderer/`), `content-creation/`, `auto-job-apply/`, `domain-scraper/`, `social-media/`, plus `_template/`. |
| `All-Scrapping/suites-collection/` | Site integrations: `full-control/{slack,whatsapp,teams,agentwork}/`, plus empty `website-scrapers/` and `automation-flows/`. |
| `xomni/` | The card agent: `chat/`, `powers/`, `actions/` (and `actions/run/`), `delegation/`, `memory/`, `ui/`. |
| `hubs/` | Collection hub rules: model, grants, routing checks, store. No screens yet. |
| `components/` | Shared UI, keys, logging and auth pieces. |
| `main/` | The Electron main process: dashboard services, profiles, IPC, storage, trace, company, hubs persistence. |
| `preload/` | The safe bridge that gives screens `window.api`. |
| `renderer/` | The app shell screens: `App.tsx` and `app/`, `layout/`, `components/`, `platforms/`, `hooks/`, `lib/`, `styles/`. |
| `shared/` | Types and pure rules used by more than one side: contracts, collections, a2a, trace, isolation, keys, powers, card types, base layouts. |

## Adding things

- A card or suite: copy its `_template/`, edit `card.json` or `suite.json`, add the name to `src/registry.json`, run `npm run gen:collections`, then `npx vitest run tests/architecture`.
- Before editing any folder, read its `AGENTS.md` (purpose, interface, rules, test command).
