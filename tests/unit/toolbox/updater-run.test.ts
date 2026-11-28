import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createToolbox } from '../../../src/main/toolbox'
import { createUpdater } from '../../../src/main/toolbox/updater'

const big = (n: number): string => `### Animals\n| API | Description | Auth | HTTPS | CORS |\n|---|---|---|---|---|\n${Array.from({ length: n }, (_v, i) => `| [A${i}](https://a${i}.com) | d | No | Yes | Yes |`).join('\n')}`
function setup(readme: string, scanBad = false) {
  const base = mkdtempSync(join(tmpdir(), 'ur-')); const tb = createToolbox(join(base, 'tb'))
  const git = async (args: string[], cwd?: string): Promise<string> => {
    if (args.includes('clone')) { const t = args.at(-1)!; mkdirSync(t, { recursive: true }); writeFileSync(join(t, 'README.md'), readme); writeFileSync(join(t, 'LICENSE'), 'MIT'); return '' }
    if (args.includes('rev-parse')) return 'abc123def4567890\n'; throw new Error(`unexpected git ${args.join(' ')} ${cwd}`)
  }
  const u = createUpdater({ quarantineDir: join(base, 'q'), liveDir: join(base, 'live'), dataDir: join(base, 'tb'), git, scan: async () => ({ obfuscation: scanBad, ioc: false, summary: 'found hidden code' }), toolbox: () => tb })
  return { u, tb }
}
describe('updater: pull, check, approve', () => {
  it('a clean download is checked, then used only after approval; the list changes then', async () => {
    const { u, tb } = setup(big(80)); const s = await u.check('public-apis'); expect(s.report.ok).toBe(true); expect(tb.view().apis).toBe(0)
    const a = u.approve('public-apis'); expect(a.ok).toBe(true); expect(tb.view().apis).toBe(80); expect(u.states().find((x) => x.name === 'public-apis')!.status).toBe('in-use')
  })
  it('a download the scanner flags is refused and the list stays', async () => {
    const { u, tb } = setup(big(80), true); await u.check('public-apis'); const a = u.approve('public-apis')
    expect(a).toMatchObject({ ok: false, error: expect.stringContaining('check failed') }); expect(tb.view().apis).toBe(0)
  })
  it('a README that parses to far too few entries fails the index check', async () => {
    const { u } = setup(big(3)); expect((await u.check('public-apis')).report.items.find((i) => i.id === 'index-tests')!.status).toBe('fail')
  })
  it('only the three known repositories can be pulled', async () => { await expect(setup(big(80)).u.check('evil' as never)).rejects.toThrow() })
})

describe('safety gates on approval', () => {
  function versions() {
    const cur = { readme: big(80), license: 'MIT', sha: 'aaa111aaa2223333' }
    const base = mkdtempSync(join(tmpdir(), 'ur2-')); const tb = createToolbox(join(base, 'tb'))
    const git = async (args: string[]): Promise<string> => { if (args.includes('clone')) { const t = args.at(-1)!; mkdirSync(t, { recursive: true }); writeFileSync(join(t, 'README.md'), cur.readme); writeFileSync(join(t, 'LICENSE'), cur.license); return '' } return `${cur.sha}\n` }
    const u = createUpdater({ quarantineDir: join(base, 'q'), liveDir: join(base, 'live'), dataDir: join(base, 'tb'), git, scan: async () => ({ obfuscation: false, ioc: false, summary: '' }), toolbox: () => tb })
    return { cur, u, tb }
  }
  it('a changed licence is refused until the owner confirms it, then the new list is used', async () => {
    const { cur, u, tb } = versions(); await u.check('public-apis'); expect(u.approve('public-apis').ok).toBe(true)
    cur.sha = 'bbb111bbb2223333'; cur.license = 'A DIFFERENT LICENCE'; cur.readme = big(90)
    const s = await u.check('public-apis'); expect(s.review.needsLicenseConfirm).toBe(true)
    expect(u.approve('public-apis')).toMatchObject({ ok: false, error: expect.stringContaining('licence') }); expect(tb.view().apis).toBe(80)
    expect(u.approve('public-apis', { confirmLicense: true }).ok).toBe(true); expect(tb.view().apis).toBe(90)
  })
  it('a list that shrinks to far fewer entries fails the check and the list in use stays; Go back restores the earlier one', async () => {
    const { cur, u, tb } = versions(); await u.check('public-apis'); u.approve('public-apis')
    cur.sha = 'ccc111ccc2223333'; cur.readme = big(60); await u.check('public-apis'); expect(u.approve('public-apis').ok).toBe(true); expect(tb.view().apis).toBe(60)
    cur.sha = 'ddd111ddd2223333'; cur.readme = big(10); const bad = await u.check('public-apis'); expect(bad.report.ok).toBe(false)
    expect(u.approve('public-apis')).toMatchObject({ ok: false }); expect(tb.view().apis).toBe(60)
    expect(u.rollback('public-apis')).toMatchObject({ ok: true }); expect(tb.view().apis).toBe(80)
  })
})
