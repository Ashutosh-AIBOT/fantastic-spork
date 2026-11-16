import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SRC_ROOT, readText, walk } from './helpers/source-files'

/** Every setInterval in src/main must be cleared (clearInterval) or unref'd in the same file, or be owned by Disposables. */
describe('interval cleanup', () => {
  const leaks: string[] = []
  for (const file of walk(join(SRC_ROOT, 'main'), (n) => n.endsWith('.ts'))) {
    const rel = relative(SRC_ROOT, file).split(sep).join('/')
    if (rel.startsWith('main/lifecycle/')) continue
    const text = readText(file)
    for (const m of text.matchAll(/(?:(?:this\.)?(\w+)\s*=\s*|const\s+(\w+)\s*=\s*)setInterval\(/g)) {
      const v = m[1] ?? m[2]
      const cleared = new RegExp(`clearInterval\\((?:this\\.)?${v}\\b`).test(text)
      const unref = new RegExp(`${v}\\??\\.unref\\(`).test(text)
      if (!cleared && !unref) leaks.push(`${rel}: ${v}`)
    }
    for (const m of text.matchAll(/^\s*setInterval\(/gm)) leaks.push(`${rel}: setInterval result not kept (cannot be cleared)`)
  }
  it('no interval is started without a way to stop it', () => expect(leaks).toEqual([]))
})
