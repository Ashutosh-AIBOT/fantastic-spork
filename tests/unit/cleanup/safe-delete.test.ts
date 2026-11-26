import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { forbiddenReason } from '../../../security-scanner/cleanup/paths'
import { SafeDelete, TRASH_DAYS } from '../../../security-scanner/cleanup/safe-delete'

let home = ''
let t = Date.parse('2026-11-26T10:00:00Z')
let n = 0
const make = (...p: string[]): string => { const d = join(home, ...p); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'f.txt'), 'x'); return d }
const deleter = (): SafeDelete => new SafeDelete(home, join(home, '.cosmic-security'), () => t, () => `id${++n}`)

beforeEach(() => { home = mkdtempSync(join(tmpdir(), 'safe-del-home-')); t = Date.parse('2026-11-26T10:00:00Z'); n = 0 })
afterEach(() => rmSync(home, { recursive: true, force: true }))

describe('paths that may never be deleted', () => {
  it('refuses root, home, top-level home folders, folders containing home and system folders', () => {
    expect(forbiddenReason('/', home)).toBe('the filesystem root')
    expect(forbiddenReason(home, home)).toBe('the home folder')
    expect(forbiddenReason(join(home, 'Desktop'), home)).toBe('a top-level folder of home')
    expect(forbiddenReason(join(home, '..'), home)).toBe('a folder that contains home')
    expect(forbiddenReason('/etc/passwd', home)).toBe('a system folder (/etc)')
    expect(forbiddenReason('/usr', home)).toBe('a system folder (/usr)')
    expect(forbiddenReason(join(home, 'Desktop', 'old-repo'), home)).toBeNull()
  })
})

describe('SafeDelete', () => {
  it('moves user data to the trash, lists it with its purge date, and restores it', () => {
    const repo = make('Desktop', 'old-repo')
    const d = deleter()
    const out = d.delete([repo], { mode: 'trash', reason: 'backed up', by: 'mcp:hermes' })
    expect(out.refused).toEqual([])
    expect(out.trashed[0]).toMatchObject({ id: 'id1', originalPath: repo, reason: 'backed up', by: 'mcp:hermes' })
    expect(existsSync(repo)).toBe(false)
    expect(d.listTrash()[0]).toMatchObject({ id: 'id1', purgeAfter: '2026-12-03T10:00:00.000Z' })
    d.restore('id1')
    expect(readFileSync(join(repo, 'f.txt'), 'utf8')).toBe('x')
    expect(d.listTrash()).toEqual([])
  })

  it('never restores over something that came back in the meantime', () => {
    const repo = make('Desktop', 'r')
    const d = deleter()
    d.delete([repo], { mode: 'trash', reason: '', by: 'ui' })
    make('Desktop', 'r')
    expect(() => d.restore('id1')).toThrow('already exists')
    expect(d.listTrash()).toHaveLength(1)
  })

  it('refuses protected items, anything inside them and any folder that contains them', () => {
    const keep = make('Desktop', 'work', 'important')
    const d = deleter()
    d.registry.add(keep, 'my thesis')
    for (const p of [keep, join(keep, 'f.txt'), join(home, 'Desktop', 'work')]) {
      const out = d.delete([p], { mode: 'trash', reason: '', by: 'ui' })
      expect(out.trashed).toEqual([])
      expect(out.refused[0]?.why).toContain('my thesis')
    }
    expect(existsSync(keep)).toBe(true)
  })

  it('follows symlinks: a link to a protected folder cannot be used to delete it', () => {
    const keep = make('Desktop', 'keep')
    const link = join(home, 'Desktop', 'innocent-link')
    symlinkSync(keep, link)
    const d = deleter()
    d.registry.add(keep, 'keep me')
    expect(d.delete([link], { mode: 'regenerable', reason: '', by: 'ui' }).refused[0]?.why).toContain('protected')
    expect(existsSync(join(keep, 'f.txt'))).toBe(true)
  })

  it('protects keys, agents and the Cosmic code by default, and default items cannot be unprotected', () => {
    const ssh = make('.ssh', 'keys')
    const cosmic = make('Desktop', 'Orbit-Dashboards', 'Cosmic-Browser')
    const d = deleter()
    expect(d.delete([ssh, cosmic], { mode: 'regenerable', reason: '', by: 'ui' }).refused.map((r) => r.why)).toEqual([
      expect.stringContaining('SSH keys'), expect.stringContaining('the Cosmic code itself')
    ])
    expect(() => d.registry.remove(join(home, '.ssh'))).toThrow('protected by default')
  })

  it('a user can unprotect what they protected, and then it can be deleted', () => {
    const p = make('Desktop', 'tmp-proj')
    const d = deleter()
    d.registry.add(p, 'for now')
    expect(d.check(p)).toContain('for now')
    d.registry.remove(p)
    expect(d.check(p)).toBeNull()
  })

  it('refuses everything when the protected list is corrupt, instead of treating it as empty', () => {
    const p = make('Desktop', 'x')
    mkdirSync(join(home, '.cosmic-security'), { recursive: true })
    writeFileSync(join(home, '.cosmic-security', 'protected.json'), '{not json')
    expect(() => deleter().delete([p], { mode: 'trash', reason: '', by: 'ui' })).toThrow('cannot be read')
    expect(existsSync(p)).toBe(true)
  })

  it('deletes regenerable caches for good, and refuses missing paths', () => {
    const cache = make('.cache', 'thumbnails')
    const out = deleter().delete([cache, join(home, '.cache', 'nope')], { mode: 'regenerable', reason: 'cache', by: 'ui' })
    expect(out.deleted).toEqual([cache])
    expect(out.refused).toEqual([{ path: join(home, '.cache', 'nope'), why: 'it does not exist' }])
    expect(existsSync(cache)).toBe(false)
  })

  it(`purges only items older than ${TRASH_DAYS} days unless ids are given`, () => {
    const d = deleter()
    d.delete([make('Desktop', 'a')], { mode: 'trash', reason: '', by: 'ui' })
    t += 3 * 24 * 3600 * 1000
    d.delete([make('Desktop', 'b')], { mode: 'trash', reason: '', by: 'ui' })
    t += 4 * 24 * 3600 * 1000
    expect(d.purge().map((e) => e.id)).toEqual(['id1'])
    expect(existsSync(join(home, '.cosmic-security', 'trash', 'id1'))).toBe(false)
    expect(d.purge(['id2']).map((e) => e.id)).toEqual(['id2'])
    expect(d.listTrash()).toEqual([])
  })

  it('the trash itself cannot be deleted through delete(), only purged', () => {
    const d = deleter()
    d.delete([make('Desktop', 'a')], { mode: 'trash', reason: '', by: 'ui' })
    expect(d.delete([join(home, '.cosmic-security', 'trash', 'id1')], { mode: 'regenerable', reason: '', by: 'ui' }).refused[0]?.why).toContain('protected')
  })

  it('removes app-owned temp folders only inside their owner root', () => {
    const root = make('.cosmic-security', 'quarantine')
    const item = make('.cosmic-security', 'quarantine', 'repo1')
    const d = deleter()
    expect(() => d.removeOwned(root, root)).toThrow('not inside')
    expect(() => d.removeOwned(join(home, 'Desktop'), root)).toThrow('not inside')
    expect(() => d.removeOwned(join(root, '..', '..', 'Desktop'), root)).toThrow('not inside')
    d.removeOwned(item, root)
    expect(existsSync(item)).toBe(false)
  })
})
