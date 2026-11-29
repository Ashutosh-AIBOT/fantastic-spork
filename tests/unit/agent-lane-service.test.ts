import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { AUTO_OFF_AFTER, LaneService, MAX_BRANCHES, MAX_PER_DAY, MAX_PROPOSALS_PER_DAY, loadPolicy, testCountOf } from '../../src/main/agent-lane'

const policy = loadPolicy(join(__dirname, '../../agent-lane.policy.json'))
const sh = (cwd: string, ...a: string[]): string => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim()
const put = (root: string, rel: string, text: string): void => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text) }
const green = { typecheck: async () => ({ ok: true, detail: 'ok' }), tests: async () => ({ ok: true, detail: 'ok', testCount: 10 }) }

let base = ''; let repo = ''; let svc: LaneService; let n = 0
const make = (edit: (p: string, dir: string) => Promise<void>, now = () => new Date('2026-11-29T10:00:00Z')): LaneService => new LaneService({ dir: join(base, 'lane'), repo, policy, edit, checks: green, worktreeDir: join(base, `wt${++n}`), now })
const settled = async (s: LaneService, id: string): Promise<void> => { for (let i = 0; i < 200; i++) { if ((await s.state()).tickets.find((t) => t.id === id)?.status !== 'running') return; await new Promise((r) => setTimeout(r, 20)) } throw new Error('still running') }
const good = async (_p: string, dir: string): Promise<void> => { put(dir, 'src/renderer/src/lib/chats/a.ts', `export const a = ${Math.random()}\n`); put(dir, `tests/unit/t${Math.random().toString(36).slice(2, 6)}.test.ts`, 'it("t", () => {})\n') }
const bad = async (_p: string, dir: string): Promise<void> => { put(dir, 'scripts/x.sh', `x${Math.random()}\n`) }

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'lanesvc-')); repo = join(base, 'repo'); mkdirSync(repo); n = 0
  sh(repo, 'init', '-q', '-b', 'main'); sh(repo, 'config', 'user.email', 't@t'); sh(repo, 'config', 'user.name', 't')
  put(repo, 'agent-lane.policy.json', readFileSync(join(__dirname, '../../agent-lane.policy.json'), 'utf8')); put(repo, 'package.json', '{}'); put(repo, 'src/renderer/src/lib/chats/a.ts', 'export const a = 1\n'); put(repo, 'scripts/x.sh', 'hi\n')
  sh(repo, 'add', '-A'); sh(repo, 'commit', '-q', '-m', 'init'); svc = make(good)
})

