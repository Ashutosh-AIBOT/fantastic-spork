import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MirrorService, parseAgentReply } from '../../src/main/mirror/service'
import { mirrorTools } from '../../src/main/card-control/tools/mirror'
import { buildDigest, findingsOf, improvementKey, mergeImprovements, rulesImprove } from '../../src/shared/mirror'
import type { ActivityEvent } from '../../src/shared/card-activity'

const at = (h: number, m = 0): number => new Date(2026, 10, 29, h, m).getTime()
const ev = (t: number, o: Partial<ActivityEvent> = {}): ActivityEvent => ({ t, kind: 'click', cardId: 'vp-ashutosh-card-profilehome', level: 'L11', ...o } as ActivityEvent)
const DAY = '2026-11-29'
const events = [ev(at(9)), ev(at(9, 5)), ev(at(9, 10), { kind: 'agent', detail: 'hermes answered' }), ev(at(9, 20), { kind: 'error', detail: 'x', error: { name: 'E', message: 'scraper timeout' } }), ev(at(9, 40), { kind: 'error', error: { name: 'E', message: 'scraper timeout' } }),
  ev(at(13, 0)), ev(at(13, 30), { kind: 'log', cardId: 'app', level: 'app', detail: 'window: minimized' }), ev(at(14, 0), { kind: 'log', cardId: 'app', level: 'app', detail: 'window: restored' }), ev(at(9, 15), { kind: 'click', durationMs: 20_000, detail: 'run scraper' }), ev(new Date(2026, 10, 28, 12).getTime())]

describe('the digest (no AI)', () => {
  const d = buildDigest(DAY, events, [])
  it('counts only that local day: per hour, kind, card, who acted, window changes', () => {
    expect(d.events).toBe(9); expect(d.byHour[9]).toBe(6); expect(d.agents).toEqual({ hermes: 1 }); expect(d.window).toMatchObject({ minimize: 1, restore: 1 }); expect(d.firstAt).toBe(at(9)); expect(d.lastAt).toBe(at(14))
    expect(d.humanEvents).toBeGreaterThan(3)
  })
  it('groups repeated errors with first/last time and card; slow actions; the long idle gap in the day', () => {
    expect(d.errors[0]).toMatchObject({ message: 'scraper timeout', n: 2, firstAt: at(9, 20), lastAt: at(9, 40) }); expect(d.slow[0]).toMatchObject({ what: 'run scraper', ms: 20_000 })
    expect(d.gaps[0]).toMatchObject({ from: at(9, 40) > at(9, 20) ? expect.any(Number) : 0 }); expect(d.gaps.some((g) => g.minutes >= 90)).toBe(true)
  })
  it('the work journal gives done/open/missed with the last status of each task', () => {
    const w = [{ id: '1', t: at(8), cardId: 'c', kind: 'task', title: 'a', status: 'open', source: 's', taskId: 'a' }, { id: '2', t: at(9), cardId: 'c', kind: 'task', title: 'a', status: 'done', source: 's', taskId: 'a' }, { id: '3', t: at(8), cardId: 'c', kind: 'task', title: 'b', status: 'missed', source: 's', taskId: 'b' }] as never
    expect(buildDigest(DAY, [], w).work).toMatchObject({ done: 1, missed: 1, open: 0 })
  })
  it('findings by rule, each with evidence and a time; and advice that says who should act', () => {
    const f = findingsOf(d); expect(f.map((x) => x.kind)).toEqual(expect.arrayContaining(['error', 'gap', 'slow']))
    expect(f.find((x) => x.kind === 'error')!.detail).toMatch(/first at .*last at/); const r = rulesImprove(f); expect(r.find((x) => x.who === 'code')!.text).toMatch(/Fix the repeated error: scraper timeout/)
  })
})

describe('improvements are never suggested twice', () => {
  it('the same advice in other words or numbers is one; done and ignored count too', () => {
    expect(improvementKey('Fix the error 12 times')).toBe(improvementKey('fix the  error 7 times!'))
    const first = mergeImprovements([], [{ text: 'Fix the repeated error: X', why: 'w', who: 'code' }], DAY, 'rules', 1)
    const done = first.list.map((i) => ({ ...i, status: 'done' as const })); const again = mergeImprovements(done, [{ text: 'Fix the repeated error: X', why: 'w2', who: 'code' }, { text: 'Something new to do', why: 'w', who: 'agent' }], '2026-11-30', 'hermes', 2)
    expect(again.added.map((i) => i.text)).toEqual(['Something new to do']); expect(again.list.find((i) => i.text.startsWith('Fix'))!.status).toBe('done')
  })
})

describe('reading the agent\'s reply', () => {
  it('takes JSON from a fence or plain text, clamps, and returns null for nonsense', () => {
    const r = parseAgentReply('Sure!\n```json\n{"summary":"Busy day","improvements":[{"text":"Schedule a task at 11:00 gap","why":"gap","who":"agent"},{"text":"x","who":"code"},{"text":"Fix the timeout in scraper runs","who":"nobody"}]}\n```')!
    expect(r.summary).toBe('Busy day'); expect(r.improvements.map((i) => [i.text, i.who])).toEqual([['Schedule a task at 11:00 gap', 'agent'], ['Fix the timeout in scraper runs', 'agent']])
    expect(parseAgentReply('no json here')).toBeNull(); expect(parseAgentReply('{broken')).toBeNull()
  })
})

