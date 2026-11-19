# Codebase map (for people and coding agents)

Read the `AGENTS.md` in a folder before editing it. Every folder under `components`, `cards-collection`, `suites-collection`, `xomni` has one (Purpose, Public API, Rules, Test).

| Folder | What it is | Start here |
|---|---|---|
| `src/registry.json` | Names of cards and suites. The only file you edit to add one. | - |
| `src/cards-collection/<card>/` | One card type, fully separate. | `card.json` |
| `src/All-Scrapping/suites-collection/<group>/<site>/` | One suite (Slack, a scraper, a flow). | `suite.json` |
| `src/xomni/` | The card agent: chat, memory, powers, actions, delegation, ui. | `xomni/AGENTS.md` |
| `src/components/` | Shared pieces (ui, kit, logging, keys, auth). | `components/AGENTS.md` |
| `src/shared/collections/` | Types and validators for the manifests. | `index.ts` |
| `src/shared/a2a/` | The message format between Xomni and child agents. | `index.ts` |
| `src/main/ preload/ renderer/ shared/` | The app shell. | existing `AGENTS.md` files |

## The structure on disk today

```
src/
  registry.json                 names of cards and suites (the only file you edit to add one)
  cards-collection/             one folder per card type
    freelancer/                 card.json (5 presets), index.ts, renderer/ (all screens, one door: renderer/index.ts)
    content-creation/ auto-job-apply/ domain-scraper/ social-media/   card.json + AGENTS.md + index.ts each
    index.ts                    generated from registry.json
  suites-collection/            one folder per suite, fully separate
    full-control/{slack,whatsapp,teams,agentwork}/  suite.json, index.ts (door), main/, renderer/ (door)
    website-scrapers/  automation-flows/            empty, ready for suites
  xomni/                        the card agent: delegation/ chat/ powers/ actions/ (incl. actions/run + ports.ts)
  hubs/                         collection hub rules: model, rules, grants, routing, store (pure; no screens yet)
  components/                   shared UI, kit, logging, keys, auth
  shared/                       contracts and pure rules (collections, a2a, trace, isolation, keys, powers, card-types)
  main/ preload/ renderer/      the app shell; big screens are a thin file plus a `<name>/` folder (hook + blocks)
```

**How a big screen is laid out:** `Screen.tsx` calls one `use<Screen>` hook (all state) and draws blocks from the folder next to it. Edit state in the hook, markup in the block.

**Still in the shell (main side):** the card's services in `main/dashboard` (sync engine, chat service, stores), `main/profiles`, and the IPC files.

## Rules that tests enforce
- A card, suite or Xomni part imports only itself, `components/` and `shared/`; never a sibling.
- Every file in these folders is <= 120 lines; one job per file.
- Every folder has `AGENTS.md` with Purpose, Rules, Test.
- `registry.json` names must match folders on disk; manifests must validate.
- A full-control suite provides: session, observability, control-page, logs, agent, permissions, health.
- A request between agents never crosses cards.

## Add a suite
1. Copy `src/All-Scrapping/suites-collection/_template` to `src/All-Scrapping/suites-collection/<group>/<name>`.
2. Edit `suite.json` (id, name, icon, urlPatterns, provides, permissions).
3. Add `"<group>/<name>"` to `src/registry.json`.
4. Give the folder an `index.ts` (the public door), then run `npm run gen:collections`.
5. `npx vitest run tests/architecture`

## Add a card
Same, with `src/cards-collection/_template` and the `cards` list.

Check: `npx vitest run tests/architecture tests/unit/collections`.
