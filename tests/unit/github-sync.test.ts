import { mkdtempSync, existsSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GitHubFiles, blobSha, type FetchFn } from '../../src/main/github-sync/files-backend'
import { SyncService, type HistoryDay, type PushBackend, type SyncDeps } from '../../src/main/github-sync/service'
import { dayPath, partDue, removable, toPublicRecord } from '../../src/shared/github-sync'

const NOW = new Date(2026, 10, 29, 12).getTime(); const D = 86_400_000
const day = (n: number): string => { const d = new Date(NOW - n * D); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

describe('retention rules (pure)', () => {
  it('related waits 7 days, other 2, the current day never; file names are one per day in year/month folders', () => {
    expect([partDue(day(1), false, NOW), partDue(day(2), false, NOW), partDue(day(6), true, NOW), partDue(day(7), true, NOW), partDue(day(0), false, NOW)]).toEqual([false, true, false, true, false])
    expect(dayPath('jobs', '2026-11-29', 'related')).toBe('jobs/2026/11/2026-11-29.related.jsonl'); expect(dayPath('logs', '2026-01-02', 'all', 'pack')).toBe('logs/2026/01/2026-01-02.all.pack')
  })
  it('a public record keeps title, a short snippet, link and metadata only', () => {
    const r = toPublicRecord({ site: 's', title: ' A  title\n', snippet: 'x'.repeat(900), url: 'https://a/1', seenAt: 5, ...({ body: 'FULL ARTICLE', company: 'c' } as object) } as never)
    expect(Object.keys(r).sort()).toEqual(['seenAt', 'site', 'snippet', 'title', 'url']); expect(r.snippet).toHaveLength(240); expect(r.title).toBe('A title')
  })
  it('local data is removable only when EVERY file of that day is verified on GitHub, and never today', () => {
    const ledger = { a: { repo: 'jobs', bytes: 1, sha: '', at: 1, verified: true }, b: { repo: 'jobs', bytes: 1, sha: '', at: 1, verified: false } } as never
    expect(removable([{ key: 'k1', day: day(3), paths: ['a'] }, { key: 'k2', day: day(3), paths: ['a', 'b'] }, { key: 'k3', day: day(3), paths: ['zzz'] }, { key: 'k4', day: day(0), paths: ['a'] }], ledger, NOW)).toEqual(['k1'])
  })
})

/** A small in-memory GitHub: refs, commits, trees, blobs, contents. */
function fakeGitHub(opts: { empty?: boolean; isPrivate?: boolean; fail?: string } = {}): { fetch: FetchFn; files: Map<string, Buffer>; seen: string[]; commits: number } {
  const files = new Map<string, Buffer>(); const blobs = new Map<string, Buffer>(); const trees = new Map<string, Map<string, string>>(); const commits = new Map<string, string>(); const seen: string[] = []
  let head: string | null = opts.empty ? null : 'c0'; let n = 0; const out = { commits: 0 }
  if (head) { commits.set('c0', 't0'); trees.set('t0', new Map()) }
  const ok = (v: unknown, status = 200) => ({ ok: status < 300, status, json: async () => v, text: async () => JSON.stringify(v) })
  const fetch: FetchFn = async (url, init) => {
    seen.push(`${init?.method ?? 'GET'} ${url} ${init?.headers?.authorization ? 'AUTH' : ''}`); const p = url.replace('https://api.github.com/repos/o/r', ''); const body = init?.body ? JSON.parse(init.body) : null
    if (opts.fail && p.startsWith(opts.fail)) return ok({}, 500)
    if (p === '') return ok({ private: opts.isPrivate !== false })
    if (p === '/git/ref/heads/main') return head ? ok({ object: { sha: head } }) : ok({}, 404)
    if (p.startsWith('/git/commits/')) return ok({ tree: { sha: commits.get(p.slice(13))! } })
    if (p === '/git/blobs') { const b = Buffer.from(body.content, 'base64'); const sha = blobSha(b); blobs.set(sha, b); return ok({ sha }, 201) }
    if (p === '/git/trees') { const m = new Map(trees.get(body.base_tree)); for (const e of body.tree) m.set(e.path, e.sha); const id = `t${++n}`; trees.set(id, m); return ok({ sha: id }, 201) }
    if (p === '/git/commits') { const id = `c${++n}`; commits.set(id, body.tree); out.commits++; return ok({ sha: id }, 201) }
    if (p === '/git/refs/heads/main') { head = body.sha; for (const [path, sha] of trees.get(commits.get(head!)!)!) files.set(path, blobs.get(sha)!); return ok({}) }
    if (p.startsWith('/contents/') && init?.method === 'PUT') { const path = p.slice(10); const b = Buffer.from(body.content, 'base64'); files.set(path, b); const m = new Map<string, string>([[path, blobSha(b)]]); blobs.set(blobSha(b), b); trees.set('tfirst', m); commits.set('cfirst', 'tfirst'); head = 'cfirst'; return ok({}, 201) }
    if (p.startsWith('/contents/')) { const f = files.get(p.slice(10).split('?')[0]!); return f ? ok({ sha: blobSha(f) }) : ok({}, 404) }
    return ok({}, 404)
  }
  return { fetch, files, seen, get commits() { return out.commits } }
}

describe('GitHubFiles (plain files in one commit)', () => {
  const mk = (g: ReturnType<typeof fakeGitHub>) => new GitHubFiles('o/r', async () => 'TOKEN123', g.fetch)
  it('commits many files at their paths in one commit, and reads each back to check it', async () => {
    const g = fakeGitHub(); const gh = mk(g); const a = Buffer.from('{"a":1}\n'); const b = Buffer.from('{"b":2}\n')
    await gh.putFiles([{ path: 'news/2026/11/2026-11-20.other.jsonl', content: a }, { path: 'jobs/2026/11/2026-11-20.related.jsonl', content: b }], 'msg')
    expect(g.commits).toBe(1); expect(g.files.get('news/2026/11/2026-11-20.other.jsonl')).toEqual(a)
    expect(await gh.verify('news/2026/11/2026-11-20.other.jsonl', a)).toBe(true); expect(await gh.verify('news/2026/11/2026-11-20.other.jsonl', b)).toBe(false); expect(await gh.verify('nope.jsonl', a)).toBe(false)
  })
  it('an empty repo gets its first file through the contents API, then the rest', async () => {
    const g = fakeGitHub({ empty: true }); await mk(g).putFiles([{ path: 'a/x.jsonl', content: Buffer.from('1') }, { path: 'a/y.jsonl', content: Buffer.from('2') }], 'm')
    expect([...g.files.keys()].sort()).toEqual(['a/x.jsonl', 'a/y.jsonl'])
  })
  it('refuses unsafe paths and bad repo names; the token is only in the header, never in a URL', async () => {
    const g = fakeGitHub(); const gh = mk(g)
    for (const p of ['../x', '/abs', 'a//b', 'a/../b', '.env', 'a b']) await expect(gh.putFiles([{ path: p, content: Buffer.from('x') }], 'm')).rejects.toThrow(/refused path/)
    expect(() => new GitHubFiles('not a repo', async () => 't', g.fetch)).toThrow(); await gh.putFiles([{ path: 'ok/a.jsonl', content: Buffer.from('x') }], 'm')
    expect(g.seen.some((s) => s.includes('TOKEN123'))).toBe(false); expect(g.seen.every((s) => s.endsWith('AUTH'))).toBe(true)
  })
  it('a GitHub error is an error (with the step), and privacy is read from GitHub', async () => {
    await expect(mk(fakeGitHub({ fail: '/git/blobs' })).putFiles([{ path: 'a/b.jsonl', content: Buffer.from('x') }], 'm')).rejects.toThrow(/upload file failed \(500\)/)
    expect(await mk(fakeGitHub({ isPrivate: true })).isPrivate()).toBe(true); expect(await mk(fakeGitHub({ isPrivate: false })).isPrivate()).toBe(false)
  })
})

describe('the daily sync', () => {
  const item = (u: string, t = 'Title') => ({ site: 'jb-x', title: t, snippet: 'snip', url: u, seenAt: NOW })
  const hist = (key: string, d: number, items: ReturnType<typeof item>[], family: HistoryDay['family'] = 'jobs'): HistoryDay => ({ key, site: 'jb-x', day: day(d), family, bytes: 1000, items })
  function mk(o: { history?: HistoryDay[]; backend?: PushBackend | null | (() => Promise<PushBackend | null>); settings?: object; privateDay?: (d: string) => unknown[] | null; removed?: string[] } = {}) {
    const removed: string[] = o.removed ?? []; const lines: string[] = []; const dir = mkdtempSync(join(tmpdir(), 'gs-'))
    const sent: Array<{ repo: string; files: string[] }> = []
    const mkBackend = (repo: string, verify = true, priv = true): PushBackend => ({ putFiles: async (f) => { sent.push({ repo, files: f.map((x) => x.path) }) }, verify: async () => verify, isPrivate: async () => priv })
    const deps: SyncDeps = { dir, history: () => o.history ?? [], related: (i) => i.title.includes('AI'), important: () => [], privateDay: o.privateDay ?? (() => null), seal: (id, r) => Buffer.from(`SEALED:${id}:${JSON.stringify(r).length}`), backend: async (repo) => (typeof o.backend === 'function' ? o.backend() : o.backend === undefined ? mkBackend(repo) : o.backend), removeHistory: (k) => { removed.push(...k); return k.length }, record: (e) => lines.push(e.title), now: () => NOW }
    const s = new SyncService(deps); if (o.settings !== null) s.setSettings({ enabled: true, approved: { public: true, jobs: true, private: true }, ...(o.settings ?? {}) } as never)
    return { s, dir, removed, lines, sent, mkBackend }
  }
  it('does nothing while it is off', async () => { const x = mk({ history: [hist('h1', 3, [item('u1')])], settings: { enabled: false } }); expect((await x.s.run()).note).toMatch(/off/); expect(x.sent).toEqual([]); expect(x.removed).toEqual([]) })
  it('other items go after 2 days, related ones after 7; today is never pushed', async () => {
    const x = mk({ history: [hist('h3', 3, [item('u1', 'Plain job'), item('u2', 'AI Engineer')]), hist('h8', 8, [item('u3', 'AI Engineer')]), hist('h0', 0, [item('u4')]), hist('h1', 1, [item('u5')])] })
    const r = await x.s.run(); const paths = r.pushed.map((p) => p.path).sort()
    expect(paths).toEqual([dayPath('jobs', day(3), 'other'), dayPath('jobs', day(8), 'related')].sort()); expect(r.waiting).toEqual([])
    expect(x.sent).toHaveLength(1); expect(x.sent[0]!.repo).toBe('jobs')
  })
  it('local data is cleaned only when the whole day is on GitHub: the day with a related part still waiting stays', async () => {
    const x = mk({ history: [hist('h3', 3, [item('u1', 'Plain job'), item('u2', 'AI Engineer')]), hist('h9', 9, [item('u3', 'AI Engineer')]), hist('h4', 4, [item('u4', 'Plain')])] })
    const r = await x.s.run(); expect(x.removed.sort()).toEqual(['h4', 'h9']); expect(r.removed).toBe(2); expect(r.freedBytes).toBe(2000) // h3 has a related part that is only 3 days old: it stays
    const r2 = await x.s.run(NOW + 5 * D); expect(x.removed).toContain('h3'); expect(r2.removed).toBeGreaterThanOrEqual(0)
  })
  it('a repo you did not approve gets nothing: files wait in the outbox with the reason, and nothing local is removed', async () => {
    const x = mk({ history: [hist('h3', 3, [item('u1')])], settings: { approved: { public: false, jobs: false, private: false } } }); const r = await x.s.run()
    expect(r.pushed).toEqual([]); expect(r.waiting[0]!.why).toMatch(/not approved/); expect(x.removed).toEqual([]); expect(existsSync(join(x.dir, 'outbox', 'jobs'))).toBe(true)
  })
  it('no sign-in, a failing push or a file that does not read back: kept locally, tried again, reported', async () => {
    const a = mk({ history: [hist('h3', 3, [item('u1')])], backend: null }); expect((await a.s.run()).waiting[0]!.why).toMatch(/sign-in/); expect(a.removed).toEqual([])
    const b = mk({ history: [hist('h3', 3, [item('u1')])], backend: async () => ({ putFiles: async () => { throw new Error('network down') }, verify: async () => true, isPrivate: async () => true }) }); const rb = await b.s.run(); expect(rb.errors[0]).toMatch(/network down/); expect(b.removed).toEqual([])
    const c = mk({ history: [hist('h3', 3, [item('u1')])] }); const bad = c.mkBackend('jobs', false); const c2 = mk({ history: [hist('h3', 3, [item('u1')])], backend: bad }); const rc = await c2.s.run(); expect(rc.errors[0]).toMatch(/Could not verify/); expect(c2.removed).toEqual([])
  })
  it('the private logs go only to a repo GitHub says is private, and always sealed unless you chose plain', async () => {
        const x = mk({ privateDay: (d) => (d === day(1) ? [{ type: 'activity', n: 5 }] : null) }); const plan = x.s.plan(NOW); const f = plan.files.find((p) => p.repo === 'private')!
    expect(f.path).toBe(dayPath('logs', day(1), 'all', 'pack')); expect(f.content.toString()).toMatch(/^SEALED:logs-/)
    const y = mk({ privateDay: (d) => (d === day(1) ? [{ n: 1 }] : null), backend: async () => ({ putFiles: async () => { throw new Error('must not be called') }, verify: async () => true, isPrivate: async () => false }) }); const r = await y.s.run()
    expect(r.errors[0]).toMatch(/not a private repo/); expect(r.pushed).toEqual([])
    const z = mk({ privateDay: (d) => (d === day(1) ? [{ n: 1 }] : null), settings: { mode: { logs: 'plain' } } }); expect(z.s.plan(NOW).files.find((p) => p.repo === 'private')!.path).toMatch(/\.jsonl$/)
  })
  it('public data can be pushed encrypted, or switched off (then it is not pushed and not cleaned)', async () => {
    const e = mk({ history: [hist('h3', 3, [item('u1')])], settings: { mode: { jobs: 'encrypted' } } }); expect(e.s.plan(NOW).files[0]!.content.toString()).toMatch(/^SEALED:jobs-/)
    const off = mk({ history: [hist('h3', 3, [item('u1')])], settings: { mode: { jobs: 'off' } } }); expect(off.s.plan(NOW).files).toEqual([]); await off.s.run(); expect(off.removed).toEqual([])
  })
  it('a file is never pushed twice, the outbox copy goes after the push, the report is kept and a line goes to Xomni Work', async () => {
    const x = mk({ history: [hist('h3', 3, [item('u1')])] }); await x.s.run(); const r2 = await x.s.run(); expect(x.sent).toHaveLength(1); expect(r2.pushed).toEqual([])
    expect(readdirSync(join(x.dir, 'outbox', 'jobs'), { recursive: true }).filter((f) => String(f).endsWith('.jsonl'))).toEqual([]); expect(x.s.reports()).toHaveLength(1); expect(x.lines[0]).toMatch(/^GitHub sync: 1 files pushed/)
  })
  it('settings are checked, and the daily check runs once after the push time', async () => {
    const x = mk({ settings: null as never }); expect(x.s.setSettings({ pushTime: '99:99', repos: { public: '../x' } as never, mode: { logs: 'nope' } as never })).toMatchObject({ pushTime: '02:00', repos: { public: 'cosmic-public-data' }, mode: { logs: 'encrypted' } })
    x.s.setSettings({ enabled: true }); expect(await x.s.tick()).not.toBeNull(); expect(await x.s.tick()).toBeNull()
  })
})

describe('when the vault is not set up', () => {
  it('a sealing problem is reported, not thrown, and nothing is pushed or removed', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gs-')); const removed: string[] = []
    const s = new SyncService({ dir, history: () => [], related: () => false, important: () => [], privateDay: (d) => (d === day(1) ? [{ n: 1 }] : null), seal: () => { throw new Error('Set up the data vault first') }, backend: async () => null, removeHistory: (k) => { removed.push(...k); return k.length }, now: () => NOW })
    s.setSettings({ enabled: true, approved: { public: true, jobs: true, private: true } } as never); const r = await s.run()
    expect(r.errors[0]).toMatch(/Set up the data vault/); expect(r.note).toMatch(/could be prepared/); expect(removed).toEqual([])
  })
})

