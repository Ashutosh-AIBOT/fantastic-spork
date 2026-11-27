import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KnowledgeStore, type InItem } from '../../src/main/knowledge/store'
import { keepCited, periodOf, Summaries } from '../../src/main/knowledge/summaries'

const T0 = Date.UTC(2026, 10, 27, 8, 0, 0)
const iso = (t: number): string => new Date(t).toISOString()
let n = 0
const item = (site: string, title: string, at = T0): InItem => ({ title, url: `https://${site}.ex/${++n}`, publishedAt: iso(at), snippet: `${title}. Details.`, sourceId: `${site}:f`, siteId: site, hash: `h${n}`, fetchedAt: iso(at) })

describe('periods and citation checks', () => {
  it('day / week (Monday) / month in UTC', () => {
    expect(periodOf('day', T0).start).toBe('2026-11-27')
    expect(periodOf('week', T0).start).toBe('2026-11-23')
    expect(periodOf('month', T0)).toMatchObject({ start: '2026-11', from: Date.UTC(2026, 10, 1), to: Date.UTC(2026, 11, 1) })
  })
  it('a sentence without a real evidence number is dropped', () => {
    const k = keepCited('Markets rose [1]. Aliens landed. Gold fell [2][9].', 2)
    expect(k.text).toBe('Markets rose [1]. Gold fell [2][9].')
    expect(k).toMatchObject({ used: [1, 2], dropped: 1 })
  })
})

describe('3 summaries of a level', () => {
  let dir: string; let ks: KnowledgeStore; let s: Summaries; let now = T0
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'sum-')); now = T0
    ks = new KnowledgeStore(join(dir, 'k.db'), () => now)
    s = new Summaries({ db: ks.db, dataVersion: () => ks.dataVersion(), now: () => now })
    ks.ingest('bbc', [item('bbc', 'Rupee hits record low'), item('bbc', 'Monsoon ends early')])
    ks.ingest('reuters', [item('reuters', 'Rupee hits a record low')])
    ks.ingest('techcrunch', [item('techcrunch', 'AI startup raises seed round')])
    ks.addRun('bbc', { at: T0, outcome: 'ok', items: 2, newItems: 2, durationMs: 900 })
    ks.addRun('dead', { at: T0, outcome: 'error', items: 0, newItems: 0, durationMs: 50, reason: 'timeout' })
  })
  afterEach(() => { ks.close(); rmSync(dir, { recursive: true, force: true }) })

  it('Numbers: free (no AI), for the level\'s own scope, cached until data changes, kept as history', () => {
    const card = s.numbers('card:news', ['bbc', 'reuters', 'dead'], 'day')
    expect(card.by).toBe('sql')
    expect(card.text).toMatch(/^3 new items from 2 sites \(2026-11-27, day\)\./)
    expect(card.text).toMatch(/1 site failed every read: dead/)
    expect(card.text).toMatch(/Top: Rupee hits record low \(2 sites\)/)
    const top = s.numbers('void', null, 'day')
    expect(top.text).toMatch(/^4 new items from 3 sites/)
    expect(s.numbers('card:news', ['bbc', 'reuters', 'dead'], 'day').id).toBe(card.id) // cached
    now = T0 + 3600_000; ks.ingest('bbc', [item('bbc', 'Budget session begins', now)])
    const again = s.numbers('card:news', ['bbc', 'reuters', 'dead'], 'day')
    expect(again.id).not.toBe(card.id)
    expect(again.text).toMatch(/^4 new items/)
    expect(s.history('card:news', 'numbers').map((h) => h.id)).toEqual([again.id, card.id])
  })

  it('Story: AI writes it from the evidence; uncited sentences dropped; citations point at real items', async () => {
    const chat = vi.fn(async () => 'The rupee hit a record low, reported by two sites [1]. Something unsupported happened. A startup raised money [3].')
    const st = await s.story('void', 'The Void', null, 'day', chat)
    expect(st!.by).toBe('ai')
    expect(st!.text).not.toMatch(/unsupported/)
    expect((st!.cites as Array<{ title: string }>).map((c) => c.title)).toEqual(expect.arrayContaining([expect.stringMatching(/Rupee/)]))
    const prompt = (chat.mock.calls[0] as unknown as [Array<{ content: string }>])[0]![1]!.content
    expect(prompt).toMatch(/<evidence>/)
    expect(prompt).toMatch(/also reuters|also bbc/)
    await s.story('void', 'The Void', null, 'day', chat)
    expect(chat).toHaveBeenCalledTimes(1) // cached until new data
  })

  it('Story bottom-up: a parent sees what the levels under it said', async () => {
    const chat = vi.fn(async () => 'Rupee news [1].')
    await s.story('card:news', 'News card', ['bbc', 'reuters'], 'day', chat)
    await s.story('profile:me', 'Profile Home', ['bbc', 'reuters', 'techcrunch'], 'day', chat, [{ node: 'card:news', name: 'News card' }])
    const prompt = (chat.mock.calls[1] as unknown as [Array<{ content: string }>])[0]![1]!.content
    expect(prompt).toMatch(/What the levels under it said:\n- News card: Rupee news/)
  })

  it('For you: points tied to the goals; nothing new = says so without an AI call', async () => {
    const chat = vi.fn(async () => '• Rupee at a record low — matters to Stage 1 income in dollars · high · next step: invoice in USD [1]')
    const fy = await s.forYou('profile:me', 'Profile Home', null, 'Stage 1: $5,000/mo family safety runway; freelance income in dollars', 'day', chat)
    expect(fy!.text).toMatch(/^• Rupee at a record low/)
    const empty = await s.forYou('card:none', 'Empty', [], 'goals', 'day', chat)
    expect(empty!.text).toBe('Nothing important for your goals in this period.')
    expect(chat).toHaveBeenCalledTimes(1)
  })

  it('without an AI, Story and For you are simply not built (Numbers always are)', async () => {
    expect(await s.story('void', 'V', null, 'day', null)).toBeNull()
    expect(s.numbers('void', null, 'day').text).toMatch(/new items/)
  })
})
