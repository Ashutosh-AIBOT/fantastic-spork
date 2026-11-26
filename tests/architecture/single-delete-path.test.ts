import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The laptop, scanner and card-control code delete things only through security-scanner/cleanup/safe-delete.ts,
 * which checks the protected list and keeps an undo copy. A raw delete anywhere else would bypass both.
 */
const ROOT = process.cwd()
const DIRS = ['security-scanner', 'src/main/laptop', 'src/main/card-control']
const ALLOWED = new Set(['security-scanner/cleanup/safe-delete.ts'])
const RAW_DELETE = /\b(rmSync|rmdirSync|unlinkSync|rimraf)\s*\(|\bfs\.(rm|rmdir|unlink)\s*\(|\bawait\s+(rm|rmdir|unlink)\s*\(|execFile\w*\(\s*['"](rm|shred)['"]|from\s+['"]node:fs\/promises['"][^\n]*\b(rm|unlink)\b/

const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n)
  if (n === 'node_modules' || n === 'modules') return [] // modules/ holds vendored, byte-pinned scanner scripts
  return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|mjs|js)$/.test(n) ? [p] : []
})

describe('one delete path', () => {
  it('no raw delete outside security-scanner/cleanup/safe-delete.ts', () => {
    const offenders = DIRS.flatMap((d) => walk(join(ROOT, d)))
      .map((p) => relative(ROOT, p))
      .filter((p) => !ALLOWED.has(p) && RAW_DELETE.test(readFileSync(join(ROOT, p), 'utf8')))
    expect(offenders).toEqual([])
  })
})
