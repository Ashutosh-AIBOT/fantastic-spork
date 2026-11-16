import { chmod, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readJsonSafe } from '../../../src/main/storage/read-json'

let dir: string
let file: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'readjson-')); file = join(dir, 'data.json') })
afterEach(async () => { await chmod(dir, 0o700).catch(() => undefined); await rm(dir, { recursive: true, force: true }) })

const isObj = (v: unknown): v is { a: number } => typeof v === 'object' && v !== null && !Array.isArray(v)
const names = async (): Promise<string[]> => (await readdir(dir)).sort()

describe('readJsonSafe', () => {
  it('returns parsed data when the file is fine', async () => {
    await writeFile(file, '{"a":1}')
    expect(await readJsonSafe(file, () => ({ a: 0 }), { isValid: isObj })).toEqual({ a: 1 })
  })
  it('returns the fallback silently when the file does not exist', async () => {
    const onProblem = vi.fn()
    expect(await readJsonSafe(file, () => ({ a: 9 }), { isValid: isObj, onProblem })).toEqual({ a: 9 })
    expect(onProblem).not.toHaveBeenCalled()
  })
  it('accepts a leading byte-order mark', async () => {
    await writeFile(file, '﻿{"a":2}')
    expect(await readJsonSafe(file, () => ({ a: 0 }), { isValid: isObj })).toEqual({ a: 2 })
  })
  it.each([['garbage', 'not json{'], ['empty file', ''], ['only spaces', '   \n'], ['cut off', '{"a":']])(
    'quarantines %s, keeps the evidence, reports once and returns the fallback',
    async (_label, content) => {
      await writeFile(file, content)
      const onProblem = vi.fn()
      expect(await readJsonSafe(file, () => ({ a: 7 }), { isValid: isObj, onProblem })).toEqual({ a: 7 })
      expect(onProblem).toHaveBeenCalledTimes(1)
      expect(onProblem.mock.calls[0][0]).toMatchObject({ reason: 'invalid-json' })
      const left = await names()
      expect(left).toHaveLength(1)
      expect(left[0]).toMatch(/^data\.json\.corrupt-/)
      expect(await readFile(join(dir, left[0]), 'utf8')).toBe(content)
    }
  )
  it('quarantines valid JSON of the wrong shape', async () => {
    await writeFile(file, '[1,2,3]')
    const onProblem = vi.fn()
    expect(await readJsonSafe(file, () => ({ a: 5 }), { isValid: isObj, onProblem })).toEqual({ a: 5 })
    expect(onProblem.mock.calls[0][0]).toMatchObject({ reason: 'wrong-shape' })
    expect((await names())[0]).toMatch(/corrupt-/)
  })
  it('two corrupt reads never overwrite each other\'s evidence', async () => {
    await writeFile(file, 'bad1')
    await readJsonSafe(file, () => ({}))
    await writeFile(file, 'bad2')
    await readJsonSafe(file, () => ({}))
    expect((await names()).filter((n) => n.includes('corrupt'))).toHaveLength(2)
  })
  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'does not quarantine when the file cannot be read (permissions), and reports unreadable',
    async () => {
      await writeFile(file, '{"a":1}')
      await chmod(file, 0o000)
      const onProblem = vi.fn()
      expect(await readJsonSafe(file, () => ({ a: 3 }), { isValid: isObj, onProblem })).toEqual({ a: 3 })
      expect(onProblem.mock.calls[0][0]).toMatchObject({ reason: 'unreadable' })
      expect(await names()).toEqual(['data.json'])
      await chmod(file, 0o600)
    }
  )
  it('never throws, even if reporting throws', async () => {
    await writeFile(file, 'bad')
    const out = await readJsonSafe(file, () => ({ a: 1 }), { onProblem: () => { throw new Error('boom') } })
    expect(out).toEqual({ a: 1 })
  })
})
