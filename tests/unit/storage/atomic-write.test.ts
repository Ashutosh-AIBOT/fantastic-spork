import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { atomicWriteFile, atomicWriteFileSync } from '../../../src/main/storage/atomic-write'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'atomic-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

describe('atomicWriteFile', () => {
  it('creates missing folders and writes the content', async () => {
    const f = join(dir, 'a', 'b', 'data.json')
    await atomicWriteFile(f, '{"x":1}')
    expect(await readFile(f, 'utf8')).toBe('{"x":1}')
  })
  it('replaces existing content and leaves no temp files behind', async () => {
    const f = join(dir, 'data.json')
    await atomicWriteFile(f, 'one')
    await atomicWriteFile(f, 'two')
    expect(await readFile(f, 'utf8')).toBe('two')
    expect(await readdir(dir)).toEqual(['data.json'])
  })
  it('keeps the old file intact and cleans up when the write cannot finish', async () => {
    const target = join(dir, 'target')
    await mkdir(target) // renaming a file over a directory fails
    await writeFile(join(target, 'keep.txt'), 'keep')
    await expect(atomicWriteFile(target, 'new')).rejects.toBeTruthy()
    expect(await readFile(join(target, 'keep.txt'), 'utf8')).toBe('keep')
    expect((await readdir(dir)).filter((n) => n.includes('.tmp'))).toEqual([])
  })
  it('many simultaneous writes end with exactly one complete value and no temp files', async () => {
    const f = join(dir, 'race.json')
    const values = Array.from({ length: 25 }, (_, i) => JSON.stringify({ i, pad: 'x'.repeat(5000) }))
    await Promise.all(values.map((v) => atomicWriteFile(f, v)))
    expect(values).toContain(await readFile(f, 'utf8'))
    expect(await readdir(dir)).toEqual(['race.json'])
  })
  it.skipIf(process.platform === 'win32')('applies a private file mode when asked', async () => {
    const f = join(dir, 'secret.json')
    await atomicWriteFile(f, 's', { mode: 0o600 })
    expect((await stat(f)).mode & 0o777).toBe(0o600)
  })
})

describe('atomicWriteFileSync', () => {
  it('writes and replaces without leaving temp files', async () => {
    const f = join(dir, 'cache.json')
    atomicWriteFileSync(f, 'a')
    atomicWriteFileSync(f, 'b')
    expect(await readFile(f, 'utf8')).toBe('b')
    expect(await readdir(dir)).toEqual(['cache.json'])
  })
})