describe('agent lane service: kill switch, tickets the owner approves, review list', () => {
  it('starts OFF; a ticket must be proposed, approved by the owner, and the lane switched on before it can run', async () => {
    expect((await svc.state()).enabled).toBe(false)
    let s = await svc.act({ action: 'propose', title: 'Shorter chat titles', why: 'titles are cut off' }); const id = s.tickets[0]!.id
    expect(s.tickets[0]).toMatchObject({ status: 'proposed', evidence: 'asked by the owner' })
    await expect(svc.act({ action: 'run', id })).rejects.toThrow(/approved/)
    await svc.act({ action: 'approve', id }); await expect(svc.act({ action: 'run', id })).rejects.toThrow(/switched off/)
    await expect(svc.act({ action: 'propose', title: '', why: 'x' })).rejects.toThrow(/title and a reason/)
    s = await svc.act({ action: 'enable', on: true }); expect(s.enabled).toBe(true)
  })
  it('an approved ticket runs in the background: committed on its own branch, listed for review, main untouched', async () => {
    const mainBefore = sh(repo, 'rev-parse', 'main')
    await svc.act({ action: 'enable', on: true }); const id = (await svc.act({ action: 'propose', title: 'Fix a', why: 'because' })).tickets[0]!.id
    await svc.act({ action: 'approve', id }); const r = await svc.act({ action: 'run', id }); expect(r.tickets[0]!.status).toBe('running')
    await settled(svc, id)
    const s = await svc.state(); const t = s.tickets[0]!
    expect(t.status).toBe('committed'); expect(t.commit).toMatch(/^[0-9a-f]{40}$/); expect(t.note).toContain('merge it yourself')
    expect(s.branches).toHaveLength(1); expect(s.branches[0]).toMatchObject({ branch: t.branch, ahead: 1 }); expect(s.branches[0]!.files).toContain('src/renderer/src/lib/chats/a.ts'); expect(s.branches[0]!.stat).toMatch(/2 files? changed/)
    expect(sh(repo, 'rev-parse', 'main')).toBe(mainBefore)
  })
  it('at most 3 approvals a day; reject works; a running ticket cannot be rejected', async () => {
    const ids: string[] = []; for (let i = 0; i < 4; i++) ids.push((await svc.act({ action: 'propose', title: `T${i}`, why: 'w' })).tickets[0]!.id)
    for (let i = 0; i < MAX_PER_DAY; i++) await svc.act({ action: 'approve', id: ids[i]! })
    await expect(svc.act({ action: 'approve', id: ids[3]! })).rejects.toThrow(/At most 3/)
    expect((await svc.act({ action: 'reject', id: ids[3]! })).tickets[0]!.status).toBe('rejected')
  })
  it('analysis proposals cannot flood the list: at most 5 proposals a day, each carrying its evidence', async () => {
    for (let i = 0; i < MAX_PROPOSALS_PER_DAY; i++) await svc.act({ action: 'propose', title: `P${i}`, why: 'slow answers', evidence: '7 empty answers today' })
    await expect(svc.act({ action: 'propose', title: 'one too many', why: 'w' })).rejects.toThrow(/At most 5/)
    expect((await svc.state()).tickets[0]!.evidence).toBe('7 empty answers today')
  })
  it('three dropped tickets in a row switch the lane off by itself', async () => {
    svc = make(bad); await svc.act({ action: 'enable', on: true })
    for (let i = 0; i < AUTO_OFF_AFTER; i++) {
      const id = (await svc.act({ action: 'propose', title: `Bad ${i}`, why: 'w' })).tickets[0]!.id; await svc.act({ action: 'approve', id })
      if (!(await svc.state()).enabled) break
      await svc.act({ action: 'run', id }); await settled(svc, id)
    }
    const s = await svc.state(); expect(s.enabled).toBe(false); expect(s.failStreak).toBe(AUTO_OFF_AFTER); expect(s.tickets[0]!.note).toContain('switched itself off'); expect(s.tickets[0]!.status).toBe('dropped')
    expect((await svc.act({ action: 'enable', on: true })).failStreak).toBe(0)
  })
  it('no more than 5 unmerged agent branches', async () => {
    await svc.act({ action: 'enable', on: true })
    for (let i = 0; i < MAX_BRANCHES; i++) sh(repo, 'branch', `agent/improve/old${i}`, 'main') // placeholders at main: ahead 0 (merged) do not count
    const mk = async (): Promise<string> => { const id = (await svc.act({ action: 'propose', title: `x${Math.random()}`, why: 'w' })).tickets[0]!.id; await svc.act({ action: 'approve', id }).catch(() => undefined); return id }
    for (let i = 0; i < 3; i++) { const id = await mk(); await svc.act({ action: 'run', id }); await settled(svc, id) }
    expect((await svc.state()).tickets.map((t) => t.status)).toEqual(['committed', 'committed', 'committed']) // each ticket has its own worktree folder
    for (let i = 0; i < 3; i++) sh(repo, 'branch', `agent/improve/ahead${i}`, (await svc.state()).branches.find((b) => b.ahead > 0)!.branch) // two more unmerged copies
    expect((await svc.state()).branches.filter((b) => b.ahead > 0).length).toBeGreaterThanOrEqual(MAX_BRANCHES)
    const id = (await svc.act({ action: 'propose', title: 'one more', why: 'w' })).tickets[0]!.id
    // approvals for the day may be used up: use a new day
    const later = make(good, () => new Date('2026-11-30T10:00:00Z')); await later.act({ action: 'approve', id }); await expect(later.act({ action: 'run', id })).rejects.toThrow(/unmerged agent branches/)
  })
  it('a checkout without .git is reported as unavailable; the test count is read from vitest output', async () => {
    const none = new LaneService({ dir: join(base, 'l2'), repo: join(base, 'nogit'), policy, edit: good, checks: green })
    expect(await none.state()).toMatchObject({ available: false, enabled: false, branches: [] })
    expect(testCountOf(' Test Files  560 passed (560)\n      Tests  4255 passed (4255)')).toBe(4255); expect(testCountOf('Tests  2 failed | 10 passed (12)')).toBe(10)
  })
})
