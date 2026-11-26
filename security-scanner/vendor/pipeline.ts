import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import { makeFinding, type Finding } from '../findings'

export interface VendorLockEntry {
  tool: string
  repo: string
  tag: string
  commit: string
  sha256: string
  approvedAt: string
  mode: 'upstream-track' | 'yami'
  path: string
}

export interface VendorLockFile {
  version: 1
  entries: Record<string, VendorLockEntry>
}

export function assertReleaseTagPinned(tag: string): void {
  const clean = tag.trim()
  if (!clean || /^(main|master|head|dev|develop)$/i.test(clean) || clean.startsWith('refs/heads/')) {
    throw new Error(`Vendored tool must be pinned to a release tag, never a moving branch ("${tag}").`)
  }
}

export function computeFileOrTreeHash(targetPath: string): string {
  if (!existsSync(targetPath)) {
    throw new Error(`Vendored tool path does not exist: ${targetPath}`)
  }
  const st = statSync(targetPath)
  if (st.isFile()) {
    return createHash('sha256').update(readFileSync(targetPath)).digest('hex')
  }
  const files: string[] = []
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      if (name === '.git') continue
      const full = join(dir, name)
      const s = statSync(full)
      if (s.isDirectory()) walk(full)
      else if (s.isFile()) files.push(full)
    }
  }
  walk(targetPath)
  files.sort()
  const h = createHash('sha256')
  for (const f of files) {
    h.update(relative(targetPath, f).replace(/\\/g, '/'))
    h.update('\0')
    h.update(readFileSync(f))
    h.update('\0')
  }
  return h.digest('hex')
}

export class VendorLockStore {
  constructor(private readonly filePath: string) {}

  load(): VendorLockFile {
    if (!existsSync(this.filePath)) return { version: 1, entries: {} }
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<VendorLockFile>
      return {
        version: 1,
        entries: (parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {}) as Record<string, VendorLockEntry>
      }
    } catch {
      return { version: 1, entries: {} }
    }
  }

  pin(entry: VendorLockEntry): VendorLockFile {
    assertReleaseTagPinned(entry.tag)
    const current = this.load()
    const next: VendorLockFile = {
      version: 1,
      entries: {
        ...current.entries,
        [entry.tool]: entry
      }
    }
    mkdirSync(dirname(this.filePath), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.filePath, JSON.stringify(next, null, 2), { mode: 0o600 })
    return next
  }

  verify(tool: string, baseDir?: string): { ok: true; entry: VendorLockEntry } | { ok: false; finding: Finding; reason: string } {
    const lock = this.load()
    const entry = lock.entries[tool]
    if (!entry) {
      const reason = `Tool "${tool}" is not pinned in vendor/lock.json`
      return {
        ok: false,
        reason,
        finding: makeFinding({
          tool: 'vendor-integrity',
          ruleId: 'vendor-not-pinned',
          title: reason,
          category: 'supply-chain-repos',
          severity: 'high',
          kind: 'file',
          ref: tool,
          evidence: reason
        })
      }
    }
    assertReleaseTagPinned(entry.tag)
    const resolvedPath = baseDir ? join(baseDir, entry.path) : entry.path
    const actual = computeFileOrTreeHash(resolvedPath)
    if (actual !== entry.sha256) {
      const reason = `Vendored tool "${tool}" hash mismatch (expected ${entry.sha256.slice(0, 12)}, got ${actual.slice(0, 12)})`
      return {
        ok: false,
        reason,
        finding: makeFinding({
          tool: 'vendor-integrity',
          ruleId: 'vendor-hash-mismatch',
          title: `Refused to run modified vendored tool: ${tool}`,
          category: 'rootkits-kernel',
          severity: 'high',
          kind: 'file',
          ref: resolvedPath,
          evidence: reason
        })
      }
    }
    return { ok: true, entry }
  }
}