describe('the service', () => {
  const mk = (ask?: (e: string, p: string) => Promise<string>, evs = events) => { let now = at(23, 40); const lines: string[] = []; const prompts: string[] = []
    const s = new MirrorService({ dir: mkdtempSync(join(tmpdir(), 'mi-')), events: (_p, day) => (day === DAY ? evs : []), work: () => [], ask: ask ? async (e, p) => { prompts.push(p); return ask(e, p) } : undefined, people: () => ['p'], record: (e) => lines.push(e.title), now: () => now, guard: () => ({ ok: true, why: '' }) })
    return { s, lines, prompts, setNow: (t: number) => { now = t } } }
  it('rules only: writes the day, keeps advice with a time, and logs one line to Xomni Work', async () => {
    const { s, lines } = mk(); const a = await s.run('p', DAY, { agent: false })
    expect(a.by).toBe('rules'); expect(a.findings.length).toBeGreaterThan(2); expect(s.days('p')).toEqual([DAY]); expect(s.improvements('p')[0]).toMatchObject({ status: 'new', addedAt: at(23, 40) }); expect(lines[0]).toMatch(/Orbit Mirror analysed 2026-11-29: 9 events/)
  })
  it('with an agent: one call, a small prompt that has the digest and the known advice; summary and advice are kept', async () => {
    const { s, prompts } = mk(async () => '{"summary":"Explored scrapers most","improvements":[{"text":"Retry scraper timeouts with a longer wait","why":"2 timeouts","who":"code"}]}')
    const a = await s.run('p', DAY, { agent: true }); expect(prompts).toHaveLength(1); expect(prompts[0]!.length).toBeLessThan(6000); expect(prompts[0]).toContain('"scraper timeout"')
    expect(a).toMatchObject({ by: 'hermes', summary: 'Explored scrapers most' }); expect(s.improvements('p').some((i) => i.text.startsWith('Retry scraper'))).toBe(true)
  })
  it('an agent that fails or talks nonsense never loses the rule result', async () => {
    const x = mk(async () => { throw new Error('agent down') }); expect((await x.s.run('p', DAY, { agent: true })).agentError).toBe('agent down')
    const y = mk(async () => 'I cannot'); const a = await y.s.run('p', DAY, { agent: true }); expect(a.agentError).toMatch(/expected form/); expect(a.findings.length).toBeGreaterThan(0)
  })
  it('a day without events costs nothing (no agent call)', async () => { const { s, prompts } = mk(async () => '{}', []); await s.run('p', DAY, { agent: true }); expect(prompts).toEqual([]) })
  it('marking sets status, time, who and the note; a done one is not suggested again by the next run', async () => {
    const { s, setNow } = mk(); await s.run('p', DAY, { agent: false }); const id = s.improvements('p')[0]!.id; setNow(at(23, 55))
    expect(s.mark('p', id, 'done', 'fixed in commit abc', 'claude-code')).toMatchObject({ status: 'done', updatedAt: at(23, 55), by: 'claude-code', note: 'fixed in commit abc' })
    const n = s.improvements('p').length; await s.run('p', DAY, { agent: false }); expect(s.improvements('p')).toHaveLength(n); expect(() => s.mark('p', 'nope', 'done', undefined, 'x')).toThrow(/No improvement/); expect(() => s.mark('p', id, 'bad' as never, undefined, 'x')).toThrow()
  })
  it('the daily check: after 23:30 today, else yesterday; once per day; skipped while the laptop is busy', async () => {
    const x = mk(); x.setNow(at(23, 10)); expect(await x.s.tick()).toEqual([]) // today is not over; yesterday has no events
    x.setNow(at(23, 31)); expect((await x.s.tick()).map((a) => a.day)).toEqual([DAY]); expect(await x.s.tick()).toEqual([])
    const nextMorning = new Date(2026, 10, 30, 8).getTime(); const y = mk(); y.setNow(nextMorning); expect((await y.s.tick()).map((a) => a.day)).toEqual([DAY]) // catch-up after a laptop that was off at 23:30
  })
  it('settings are checked: time format, engine list', () => { const { s } = mk(); expect(s.setSettings({ time: '25:00', engine: 'nope' as never, agent: false })).toEqual({ time: '23:30', agent: false, engine: 'hermes' }); expect(s.setSettings({ time: '22:15', engine: 'agy' })).toMatchObject({ time: '22:15', engine: 'agy' }) })
})

describe('mirror MCP tools', () => {
  it('read the analysis and the advice; mark by name and time; running is act tier; nothing deletes', async () => {
    const calls: unknown[] = []
    const d = { mirror: { state: () => ({ day: DAY, days: [DAY], analysis: null, improvements: [{ id: 'a', status: 'new', text: 't' }, { id: 'b', status: 'done', text: 'u' }] }), run: async (...a: unknown[]) => { calls.push(a); return {} }, mark: (...a: unknown[]) => { calls.push(a); return { id: 'a', status: 'done' } } } } as never
    const t = Object.fromEntries(mirrorTools(d).map((x) => [x.name, x])); const ctx = { personId: 'p', caller: 'mcp:claude-code' }
    expect(await t.analysis_improvements!.run({ status: 'new' }, ctx)).toEqual([{ id: 'a', status: 'new', text: 't' }]); expect(await t.analysis_history!.run({}, ctx)).toEqual([DAY])
    await t.analysis_mark!.run({ id: 'a', status: 'done', note: 'did it' }, ctx); await t.analysis_run!.run({ agent: true }, ctx)
    expect(calls[0]).toEqual(['p', 'a', 'done', 'did it', 'claude-code']); expect(calls[1]).toMatchObject(['p', expect.any(String), true])
    expect([t.analysis_run!.tier, t.analysis_mark!.tier, t.analysis_today!.tier]).toEqual(['act', 'write', 'read']); expect(Object.keys(t).filter((n) => /delete|remove/.test(n))).toEqual([])
  })
})
