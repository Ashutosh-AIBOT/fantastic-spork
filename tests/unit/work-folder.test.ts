import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ensureWorkFolders, setWorkRoot, tagFileOf, WORK_DIRS, workPath, workRoot, writeTag } from '../../src/main/work-folder/layout'

describe('Desktop work folder (plan v4 §V)', () => {
  let dir: string
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'work-')) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('defaults to ~/Desktop/Cosmic-Work and follows the setting', () => {
    expect(workRoot(dir)).toMatch(/Desktop\/Cosmic-Work$/)
    setWorkRoot(dir, join(dir, 'W'))
    expect(workRoot(dir)).toBe(join(dir, 'W'))
    expect(workPath(dir, '40-models', 'x.gguf')).toBe(join(dir, 'W', '40-models', 'x.gguf'))
    expect(() => setWorkRoot(dir, 'relative/path')).toThrow(/full path/)
  })

  it('creates every tagged folder with a README; again = no change; your README is never overwritten', () => {
    const root = join(dir, 'Cosmic-Work')
    expect(ensureWorkFolders(root)).toHaveLength(WORK_DIRS.length)
    for (const [d] of WORK_DIRS) expect(existsSync(join(root, d, 'README.md'))).toBe(true)
    writeFileSync(join(root, '00-inbox', 'README.md'), 'mine')
    expect(ensureWorkFolders(root)).toEqual([])
    expect(readFileSync(join(root, '00-inbox', 'README.md'), 'utf8')).toBe('mine')
    expect(readFileSync(join(root, '10-opensource', '_quarantine', 'README.md'), 'utf8')).toMatch(/Nothing here is run or installed/)
  })

  it('never touches what is already next to it', () => {
    writeFileSync(join(dir, 'scan-report-1.txt'), 'keep')
    ensureWorkFolders(join(dir, 'Cosmic-Work'))
    expect(readdirSync(dir).sort()).toEqual(['Cosmic-Work', 'scan-report-1.txt'])
  })

  it('tags: inside a folder item, next to a file item', () => {
    const root = join(dir, 'R'); ensureWorkFolders(root)
    const file = join(root, '20-collected', 'site.json'); writeFileSync(file, '{}')
    writeTag(file, { what: 'export', from: 'card L12:x', when: '2026-11-27T10:00:00Z', why: 'monthly export' })
    expect(tagFileOf(file)).toBe(`${file}.cosmic-tag.json`)
    expect(JSON.parse(readFileSync(`${file}.cosmic-tag.json`, 'utf8')).what).toBe('export')
    writeTag(join(root, '90-scratch'), { what: 'x', from: 'y', when: 'z', why: 'w' })
    expect(existsSync(join(root, '90-scratch', '.cosmic-tag.json'))).toBe(true)
  })
})
