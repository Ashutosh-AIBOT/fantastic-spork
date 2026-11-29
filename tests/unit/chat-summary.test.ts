import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { ChatSummariser, parseSummary } from '../../src/main/chat-summary'
import { DeskStore } from '../../src/main/knowledge-desk/store'

const DAY = 86_400_000
const NOW = new Date(2026, 10, 29, 23, 55).getTime()
const msg = (id: number, mine: boolean, text: string) => ({ id, mine, text })
function setup(ask: (p: string) => Promise<string>, jobs: unknown[] = []) {
  const dir = mkdtempSync(join(tmpdir(), 'chatsum-')); const chats = join(dir, 'chats'); mkdirSync(chats)
  const conv = (id: string, title: string, age: number) => ({ id, title, createdAt: NOW - age * DAY, updatedAt: NOW - age * DAY, msgs: [msg(1, true, 'How do I price a freelance AI project?'), msg(2, false, 'Charge per milestone, 30% upfront.')] })
  writeFileSync(join(chats, 'card-a.json'), JSON.stringify({ key: 'card-a', savedAt: NOW, convs: [conv('old1', 'Pricing', 20), conv('new1', 'Today', 1)] }))
  const desk = new DeskStore(join(dir, 'desk'), () => NOW); const lines: string[] = []
  const s = new ChatSummariser({ chatsDir: chats, stateFile: join(dir, 'state.json'), desk, personId: 'p', research: () => jobs as never, ask, now: () => NOW, record: (e) => lines.push(e.title) })
  return { s, desk, chats, dir, lines }
}
const reply = '{"summary":"Pricing advice: charge per milestone.","facts":[{"text":"Charge per milestone with 30% upfront","msg":2}]}'

describe('smart cleaning of chats and research (B-06)', () => {
  it('summarises only chats older than 14 days; each fact keeps its address', async () => {
    const ask = vi.fn(async () => reply); const x = setup(ask); const r = await x.s.run()
    expect(ask).toHaveBeenCalledTimes(1); expect(r).toMatchObject({ chats: 1, research: 0, facts: 1 })
    const items = x.desk.list('p', { limit: 10 })
    expect(items.map((i) => i.url).sort()).toEqual(['cosmic://chat/card-a/old1', 'cosmic://chat/card-a/old1/2'])
    expect(items.every((i) => i.kind === 'important' && i.source === 'chat-summary')).toBe(true)
    expect(JSON.stringify(items)).not.toContain('Today')
  })
  it('running twice does not ask again or duplicate', async () => {
    const ask = vi.fn(async () => reply); const x = setup(ask); await x.s.run(); await x.s.run()
    expect(ask).toHaveBeenCalledTimes(1); expect(x.desk.list('p', { limit: 10 })).toHaveLength(2)
  })
  it('a bad reply keeps the chat for the next run and loses nothing', async () => {
    const x = setup(async () => 'sorry'); expect(await x.s.run()).toMatchObject({ chats: 0, failed: 1 }); expect(x.desk.list('p')).toHaveLength(0)
    const ask = vi.fn(async () => reply); const y = setup(ask); await y.s.run(); expect(ask).toHaveBeenCalledTimes(1)
  })
  it('old research jobs are summarised too, with the research address', async () => {
    const job = { id: 'r1', question: 'Best AI freelance platforms?', mode: 'fast', budgetSec: 60, state: 'done', startedAt: NOW - 30 * DAY, endedAt: NOW - 30 * DAY, steps: [], answer: 'Upwork and Toptal lead.' }
    const x = setup(async () => '{"summary":"Upwork and Toptal lead.","facts":[{"text":"Upwork and Toptal lead for AI freelancers"}]}', [job, { ...job, id: 'r2', startedAt: NOW - 2 * DAY, endedAt: NOW - 2 * DAY }])
    const r = await x.s.run(); expect(r.research).toBe(1)
    expect(x.desk.list('p', { limit: 20 }).map((i) => i.url)).toEqual(expect.arrayContaining(['cosmic://research/r1']))
  })
  it('never deletes: the chat copies are untouched and the code has no delete call', async () => {
    const x = setup(async () => reply); const before = readFileSync(join(x.chats, 'card-a.json'), 'utf8'); await x.s.run()
    expect(readFileSync(join(x.chats, 'card-a.json'), 'utf8')).toBe(before); expect(readdirSync(x.chats)).toEqual(['card-a.json'])
    expect(readFileSync(join(__dirname, '../../src/main/chat-summary/index.ts'), 'utf8')).not.toMatch(/unlink|rmSync|rm\(|removeItem|delete /)
  })
  it('parses a fenced reply and drops facts with a bad message number', () => {
    expect(parseSummary('```json\n{"summary":"s","facts":[{"text":"a","msg":2},{"text":"b","msg":99},{"text":""}]}\n```', [1, 2])).toEqual({ summary: 's', facts: [{ text: 'a', msg: 2 }, { text: 'b' }] })
    expect(parseSummary('nothing', [1])).toBeNull()
  })
})
