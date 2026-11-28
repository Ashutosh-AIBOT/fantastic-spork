import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildReview, promote, pullRepo, rollback, runChecks, current, type ChecksDeps, type PromoteDeps } from '../../../src/main/toolbox/updater'

const tmp = (): string => mkdtempSync(join(tmpdir(), 'upd-'))
function repo(files: Record<string, string>): string { const d = tmp(); for (const [k, v] of Object.entries(files)) { mkdirSync(join(d, k, '..'), { recursive: true }); writeFileSync(join(d, k), v) } return d }
const lock = (pk: Record<string, string>): string => JSON.stringify({ packages: { '': {}, ...Object.fromEntries(Object.entries(pk).map(([k, v]) => [`node_modules/${k}`, { version: v }])) } })
const clean: ChecksDeps = { name: 'open-connector', scan: async () => ({ obfuscation: false, ioc: false, summary: '' }), sandbox: async () => ({ ok: true, detail: 'ran' }) }

describe('pull', () => {
  it('clones into quarantine by sha and never runs repo code; only the three known repos', async () => {
    const q = tmp(); const marker = join(q, 'MARKER')
    const git = async (args: string[], cwd?: string): Promise<string> => { if (args[0] === 'clone') { mkdirSync(args.at(-1)!, { recursive: true }); writeFileSync(join(args.at(-1)!, 'package.json'), JSON.stringify({ scripts: { postinstall: `touch ${marker}` } })); return '' } expect(cwd).toBeTruthy(); return 'abcdef1234567890\n' }
    const v = await pullRepo({ name: 'public-apis', url: 'https://github.com/public-apis/public-apis' }, { git, quarantineDir: q })
    expect(v.sha).toBe('abcdef1234567890'); expect(v.dir).toBe(join(q, 'public-apis-abcdef123456')); expect(existsSync(v.dir)).toBe(true); expect(existsSync(marker)).toBe(false)
    await expect(pullRepo({ name: 'public-apis', url: 'https://evil.com/x/y' }, { git, quarantineDir: q })).rejects.toThrow(/not one of the three/)
  })
})
describe('checks and review', () => {
  it('a postinstall script is a warning; a lockfile that adds one package is medium and lists it', async () => {
    const prev = repo({ LICENSE: 'MIT', 'package-lock.json': lock({ a: '1' }) }); const next = repo({ LICENSE: 'MIT', 'package-lock.json': lock({ a: '1', b: '2' }), 'package.json': JSON.stringify({ scripts: { postinstall: 'x' } }) })
    const r = await runChecks(next, { dir: prev, sha: 'p' }, clean); expect(r.items.find((i) => i.id === 'install-scripts')!.status).toBe('warn'); expect(r.lockfileDiff.added).toEqual(['node_modules/b'])
    const c = buildReview(r, 'open-connector'); expect(c.risk).toBe('medium'); expect(c.newDependencies).toEqual(['node_modules/b'])
  })
  it('a licence text change is high risk and needs a confirm', async () => {
    const prev = repo({ LICENSE: 'MIT' }); const next = repo({ LICENSE: 'Something else' }); const r = await runChecks(next, { dir: prev, sha: 'p' }, clean)
    expect(r.licenseChanged).toBe(true); const c = buildReview(r, 'x'); expect(c.risk).toBe('high'); expect(c.needsLicenseConfirm).toBe(true)
  })
  it('an obfuscation hit or ioc hit fails and ok is false', async () => {
    const d = repo({ LICENSE: 'MIT' }); const r = await runChecks(d, null, { ...clean, scan: async () => ({ obfuscation: true, ioc: false, summary: 'hidden loader' }) }); expect(r.ok).toBe(false); expect(buildReview(r, 'x').risk).toBe('high')
  })
  it('an index that drops under 50% of the previous count fails index-build', async () => {
    const d = repo({ LICENSE: 'MIT' }); const r = await runChecks(d, null, { ...clean, name: 'public-apis', index: () => ({ count: 40, tests: true }), prevCount: 100 }); expect(r.items.find((i) => i.id === 'index-build')!.status).toBe('fail'); expect(r.ok).toBe(false)
  })
  it('all pass and nothing new is low risk', async () => { const d = repo({ LICENSE: 'MIT' }); expect(buildReview(await runChecks(d, null, clean), 'x').risk).toBe('low') })
})
describe('promote and rollback', () => {
  const setup = (): PromoteDeps => ({ liveDir: join(tmp(), 'toolbox'), recordFile: join(tmp(), 'versions.json'), now: () => 5 })
  const ok = { ok: true, items: [], licenseChanged: false, lockfileDiff: { added: [], removed: [], changed: [] } }
  it('a failed check keeps the old version live; no approval id is refused; a licence change needs a confirm', () => {
    const d = setup(); const a = repo({ f: '1' }); const b = repo({ f: '2' })
    expect(promote({ name: 'open-connector', dir: a, sha: 'aaaaaaaaaaaa', report: ok, approvalId: 'ap1' }, d)).toEqual({ ok: true })
    expect(promote({ name: 'open-connector', dir: b, sha: 'bbbbbbbbbbbb', report: { ...ok, ok: false }, approvalId: 'ap2' }, d)).toMatchObject({ ok: false })
    expect(promote({ name: 'open-connector', dir: b, sha: 'bbbbbbbbbbbb', report: ok }, d)).toMatchObject({ ok: false })
    expect(promote({ name: 'open-connector', dir: b, sha: 'bbbbbbbbbbbb', report: { ...ok, licenseChanged: true }, approvalId: 'ap2' }, d)).toMatchObject({ ok: false })
    expect(current('open-connector', d)!.sha).toBe('aaaaaaaaaaaa'); expect(existsSync(b)).toBe(true)
  })
  it('after promote the previous version is kept and rollback restores it', () => {
    const d = setup(); const a = repo({ f: '1' }); const b = repo({ f: '2' })
    promote({ name: 'public-apis', dir: a, sha: 'aaaaaaaaaaaa', report: ok, approvalId: 'x' }, d); promote({ name: 'public-apis', dir: b, sha: 'bbbbbbbbbbbb', report: ok, approvalId: 'y' }, d)
    expect(current('public-apis', d)!.sha).toBe('bbbbbbbbbbbb'); expect(rollback('public-apis', d)).toEqual({ ok: true, sha: 'aaaaaaaaaaaa' }); expect(current('public-apis', d)!.sha).toBe('aaaaaaaaaaaa'); expect(existsSync(current('public-apis', d)!.dir)).toBe(true)
    expect(rollback('open-connector', d)).toMatchObject({ ok: false })
  })
})
