# Codebase map (for people and coding agents)

Read the `AGENTS.md` in a folder before editing it. Every folder under `components`, `cards-collection`, `suites-collection`, `xomni` has one (Purpose, Public API, Rules, Test).

| Folder | What it is | Start here |
|---|---|---|
| `src/registry.json` | Names of cards and suites. The only file you edit to add one. | - |
| `src/cards-collection/<card>/` | One card type, fully separate. | `card.json` |
| `src/suites-collection/<group>/<site>/` | One suite (Slack, a scraper, a flow). | `suite.json` |
| `src/xomni/` | The card agent: chat, memory, powers, actions, delegation, ui. | `xomni/AGENTS.md` |
| `src/components/` | Shared pieces (ui, kit, logging, keys, auth). | `components/AGENTS.md` |
| `src/shared/collections/` | Types and validators for the manifests. | `index.ts` |
| `src/shared/a2a/` | The message format between Xomni and child agents. | `index.ts` |
| `src/main/ preload/ renderer/ shared/` | The app shell. | existing `AGENTS.md` files |

## The structure on disk today

```
src/
  registry.json                 names of cards and suites (the only file you edit to add one)
  suites-collection/            one folder per suite, fully separate
    full-control/
      slack/       suite.json  index.ts (door)  main/{api,reader,platform,child-agent,port}  renderer/  shared/
      whatsapp/    suite.json  index.ts (door)  main/{reader,platform}
      teams/       suite.json  index.ts (door)  main/{reader,platform}
      agentwork/   suite.json  index.ts (door)  main/  renderer/ (door: renderer/index.ts)
    website-scrapers/  automation-flows/        empty, ready for suites
    index.ts                    generated from registry.json
  xomni/                        the card agent: delegation/ is built; actions, chat, memory, powers, ui hold their rules
  cards-collection/freelancer/  card.json (presets) - the card's code has not moved yet
  components/                   shared UI, kit, logging, keys, auth (rules only; code still in renderer/main)
  main/ preload/ renderer/ shared/   the app shell
```

**Not moved yet (still in the shell):** the freelancer card UI (`renderer/.../dashboard`), the Xomni services that need the app's stores (`main/dashboard/chat-service`, `agent-actions/`, `chat-send/`, `chat-read/`, `agent-action-detector`), and the shared UI kit. Slack, WhatsApp and Teams screens and Xomni's six pure rule files are moved. Two shims at `src/main/slack/` exist only for files another session is still editing.

## Rules that tests enforce
- A card, suite or Xomni part imports only itself, `components/` and `shared/`; never a sibling.
- Every file in these folders is <= 120 lines; one job per file.
- Every folder has `AGENTS.md` with Purpose, Rules, Test.
- `registry.json` names must match folders on disk; manifests must validate.
- A full-control suite provides: session, observability, control-page, logs, agent, permissions, health.
- A request between agents never crosses cards.

## Add a suite
1. Copy `src/suites-collection/_template` to `src/suites-collection/<group>/<name>`.
2. Edit `suite.json` (id, name, icon, urlPatterns, provides, permissions).
3. Add `"<group>/<name>"` to `src/registry.json`.
4. Give the folder an `index.ts` (the public door), then run `npm run gen:collections`.
5. `npx vitest run tests/architecture`

## Add a card
Same, with `src/cards-collection/_template` and the `cards` list.

Check: `npx vitest run tests/architecture tests/unit/collections`.
