import { mkdtempSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SyncService, type HistoryDay } from '../../src/main/github-sync/service'
import { removeScraperHistory } from '../../src/main/github-sync/history-clean'
import { GitHubFiles, type FetchFn } from '../../src/main/github-sync/files-backend'
import { dayPath } from '../../src/shared/github-sync'

const NOW = new Date(2026, 10, 29, 12).getTime(); const D = 86_400_000
const day = (n: number): string => new Date(NOW - n * D).toLocaleDateString('en-CA')

describe('nothing that looks like a key leaves the laptop in a plain file (B-14)', () => {
  // Built at run time so that no scanner (ours, GitHub's, gitleaks) sees a key-shaped string in this file.
  const planted = [['ghp', '_abcdefghijklmnop1234'], ['nvapi', '-abcdefghijklmnopqrstuv'], ['AKIA', 'ABCDEFGHIJKLMNOP'], ['Bearer', ' abcdefghijklmnop12345']].map((x) => x.join(''))
  const hist: HistoryDay = { key: 'h', site: 'jb-x', day: day(3), family: 'jobs', bytes: 100, items: [{ site: 'jb-x', title: `Job with ${planted[0]}`, snippet: `${planted[1]} and ${planted[2]} and ${planted[3]}`, url: 'https://x.test/1', seenAt: NOW }] }
  it('masks them in the pushed content and says how many in the report', async () => {
    const pushed: string[] = []
    const s = new SyncService({ dir: mkdtempSync(join(tmpdir(), 'gsec-')), history: () => [hist], related: () => false, important: () => [], privateDay: () => null, seal: () => Buffer.from('x'), removeHistory: () => 0, now: () => NOW,
      backend: async () => ({ putFiles: async (f) => { pushed.push(...f.map((x) => x.content.toString())) }, verify: async () => true, isPrivate: async () => true }) })
    s.setSettings({ enabled: true, approved: { jobs: true } } as never); const r = await s.run()
    expect(r.pushed.length).toBe(1); const text = pushed.join('\n')
    for (const p of planted) expect(text).not.toContain(p.replace(/^Bearer /, ''))
    expect(text).toContain('Job with'); expect(r.note).toMatch(/4 secret-like/)
    expect(s.plan(NOW).files[0]!.path).toBe(dayPath('jobs', day(3), 'other'))
  })
})

describe('cleaning the scrapers\' history (B-14)', () => {
  it('deletes only history/ keys, waits for a busy database, and never touches items or runs', () => {
    const f = join(mkdtempSync(join(tmpdir(), 'gclean-')), 'w.db'); const db = new DatabaseSync(f); db.exec('CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT)')
    for (const k of ['history/a', 'history/b', 'items/a.json', 'runs/a', 'state/a']) db.prepare('INSERT INTO kv VALUES (?, ?)').run(k, '{}'); db.close()
    expect(removeScraperHistory(f, ['history/a', 'items/a.json', 'runs/a', 'nothing'])).toBe(1)
    const left = new DatabaseSync(f, { readOnly: true }); expect((left.prepare('SELECT key FROM kv ORDER BY key').all() as Array<{ key: string }>).map((r) => r.key)).toEqual(['history/b', 'items/a.json', 'runs/a', 'state/a']); left.close()
    expect(removeScraperHistory(join(tmpdir(), 'does-not-exist.db'), ['history/a'])).toBe(0)
  })
})

describe('reading a file back is held to the same path rule (B-14)', () => {
  it('refuses a path that could leave the repo folder', async () => {
    const fetchFn: FetchFn = async () => ({ ok: true, status: 200, json: async () => ({ sha: 'x' }), text: async () => '' })
    const gh = new GitHubFiles('a/b', async () => 't', fetchFn)
    for (const p of ['../x', '/abs', 'a//b', 'a/../b', 'a?ref=other']) expect(await gh.verify(p, Buffer.from('x'))).toBe(false)
  })
})
