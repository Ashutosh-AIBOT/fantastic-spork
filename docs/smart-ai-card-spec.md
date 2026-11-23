# Smart AI profile card: what the Freelancer card has, what ours has, and what to build

Written for the owner (Ashutosh) and for whoever builds this next. Statuses: ✅ done and tested, 🟡 done but not seen in the live window, ❌ not done, ❓ not checked.

## 0. The rule
The Smart AI card must look and behave like the Freelancer card in every way a card does, with its own pages. The Freelancer code is never edited beyond one-line switches that choose the Smart AI screen by `cardType === 'smart_ai'` (the way Domain Scrapper is chosen). Everything new lives in `src/renderer/src/components/smart-ai/`, `src/cards-collection/smart-ai/` and `src/main/laptop/`.

## 1. Why the card looked bare in your screenshots (found)
`useHomeView()` in `renderer/src/lib/cosmos.ts` is `true` when the navigation mode is **Home**. In Home mode `OmniboxBar.tsx:25` hides the thin bar (pin, collapse, Split) and the card sidebar is not drawn. Voids Plans opens in Home mode, so the card opened with no chrome. Fix made: opening a card now first switches to **Working Space** mode (`lib/open-card.ts`, `switchTo({ mode: 'company' })`). 🟡 Not seen in the live window yet.

## 2. Everything the Freelancer card has

### 2a. The screen every card gets (shared shell)
| Part | Where | Smart AI card |
|---|---|---|
| Tab strip with the card's tab | `components/browser/omnibox-bar/OmniboxBarCosmicTabStrip1.tsx` | 🟡 |
| Search / address bar (shows the real URL of the open tab) | `OmniboxBarCosmicNavRow2.tsx` | 🟡 |
| Thin bar: 📌 pin message, left sidebar collapse, **Split**, right sidebar collapse | `OmniboxBarCosmicBookmarksBar3.tsx` | 🟡 (was hidden by Home mode) |
| Left sidebar "Projects & Workspaces": Google email + Continue with Google, project row with pin / mute / hide / delete, expand to the card's tabs | `freelancer/renderer/BasicSidebarProjectTree.tsx`, `SidebarContainer.tsx` | 🟡 rows replaced for `smart_ai` by `smart-ai/SmartAiRows.tsx` |
| Right rail: Current Tab tools, Current Agent (Xomni), Dashboard Edit, Project Card Logs, Observability & Security, **Add Power ⚡**, Settings ⚙ | `platforms/components/RightSidebarCollapsedRail.tsx`, `RightSidebar.tsx` | ❓ never checked on this card |
| Split screen: tab + Xomni, Xomni alone, draggable divider | `useDashboard.ts` `splitMode`, `layout/SuiteSplit.tsx`, `PlatformSplitContainer.tsx` | ❓ available by rule (`splitAvailableFor`), never tried |
| Card header, settings modal, logs modal, delete/hide confirmation | `CardHead.tsx`, `ProjectSettingsTab.tsx`, `ProjectCardLogsModal.tsx`, `CardRemoveOrDeleteModal.tsx` | ❓ |

### 2b. What is specific to the Freelancer card
| Feature | Where | Smart AI card |
|---|---|---|
| **Dashboard** of client work: Progress, Status, Waiting on you, Client mood, Our response time, Last client contact, Where it stands, Needs your attention, Decisions & Agreements, Finish setup, Client ask | `freelancer/renderer/dashboard-page/*` | ❌ on purpose: replaced by the old profile Dashboard (goal, stats) and the laptop overview |
| **Xomni** card agent: chat, auto-reply (Mention & DM only / all), tone, "Ask about this project (@ accounts, # channels, / commands)" | `AgentChatPanel.tsx`, `main/dashboard/chat-*` | 🟡 replaced by `SmartAiXomni` (chats of this card, sources, collapsible sides, answers laptop questions from a live reading); no auto-reply or tone (not needed) |
| Slack, Teams, WhatsApp, AgentWork tabs with sign-in and readers | `All-Scrapping/suites-collection/full-control/*` | ❌ on purpose (not wanted) |
| Claude, ChatGPT tabs | `shared/base-app-presets.ts` | ❌ on purpose |
| Tab presets (Options 0-4), custom links added to the profile | `base-app-presets.ts`, `card.json` | 🟡 `layoutItemsFor('…','smart_ai')` gives Hermes, Paperclip, OpenClaw, System health |
| Add Power (what the card may control) | `freelancer/renderer/add-power/*`, `card.json` `powers.allowed` | ❓ `automation-flows/*` only; not opened |
| Schedules, run logs, secrets, AI key per card / per tab / global | `SchedulesPage.tsx`, `RunLogsModal.tsx`, `SecretsPanel.tsx`, `CardKeyField.tsx` | ❌ no schedule or logs; AI key field is not on the Smart AI Xomni |
| Mute / pin card, hide from sidebar, delete card | `BasicSidebarProjectTree.tsx` | 🟡 same row |

