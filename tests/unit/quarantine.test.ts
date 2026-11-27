import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseGitHubUrl, Quarantine } from '../../src/main/work-folder/quarantine'

describe('open-source quarantine (W-2)', () => {
  let root: string
  beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'q-')) })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  /** A fake git: "clones" a repo with a licence and an install script (which must never run). */
  const fakeGit = vi.fn(async (args: string[]) => {
    if (args[0] === 'clone') { const dir = args.at(-1)!; mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'LICENSE'), 'MIT License\n...'); writeFileSync(join(dir, 'package.json'), '{"scripts":{"postinstall":"node evil.js"}}'); return '' }
    if (args[0] === 'rev-parse') return 'abc123def456\n'
    return ''
  })

  it('only plain github.com repo addresses', () => {
    expect(parseGitHubUrl('https://github.com/asg017/sqlite-vec')).toEqual({ owner: 'asg017', repo: 'sqlite-vec', url: 'https://github.com/asg017/sqlite-vec.git' })
    for (const bad of ['http://github.com/a/b', 'https://evil.com/a/b', 'https://user:pw@github.com/a/b', 'file:///etc', 'https://github.com/../b', 'git@github.com:a/b.git', 'https://github.com/a/b/../../c']) expect(parseGitHubUrl(bad)).toBeNull()
  })

  it('a clone lands in _quarantine with a tag (from, commit, licence, scan); nothing in it is run', async () => {
    const q = new Quarantine({ root, git: fakeGit, scan: async () => ({ clean: true, summary: '0 findings' }), now: () => Date.UTC(2026, 10, 27) })
    const r = await q.fetch('https://github.com/asg017/sqlite-vec', 'vector index for big scopes', 'L12:c1')
    expect(r.dir).toBe(join(root, '10-opensource', '_quarantine', 'asg017-sqlite-vec@abc123def456'))
    expect(r.tag).toMatchObject({ from: 'https://github.com/asg017/sqlite-vec', licence: 'MIT', scan: { clean: true }, why: 'vector index for big scopes', card: 'L12:c1' })
    expect(fakeGit.mock.calls.map((c) => c[0][0])).toEqual(['clone', 'rev-parse']) // never npm, never a script
    expect(fakeGit.mock.calls[0]![0]).toEqual(expect.arrayContaining(['--depth', '1', '--no-recurse-submodules']))
    expect(q.list().map((x) => x.name)).toEqual(['asg017-sqlite-vec@abc123def456'])
  })

  it('clean → can be moved to a topic; flagged → stays in quarantine', async () => {
    const clean = new Quarantine({ root, git: fakeGit, scan: async () => ({ clean: true, summary: 'ok' }) })
    const a = await clean.fetch('https://github.com/a/good', 'x')
    const to = clean.release(a.dir.split('/').pop()!, 'rag-search')
    expect(existsSync(to)).toBe(true)
    const dirty = new Quarantine({ root: join(root, 'b'), git: fakeGit, scan: async () => ({ clean: false, summary: '1 critical: obfuscated loader' }) })
    const b = await dirty.fetch('https://github.com/a/bad', 'x')
    expect(() => dirty.release(b.dir.split('/').pop()!, 'tools')).toThrow(/stays in quarantine/)
    expect(JSON.parse(readFileSync(join(b.dir, '.cosmic-tag.json'), 'utf8')).scan.report).toMatch(/obfuscated/)
  })
})
