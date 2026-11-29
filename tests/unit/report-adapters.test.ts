import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ScrapeTally, morningLines, researchLine } from '../../src/main/report-centre/adapters'
import { WorkJournal } from '../../src/main/report-centre/journal'
import { withJournal } from '../../src/main/card-control/tools/profile-journal'
import type { CardTool } from '../../src/main/card-control/types'
import type { MorningRoutineReport } from '../../src/shared/laptop-routine'

const report = (o: Partial<MorningRoutineReport> = {}): MorningRoutineReport => ({ date: '2026-11-29', startedAt: '', finishedAt: '', trigger: 'manual', syncSummary: { totalRepos: 10, syncedCount: 9, conflictCount: 0, blockedCount: 0, errorCount: 1, notes: [] }, miniScan: { counts: { critical: 0, high: 2 } }, cleanupProposal: { safeReposCount: 0, totalSafeReposBytes: 0, reclaimableCount: 3, totalReclaimableBytes: 2_500_000_000, sampleSafeRepos: [] }, weeklyFullScanDue: false, trashPurged: 4, vaultBackup: { ran: true, ok: true }, requiresUserApproval: true, ...o } as MorningRoutineReport)

describe('what the app logs by itself', () => {
  it('the morning routine: sync, scan, a clean-up plan that waits for you, trash emptied, backup', () => {
    const l = morningLines(report()); const t = l.map((x) => x.title)
    expect(t[0]).toBe('Morning routine: synced 9 of 10 repos'); expect(l[0]!.detail).toMatch(/1 errors/)
    expect(l.find((x) => /Mini scan/.test(x.title))).toMatchObject({ status: 'missed' }) // findings are not "done"
    expect(l.find((x) => /Clean-up plan/.test(x.title))!.title).toContain('2.5 GB'); expect(l.find((x) => /Clean-up plan/.test(x.title))!.detail).toMatch(/nothing was deleted/)
    expect(t).toContain('Emptied 4 items from the Cosmic trash (older than 7 days)'); expect(t).toContain('Encrypted backup finished')
    expect(morningLines(report({ trashPurged: 0, vaultBackup: { ran: false } as never, cleanupProposal: { safeReposCount: 0, reclaimableCount: 0 } as never })).length).toBe(2)
  })
  it('research: only an ended job is a line; a failed one is not called done', () => {
    expect(researchLine({ question: 'What is X?', state: 'running' })).toBeNull(); expect(researchLine(null)).toBeNull()
    expect(researchLine({ question: 'What is X?', state: 'done' })).toMatchObject({ kind: 'research', status: 'done', title: 'Research finished: What is X?' })
    expect(researchLine({ question: 'q', state: 'failed' })).toMatchObject({ status: 'missed' })
    expect(researchLine({ question: 'q', state: 'partial', partialReason: 'time' })).toMatchObject({ title: 'Research partial: q', detail: 'time' })
  })
  it('scrapers: thousands of runs become one line every 30 minutes, with the real counts', () => {
    const t = new ScrapeTally(); const run = (n: number, o = 'ok') => ({ items: n, newItems: n ? 1 : 0, outcome: o })
    expect(t.add(run(10), 0)).toBeNull(); for (let i = 0; i < 98; i++) expect(t.add(run(5), 60_000 * (i % 29))).toBeNull()
    t.add(run(0, 'error'), 100_000)
    const l = t.add(run(5), 31 * 60_000)!
    expect(l).toMatchObject({ kind: 'scrape' }); expect(l.title).toBe('Scrapers read 101 sites: 100 new items (505 seen)'); expect(l.detail).toBe('1 read nothing')
    expect(t.add(run(1), 32 * 60_000)).toBeNull() // starts a new window
  })
})

describe('goal changes through the card tools reach the journal', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wj-')); const j = new WorkJournal(dir, () => new Date(2026, 10, 29, 10).getTime())
  const d = { report: { record: (e: unknown, s: string) => j.record(e, s) } } as never
  const fake = (name: string, res: unknown, fail = false): CardTool => ({ name, title: name, description: '', tier: 'write', input: { type: 'object', properties: {} }, run: async () => { if (fail) throw new Error('boom'); return res } })
  const ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
  const run = async (t: CardTool, a: Record<string, unknown>) => withJournal(d, [t])[0]!.run(a, ctx)
  it('life goal, stage, stage fields and targets are written; other tools and failed calls are not', async () => {
    await run(fake('set_life_goal', {}), { headline: 'Protect everyone' })
    await run(fake('update_profile_stage', { stage: 2, target: '$8k', status: 'On track', due: '2027-01-01' }), { stage: 2 })
    await run(fake('set_profile_fields', { applied: [{ key: 'stage.3.target' }, { key: 'about.name' }] }), {})
    await run(fake('set_profile_fields', { applied: [{ key: 'about.name' }] }), {}) // nothing about goals: no line
    await run(fake('add_card_entry', {}), { kind: 'target', data: { title: 'Ship the report centre', deadline: '2026-12-01' } })
    await run(fake('add_card_entry', {}), { kind: 'wish', data: { title: 'x' } })
    await expect(run(fake('set_life_goal', {}, true), { headline: 'x' })).rejects.toThrow('boom')
    await run(fake('list_cards', []), {})
    const titles = j.readDay('2026-11-29').map((e) => e.title)
    expect(titles).toEqual(['Life goal set: Protect everyone', 'Stage 2 updated: On track · $8k', '1 goal/stage field changed', 'Target added: Ship the report centre'])
    expect(j.readDay('2026-11-29').map((e) => e.source)).toEqual(['hermes', 'hermes', 'hermes', 'hermes'])
  })
  it('a broken journal never fails the tool', async () => {
    const bad = { report: { record: () => { throw new Error('disk full') } } } as never
    expect(await withJournal(bad, [fake('set_life_goal', { ok: 1 })])[0]!.run({ headline: 'x' }, ctx)).toEqual({ ok: 1 })
  })
})