describe('one account per repo (the owner\'s split)', () => {
  it('scraped data and logs go to yamiclaws, research to yamilogic; each repo is pushed under its own account', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gs-')); const names: string[] = []
    const be = (name: string): PushBackend => ({ putFiles: async () => { names.push(name) }, verify: async () => true, isPrivate: async () => true })
    const s = new SyncService({ dir, history: () => [{ key: 'h', site: 'jb-x', day: day(3), family: 'jobs', bytes: 1, items: [{ site: 'jb-x', title: 'Plain', url: 'u', seenAt: NOW }] }], related: () => false, important: () => [], privateDay: (d) => (d === day(1) ? [{ n: 1 }] : null), researchDay: (d) => (d === day(1) ? [{ question: 'q', answer: 'a' }] : null), seal: (id) => Buffer.from(`SEALED:${id}`), backend: async (_r, name) => be(name), removeHistory: () => 0, now: () => NOW })
    expect(s.settings().accounts).toEqual({ public: 'yamiclaws', jobs: 'yamiclaws', private: 'yamiclaws', research: 'yamilogic' })
    s.setSettings({ enabled: true, approved: { public: true, jobs: true, private: true, research: true } }); await s.run()
    expect(names.sort()).toEqual(['yamiclaws/cosmic-jobs-archive', 'yamiclaws/cosmic-private-logs', 'yamilogic/cosmic-research'])
    const f = s.plan(NOW).files.find((p) => p.repo === 'research')!; expect(f.path).toBe(dayPath('research', day(1), 'all', 'pack')); expect(f.content.toString()).toMatch(/^SEALED:research-/)
  })
  it('the research repo must be private too, an old settings file keeps working, and accounts are checked', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gs-')); let pushed = 0
    const s = new SyncService({ dir, history: () => [], related: () => false, important: () => [], privateDay: () => null, researchDay: (d) => (d === day(1) ? [{ q: 1 }] : null), seal: () => Buffer.from('x'), backend: async () => ({ putFiles: async () => { pushed++ }, verify: async () => true, isPrivate: async () => false }), removeHistory: () => 0, now: () => NOW })
    s.setSettings({ enabled: true, approved: { research: true } }); const r = await s.run(); expect(pushed).toBe(0); expect(r.errors[0]).toMatch(/yamilogic\/cosmic-research is not a private repo/)
    expect(s.setSettings({ accounts: { research: '../evil' } as never }).accounts.research).toBe('yamilogic'); expect(s.setSettings({ accounts: { research: 'Ashutosh-AIBOT' } as never }).accounts.research).toBe('Ashutosh-AIBOT')
  })
})
