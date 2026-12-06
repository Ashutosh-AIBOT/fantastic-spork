import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DeskStore } from '../../src/main/knowledge-desk/store'
import { DeskLearner } from '../../src/main/knowledge-desk/learn'
import { readScraped } from '../../src/main/knowledge-desk'
import { deskTools } from '../../src/main/card-control/tools/desk'
import { cleanDeskItem, gateItem, interestOf, validAddress } from '../../src/shared/desk'

const T = new Date(2026, 10, 29, 12, 0, 0).getTime()
const tmp = (): string => mkdtempSync(join(tmpdir(), 'desk-'))

describe('what counts as interesting', () => {
  const interest = interestOf('Protect my family. Build income from AI and machine learning engineering jobs, python and freelance work.', ['Prompt Engineer'])
  it('takes the significant words of the goals and roles', () => { expect(interest).toEqual(expect.arrayContaining(['machine', 'learning', 'python', 'freelance', 'prompt'])); expect(interest).not.toContain('this') })
  it('drops items that do not touch the goals; keeps one that does; important when the title hits several words', () => {
    expect(gateItem({ title: 'Celebrity wedding photos' }, interest)).toMatchObject({ keep: false })
    expect(gateItem({ title: 'New python tool', snippet: 'for freelance work' }, interest)).toMatchObject({ keep: true, kind: 'news' })
    expect(gateItem({ title: 'Machine learning python freelance boom' }, interest)).toMatchObject({ keep: true, kind: 'important' })
  })
  it('critical needs a warning word as well as a match, and the reason says why', () => {
    const g = gateItem({ title: 'Python freelance platform deadline for tax rules', snippet: 'machine' }, interest)
    expect(g).toMatchObject({ keep: true, kind: 'critical' }); expect(g.reason).toMatch(/warning word: deadline/)
    expect(gateItem({ title: 'Deadline for the school fair' }, interest).keep).toBe(false)
  })
})