### 2c. What the old profile Home had (now pages of the card sidebar)
Dashboard (goal, stages, stats, today, ways, latest tries), About me, Home, School, College, Company worker, Content creation, Social media, Trader, Freelancer, Business, More ways, Money and risks, Targets and wishes, Tries and failures, Daily check-in. Restored from git into `smart-ai/person/`, same pages, same saved answers (`window.api.people.*`, `main/people/person-data-store.ts`). 🟡

### 2d. The Smart AI tabs
Hermes `http://127.0.0.1:9119/`, Paperclip `http://127.0.0.1:3100/`, OpenClaw `http://127.0.0.1:18789/`, System health `http://127.0.0.1:47321/health` (served by the app to this laptop only, `main/laptop/health-server.ts`). Started on launch when a Smart AI card exists (`main/laptop/index.ts`). 🟡

## 3. Isolation (what must be per card, and where it stands)
| Thing | How the Freelancer card does it | Smart AI card |
|---|---|---|
| Browser sessions (cookies, logins) | one partition per card tab: `persist:card-<id>-web` or `persist:co.<company>.card.<id>.tab.web` (`main/profiles/card-session-registry.ts`, `shared/isolation.ts`) | ✅ same code; the card's tabs use their own partition |
| Google login | copied only profile → that profile's cards (`main/profiles/card-web-sync.ts`), your rule: shared to every card of the profile | ✅ unchanged |
| Card data (project, settings, history, deltas, run logs) | `monitors.json`, `main/dashboard/*-store.ts`, per card id | ✅ the card is a normal project record |
| Which world / person sees the card | scoped stores by id prefix (`vp-<person>-…`) | ✅ 7 cards, one per person, tested |
| Xomni history | card agent traces `scope: 'card'`, id = card id | ✅ only this card's chats listed |
| Person pages (About me, targets...) | n/a | ✅ saved per person id |
| Hermes / Paperclip / OpenClaw / System health content | n/a | ⚠️ **cannot be per card**: one laptop, one Hermes, one Paperclip. Only the browser session of the tab is per card |
| Delete card wipes its data | `monitor-store.deleteProject` + session clear | ❓ not tried; Voids Plans starter cards are re-added at every start |

## 4. Build list, in order (each step: typecheck, architecture tests, then look at it in the app)
1. **Open it right**: card opens in Working Space mode (done) and shows tab strip, thin bar, left sidebar, right rail. Check each of them is visible.
2. **Right rail**: open Add Power, Logs, Observability, Settings on the Smart AI card; fix anything that assumes Slack. Add `CardKeyField` (its own AI key) to the Smart AI Xomni.
3. **Split**: tab beside Xomni and Xomni alone on Hermes, Paperclip, OpenClaw, System health.
4. **Sidebar**: confirm the 21 rows, keys (`smart:<page>`, `xomni`, `c:preset:<id>`), the active row follows the open page and the address bar shows the real URL for tabs.
5. **Delete / hide / mute** the card; confirm what is wiped.
6. **Decide** whether the card also needs Schedules and Logs (a laptop health check on a timer is the natural use).
7. **Hermes ↔ Xomni over ACP** (`hermes acp`), so Hermes can observe the profile; separate task.

## 5. Acceptance check (do this in the app)
Open the People dropdown → a Voids Plans name → the card opens with: tab strip, thin bar, left sidebar with the 21 rows, right rail. Click every row; the six Smart AI rows show their page or tab; Split works; Xomni answers "how is my laptop?" and its history lists only this card; deleting the card does not touch another person's card.
