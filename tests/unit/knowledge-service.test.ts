import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createAgentHub } from '../../src/main/collections/agent-hub'
import { AgentMemory } from '../../src/main/collections/agent-memory'
import { createKnowledge, type Knowledge } from '../../src/main/knowledge'

const T0 = Date.UTC(2026, 10, 27, 8)
const iso = (t: number): string => new Date(t).toISOString()
const day = (site: string, titles: string[], at = T0) => titles.map((t, i) => ({ title: t, url: `https://${site}.ex/${encodeURIComponent(t)}`, publishedAt: iso(at - i * 3600_000), snippet: `${t}.`, sourceId: `${site}:f`, siteId: site, hash: `${site}-${t}`, fetchedAt: iso(at) }))

describe('knowledge service: import, dual-write, scoped evidence for the agents', () => {
  let dir: string; let k: Knowledge
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'ksvc-'))
    k = createKnowledge(dir, () => T0)
    k.setScope(async (n) => (n.scope === 'card' ? (n.id === 'c-news' ? ['bbc'] : ['jobsite']) : n.scope === 'profile' ? ['bbc', 'jobsite'] : null))
    const kv = new Map<string, string>([
      ['history/bbc/2026-11-26.json', JSON.stringify(day('bbc', ['Rupee falls to record low', 'Monsoon ends'], T0 - 86_400_000))],
      ['history/bbc/2026-11-27.json', JSON.stringify(day('bbc', ['Parliament winter session opens']))],
      ['items/jobsite_f.json', JSON.stringify(day('jobsite', ['Remote React developer, $40/hour']))],
      ['runs/bbc.json', JSON.stringify([{ at: T0, outcome: 'ok', items: 3, newItems: 1, durationMs: 800 }])],
      ['history/bbc/broken.json', '{not json']
    ])
    const r = await k.importFrom({ read: (key) => kv.get(key) ?? null, list: (p) => [...kv.keys()].filter((x) => x.startsWith(p)) })
    expect(r).toEqual({ sites: 2, items: 4 })
  })
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('the import keeps real dates and runs; importing again does nothing', async () => {
    expect(k.stats()).toMatchObject({ items: 4, sources: 2, runs: 1, imported: true })
    expect(await k.importFrom({ read: () => '[]', list: () => ['history/x/1.json'] })).toEqual({ sites: 0, items: 0 })
  })

  it('a new scraper read is copied in; a bad item never breaks the scrapers', () => {
    k.onRead('bbc', day('bbc', ['Cyclone warning for the east coast']))
    k.onRead('bbc', [{ bogus: true } as never])
    expect(k.stats().items).toBe(5)
  })

  it('evidence is scoped and dated: a card only sees its own websites', async () => {
    const card = await k.evidence({ scope: 'card', id: 'c-jobs' }, 'rupee developer')
    expect(card.hits.map((h) => h.source)).toEqual(['jobsite'])
    const top = await k.evidence({ scope: 'void', id: '' }, 'rupee record')
    expect(top.text).toMatch(/\[K1\] Rupee falls to record low — bbc · https:\/\/bbc\.ex\/.* · published 2026-11-26 08:00 UTC/)
  })

  it('the agent hub gives the planet Xomni the stored facts from everything under it, with dates', async () => {
    const chat = vi.fn(async () => 'The rupee fell to a record low on 26 Nov (bbc).')
    const hub = createAgentHub({
      memory: new AgentMemory(join(dir, 'agents.sqlite')),
      cards: async () => [{ id: 'c-news', name: 'News', profileId: 'p1', companyId: 'w1' }],
      profileNames: async () => new Map([['p1', 'Me']]), workspaceNames: async () => new Map([['w1', 'Mine']]),
      askCard: async () => ({ ok: true, value: 'card reply' }), chat,
      evidence: async (scope, id, q) => (await k.evidence({ scope, id }, q)).text
    })
    const r = await hub.ask({ scope: 'planet', id: 'earth', message: 'what happened to the rupee?' } as never)
    expect(r.ok).toBe(true)
    const prompt = JSON.stringify(chat.mock.calls.at(-1))
    expect(prompt).toMatch(/stored_facts/)
    expect(prompt).toMatch(/Rupee falls to record low/)
    expect(prompt).toMatch(/2026-11-26/)
  })
})