describe('what can be kept', () => {
  it('web links and cosmic:// notes are fine; other schemes and junk are not', () => {
    expect([validAddress('https://a.com/x'), validAddress('cosmic://chat/abc/1'), validAddress('javascript:alert(1)'), validAddress('file:///etc/passwd'), validAddress('')]).toEqual([true, true, false, false, false])
    expect(cleanDeskItem({ kind: 'important', title: 'A real title', url: 'javascript:x' }, T, 'hermes')).toMatchObject({ ok: false })
    expect(cleanDeskItem({ kind: 'nope', title: 'A real title' }, T, 'x')).toMatchObject({ ok: false }); expect(cleanDeskItem({ kind: 'news', title: 'ab' }, T, 'x')).toMatchObject({ ok: false })
    const r = cleanDeskItem({ kind: 'important', title: 'Agent note', reason: 'because' }, T, 'claude-code'); expect(r.ok && r.item.url).toMatch(/^cosmic:\/\/agent\/claude-code\//)
  })
})

describe('the desk store', () => {
  it('keeps by local day, never twice, newest first, history with counts, and survives a torn line', () => {
    let now = T; const s = new DeskStore(tmp(), () => now)
    expect(s.add('p', { kind: 'important', title: 'Rule changed', url: 'https://a.com/1', reason: 'r' }, 'hermes')).toMatchObject({ ok: true })
    expect(s.add('p', { kind: 'important', title: 'Rule changed', url: 'https://a.com/1#x', reason: 'r' }, 'openclaw')).toMatchObject({ ok: false, duplicate: true })
    now += 86_400_000; s.add('p', { kind: 'news', title: 'Daily item', url: 'https://a.com/2', reason: 'r' }, 'learning'); s.add('p', { kind: 'critical', title: 'Scam alert', url: 'https://a.com/3', reason: 'r' }, 'learning')
    expect(s.history('p')).toEqual([{ day: '2026-11-30', counts: { news: 1, important: 0, critical: 1 } }, { day: '2026-11-29', counts: { news: 0, important: 1, critical: 0 } }])
    expect(s.list('p').map((i) => i.title)).toEqual(['Scam alert', 'Daily item', 'Rule changed']); expect(s.list('p', { kind: 'important' })).toHaveLength(1); expect(s.list('p', { day: '2026-11-29' })).toHaveLength(1)
    expect(s.list('other')).toEqual([])
    const dir = (s as unknown as { dir: string }).dir; writeFileSync(join(dir, 'p', '2026-11-30.jsonl'), readdirSync(join(dir, 'p')).length ? '{"torn' : ''); expect(s.read('p', '2026-11-30')).toEqual([])
    expect(() => s.add('../x', { kind: 'news', title: 'abc' }, 'a')).toThrow(); expect(s.read('p', '../../etc')).toEqual([])
  })
  it('finds what touches a question: important and critical first, old news not', () => {
    const s = new DeskStore(tmp(), () => T)
    s.add('p', { kind: 'important', title: 'Python freelance rates in Europe', summary: 'rates rose', url: 'https://a.com/1', reason: 'r', score: 70 }, 'a'); s.add('p', { kind: 'news', title: 'Football results', url: 'https://a.com/2', reason: 'r' }, 'a')
    expect(s.relevant('p', 'What are python freelance rates?').map((i) => i.title)).toEqual(['Python freelance rates in Europe']); expect(s.relevant('p', 'hi')).toEqual([])
  })

  it('keeps two real profiles\' private memory fully separate: neither list, history, nor relevant() ever crosses', () => {
    const s = new DeskStore(tmp(), () => T)
    s.add('ashutosh', { kind: 'critical', title: 'Ashutosh tax deadline warning', summary: 'deadline', url: 'https://a.com/tax', reason: 'r', score: 90 }, 'learning')
    s.add('priya', { kind: 'important', title: 'Priya client contract update', summary: 'contract', url: 'https://a.com/contract', reason: 'r', score: 80 }, 'learning')

    expect(s.list('ashutosh').map((i) => i.title)).toEqual(['Ashutosh tax deadline warning'])
    expect(s.list('priya').map((i) => i.title)).toEqual(['Priya client contract update'])
    expect(s.history('ashutosh')).toEqual([{ day: '2026-11-29', counts: { news: 0, important: 0, critical: 1 } }])
    expect(s.history('priya')).toEqual([{ day: '2026-11-29', counts: { news: 0, important: 1, critical: 0 } }])
    expect(s.relevant('ashutosh', 'What is my tax deadline?').map((i) => i.title)).toEqual(['Ashutosh tax deadline warning'])
    expect(s.relevant('priya', 'What is my tax deadline?')).toEqual([])
  })
})

describe('reading what the scrapers read', () => {
  it('only the allowed sites, only items newer than the cursor', () => {
    const dir = tmp(); const db = new DatabaseSync(join(dir, 'website-scrapers.db')); db.exec('CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID')
    const put = db.prepare('INSERT INTO kv VALUES (?, ?)'); const at = (m: number): string => new Date(T - m * 60_000).toISOString()
    put.run('items/news-a.json', JSON.stringify([{ title: 'New', url: 'https://a/1', snippet: 's', fetchedAt: at(5) }, { title: 'Old', url: 'https://a/2', fetchedAt: at(500) }, { title: '', url: 'https://a/3', fetchedAt: at(1) }])); put.run('items/news-b.json', JSON.stringify([{ title: 'Other', url: 'https://b/1', fetchedAt: at(1) }])); db.close()
    expect(readScraped(dir, ['news-a'], T - 60 * 60_000).map((i) => i.title)).toEqual(['New']); expect(readScraped(dir, [], 0)).toEqual([]); expect(readScraped(join(dir, 'x'), ['news-a'], 0)).toEqual([])
  })
})

describe('learning times', () => {
  const mk = (o: { goals?: string[]; items?: () => Array<{ site: string; title: string; snippet: string; url: string; fetchedAt: number }>; guard?: boolean } = {}) => {
    let now = T; const dir = tmp(); const store = new DeskStore(join(dir, 'desk'), () => now); const lines: string[] = []; const calls: number[] = []
    const l = new DeskLearner({ store, stateFile: join(dir, 'state.json'), people: () => ['p'], times: () => ['07:30', '11:30', '15:30'], items: (_p, since) => { calls.push(since); return (o.items?.() ?? []) }, interest: async () => o.goals ?? ['python', 'freelance'], guard: () => ({ ok: o.guard !== false, why: 'battery' }), record: (e) => lines.push(e.title), now: () => now })
    return { l, store, lines, calls, tick: (h: number, m = 0) => { now = new Date(2026, 10, 29, h, m).getTime(); return l.tick() }, setNow: (t: number) => { now = t } }
  }
  const item = { site: 'n', title: 'Python freelance news', snippet: 'x', url: 'https://n/1', fetchedAt: T }
  it('runs once when a time has come, not again until the next time; one pass even if several times passed (laptop was asleep)', async () => {
    const x = mk({ items: () => [item] })
    expect(await x.tick(6)).toHaveLength(0); expect(await x.tick(7, 31)).toHaveLength(1); expect(await x.tick(9)).toHaveLength(0); expect(await x.tick(16)).toHaveLength(1); expect(await x.tick(17)).toHaveLength(0)
    expect(x.lines[0]).toMatch(/^Learning 07:31: read 1 items, kept 1/)
  })
  it('the first pass looks back two days only; the next starts where the last ended', async () => {
    const x = mk(); await x.tick(8); await x.tick(12)
    expect(x.calls[0]).toBe(new Date(2026, 10, 29, 8).getTime() - 2 * 86_400_000); expect(x.calls[1]).toBe(new Date(2026, 10, 29, 8).getTime())
  })
  it('says so when there are no goals to judge by, and does nothing while the laptop is busy', async () => {
    const x = mk({ goals: [], items: () => [item] }); const r = (await x.tick(8))[0]!; expect(r.skipped).toMatch(/No goals/); expect(x.store.list('p')).toEqual([]); expect(x.lines).toEqual([])
    expect(await mk({ guard: false }).tick(8)).toEqual([])
  })
  it('learn now works any time and remembers the last result for the page', async () => {
    const x = mk({ items: () => [item] }); const r = await x.l.learnNow('p'); expect(r).toMatchObject({ read: 1, kept: 1 }); expect(x.l.last('p')).toMatchObject({ kept: 1 }); expect((await x.l.learnNow('p')).kept).toBe(0) // the same item is not kept twice
  })
})

describe('desk MCP tools', () => {
  // desk_today looks up localDay(Date.now()), so the store here must share the real clock, not the fixed T used elsewhere.
  const s = new DeskStore(tmp(), Date.now); const d = { desk: { list: (p: string, o: never) => s.list(p, o), history: (p: string) => s.history(p), add: (p: string, r: unknown, by: string) => s.add(p, r, by), learnNow: async () => ({ personId: 'p', at: 1, read: 3, kept: 1, byKind: { news: 1, important: 0, critical: 0 } }) } } as never
  const t = Object.fromEntries(deskTools(d).map((x) => [x.name, x])); const ctx = { personId: 'p', caller: 'mcp:hermes' }
  it('add, read, today, history; a repeat and a bad link are refused with a reason; no delete tool exists', async () => {
    expect(await t.desk_add!.run({ kind: 'important', title: 'Tax rule for freelancers', url: 'https://a.com/t', reason: 'income' }, ctx)).toMatchObject({ added: true, item: { addedBy: 'hermes' } })
    expect(await t.desk_add!.run({ kind: 'important', title: 'Tax rule for freelancers', url: 'https://a.com/t', reason: 'income' }, ctx)).toEqual({ added: false, reason: 'Already kept.' })
    expect(await t.desk_add!.run({ kind: 'news', title: 'Bad link here', url: 'javascript:1', reason: 'x' }, ctx)).toMatchObject({ added: false })
    expect(await t.desk_list!.run({ kind: 'important' }, ctx)).toHaveLength(1); expect(await t.desk_today!.run({}, ctx)).toHaveLength(1); expect(await t.desk_history!.run({}, ctx)).toHaveLength(1)
    expect(Object.keys(t).filter((n) => /delete|remove/.test(n))).toEqual([]); expect(t.desk_add!.tier).toBe('write'); expect(t.desk_list!.tier).toBe('read'); expect(t.desk_learn_now!.tier).toBe('act')
  })
})

import { deskLayer } from '../../src/main/knowledge-desk'
import { buildLayers, contextPreamble } from '../../src/main/laptop/context-layers'
describe('agents read the desk when they answer', () => {
  it('a question gets the few kept items that touch it, with where they came from; a question that touches nothing gets nothing', () => {
    const s = new DeskStore(tmp(), () => T)
    s.add('p', { kind: 'critical', title: 'Freelance platform fee deadline', summary: 'Fees change on 1 Dec', url: 'https://a.com/fee', reason: 'r', source: 'upwork-news' }, 'learning'); s.add('p', { kind: 'news', title: 'Cricket scores', url: 'https://a.com/c', reason: 'r' }, 'learning')
    const l = deskLayer('p', 'When is the freelance platform fee deadline?', s)
    expect(l).toContain('Desk: <title>'); expect(l).toContain('[critical · 2026-11-29 · upwork-news] Freelance platform fee deadline — Fees change on 1 Dec (https://a.com/fee)'); expect(l).not.toContain('Cricket')
    expect(deskLayer('p', 'hello there', s)).toBe(''); expect(deskLayer('nobody', 'freelance deadline', s)).toBe('')
  })
  it('the preamble carries the desk layer between today and the goals, and skips it when empty', () => {
    const base = { brief: 'Goal: x', date: '2026-11-29', morningDir: tmp(), contextDir: tmp() }
    const all = contextPreamble(buildLayers({ ...base, desk: '- [important · 2026-11-29 · a] Item' }))
    expect(all).toContain('## Kept for you (Knowledge Desk)\n- [important'); expect(all.indexOf('Kept for you')).toBeLessThan(all.indexOf('## Owner profile and goals'))
    expect(contextPreamble(buildLayers(base))).not.toContain('Knowledge Desk')
  })
})

describe('the gate does not keep news because of everyday words (found on the real desk, 2026-11-29)', () => {
  const brief = `Person: Ashutosh\nGoal: Protect my family and all my loved ones from everything, even from death. Give me a way to protect them, or I will destroy every way of living in this system.\n\n## Stage 1\nTarget: $5,000/mo from AI freelance work\n\n## Daily check-ins (last 11)\n- 2026-11-28: note=[Chat with agy] [Cosmic card "Profile Home" (L11)] tell me who are you, tell me about the latest ai tech -> AGY turn error: application stopped`
  const interest = interestOf(brief, ['AI Engineer', 'Python Developer'])
  it('takes the words of the goals and roles, not of the chat notes, and not everyday words', () => {
    expect(interest).toEqual(expect.arrayContaining(['freelance', 'python', 'protect', 'family']))
    for (const junk of ['tell', 'turn', 'profile', 'application', 'every', 'everything', 'here', 'first', 'next', 'death', 'stopped', 'error']) expect(interest).not.toContain(junk)
  })
  it('matches whole words only: "return" is not "turn", "everything" is not "every"', () => {
    expect(gateItem({ title: 'Return of the king', snippet: 'a long story about everything' }, ['turn', 'every', 'thing']).keep).toBe(false)
  })
  it('drops the chocolate, agriculture and nursing-home items that were kept as important, and keeps a real match', () => {
    for (const t of ['Mark Golder: ‘Cacao-based chocolate will become increasingly premium, and for everything else', 'Guest article: The ag biologicals market is at a crossroads. Here are four possible futures', 'Gig Work Is Invading Nursing Homes. The Risks Can Be Deadly']) expect(gateItem({ title: t }, interest).keep).toBe(false)
    expect(gateItem({ title: 'Python freelance platforms: how AI engineers earn more', snippet: 'work from home' }, interest)).toMatchObject({ keep: true })
  })
})

describe('role words and short words (found on the real desk)', () => {
  const interest = interestOf('Earn from AI and LLM work. Build with python.', ['Generative AI Engineer', 'Software Engineer', 'Data Engineer', 'RAG Engineer'])
  it('keeps the short words that matter (AI, LLM, RAG) and leaves the generic job words (engineer, software, data) out', () => {
    expect(interest).toEqual(expect.arrayContaining(['ai', 'llm', 'rag', 'python', 'generative'])); for (const w of ['engineer', 'software', 'data', 'development', 'platform']) expect(interest).not.toContain(w)
  })
  it('AI is matched as a whole word: "said" is not AI', () => {
    expect(gateItem({ title: 'He said the report was late' }, interest).keep).toBe(false)
    expect(gateItem({ title: 'New LLM and AI tools for python developers', snippet: 'rag' }, interest)).toMatchObject({ keep: true, kind: 'important' })
  })
  it('a job posting read from a job-shaped site is left to Best jobs, not put on the desk', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rs-')); const db = new DatabaseSync(join(dir, 'website-scrapers.db')); db.exec('CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT)')
    const at = new Date().toISOString(); const put = (k: string, v: unknown) => db.prepare('INSERT INTO kv VALUES (?, ?)').run(k, JSON.stringify(v))
    put('items/board-site.json', [{ title: 'Python Engineer', url: 'https://b.test/1', company: 'Acme', fetchedAt: at }]); put('items/news-site.json', [{ title: 'Python news', url: 'https://n.test/1', fetchedAt: at }]); db.close()
    expect(readScraped(dir, ['board-site', 'news-site'], 0).map((i) => i.site)).toEqual(['news-site'])
  })
})
