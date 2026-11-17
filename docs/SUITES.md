# Site suites: add a suite for any website

A **suite** is a small, independent package for one website (Slack, Teams, WhatsApp, AgentWork, or your own).
The core app never looks inside a suite. It reads one **manifest** and, when a tab's address matches the
manifest, switches that suite's controls on for the card.

## What a suite needs (the minimum)

```ts
import type { SiteSuiteManifest } from '../types'

export const notionSuite: SiteSuiteManifest = {
  id: 'notion',                                   // unique, lower-case, 2-32 chars
  name: 'Notion',                                 // shown in tabs and settings
  icon: '📝',                                     // one emoji or short symbol
  urlPatterns: [{ host: 'www.notion.so' }]        // at least one address the suite owns
}
```

That is a complete, working suite. Everything below is optional.

## Optional parts

| Field | Meaning |
|---|---|
| `description` | one sentence for the settings page |
| `capabilities` | what the suite can do: `control-panel`, `agent-control`, `split-view`, `channels`, `schedule`, `commands` |
| `commands` | chat commands the suite answers, each with a one-line description |
| `platformId` | an existing backend adapter the suite uses (`slack`, `teams`, `whatsapp`) |
| `sessionScope` | where the web login is kept: `profile` (default, shared by that profile's cards) or `card` |

## How addresses match

- `host: 'app.slack.com'` matches exactly that host.
- `host: '*.slack.com'` matches any subdomain (`team.slack.com`, `a.b.slack.com`) but not `slack.com` itself.
- `pathPrefix: '/board'` also requires the path to be `/board` or start with `/board/`.
- The most specific match wins: exact host, then wildcard; a longer path beats a shorter one.
- Only `http` and `https` addresses can match. Look-alikes such as `slack.com.evil.example` never match.
- A wildcard must name a full domain (`*.example.com`), never `*.com` or `*`.
- Two suites cannot claim the same address; registering the second one fails with a clear message.

## Add a suite (4 steps)

1. Copy `src/shared/suites/examples/example-suite.ts` to `src/shared/suites/builtin/<your-id>.ts`.
2. Edit the manifest (id, name, icon, addresses, optional parts).
3. Add it to the list in `src/shared/suites/builtin/index.ts`.
4. Run `npx vitest run tests/unit/suites`. The tests validate every built-in manifest and check that no two overlap.

If something is wrong, the error lists every problem in plain words, for example
`urlPatterns[0].host must be a host like "app.example.com" or "*.example.com" (no scheme, port or path).`

## Rules for a suite

- Independent: its code lives in its own folder with an `AGENTS.md`; other code imports only its `index.ts`.
- Honest: a failed call is shown as failed with the real reason. Never report a success the site did not report.
- Isolated: one web session per scope; a card never reads another card's data.
- Safe by default: an agent may post only where `agentWrite` is on for that channel.
- Small: files stay at or under 300 lines; every behaviour has a test.

## Built-in suites

| Suite | Addresses | Capabilities | Doc |
|---|---|---|---|
| Slack | `app.slack.com`, `*.slack.com` | control, agent, split, channels, schedule, commands | `src/suites-collection/full-control/slack/main/platform/` |
| Microsoft Teams | `teams.microsoft.com`, `teams.live.com`, `teams.cloud.microsoft` | same | `src/suites-collection/full-control/teams/main/platform/` |
| WhatsApp | `web.whatsapp.com` | same | `src/suites-collection/full-control/whatsapp/main/platform/` |
| AgentWork | `agents.excellencetechnologies.in` | control, agent, commands | `src/renderer/src/components/agentwork/` |

## Where things live

- Manifests and the registry: `src/shared/suites/` (pure data, no Electron or React).
- Backend adapters for chat platforms (read channels, scrape): `src/main/platforms/`.
- AgentWork portal client and controls: `src/main/agentwork/`, `src/renderer/src/components/agentwork/`.

## Surface rule (what shows when)
A full-control suite shows its screens only when the card has its power on. Off: the tab's page information, one message ("Add the <Suite> suite power for full control") and an Add Power button; no control page, APIs and storage, tab observability, logs or agent. On: all of them appear at once for that card's tab. Older cards without a powers record keep every suite. The right rail always carries the card-level buttons (logs, observability, settings) and Add Power.

Checklist for a new full-control suite: provide the seven items in `suite.json`; keep screens, agent and logs in the suite folder with its own doors; add its name to the registry; run `npx vitest run tests/architecture tests/ui/suites`.
