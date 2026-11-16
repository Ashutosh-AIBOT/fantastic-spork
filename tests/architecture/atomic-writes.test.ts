import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SRC_ROOT, readText, walk } from './helpers/source-files'

/**
 * Files in src/main must be written through atomicWriteFile (crash-safe), not writeFile directly.
 * The allowlist is the work still to do (ticket R02): it may only shrink.
 */
const ALLOWED = new Set([
  'main/storage/atomic-write.ts',
  'main/dashboard/config-migration.ts', // one-time marker file
  'main/dashboard/slack-api-client.ts', // regenerable user cache (baselined file)
  'main/dashboard/project-chat-service.ts', // clearHistory writes [] (baselined file)
  'main/dashboard/delta-store.ts' // two writers, handled with its split
])

describe('crash-safe writes', () => {
  const files = walk(join(SRC_ROOT, 'main'), (n) => n.endsWith('.ts'))
  const offenders = files
    .filter((f) => /\b(writeFile|writeFileSync)\s*\(/.test(readText(f)))
    .map((f) => relative(SRC_ROOT, f).split(sep).join('/'))
    .filter((f) => !ALLOWED.has(f))
  it('no new direct writeFile in src/main', () => expect(offenders).toEqual([]))
  it('the allowlist has no stale entries', () => {
    const stale = [...ALLOWED].filter((a) => a !== 'main/storage/atomic-write.ts' && !readText(join(SRC_ROOT, a)).match(/\b(writeFile|writeFileSync)\s*\(/))
    expect(stale).toEqual([])
  })
})
