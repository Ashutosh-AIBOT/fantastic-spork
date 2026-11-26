import { execFile } from 'node:child_process'
import { readdirSync, statSync } from 'node:fs'
import { cpus } from 'node:os'
import { join } from 'node:path'

/** Runs one fixed program (never a shell) and returns stdout, or '' when it is missing, fails or is slow. */
export type Run = (cmd: string, args: string[], ms?: number) => Promise<string>
export const run: Run = (cmd, args, ms = 5000) => new Promise((resolve) => {
  execFile(cmd, args, { timeout: ms, windowsHide: true, maxBuffer: 8_000_000 }, (err, stdout) => resolve(err && !stdout ? '' : String(stdout ?? '')))
})

let last: { idle: number; total: number } | null = null
/** CPU use since the previous call, from Node's own per-core counters (works on every OS); null on the first call. */
export function cpuPctFromCounters(sample = cpus()): number | null {
  let idle = 0; let total = 0
  for (const c of sample) { idle += c.times.idle; total += c.times.user + c.times.nice + c.times.sys + c.times.irq + c.times.idle }
  const prev = last; last = { idle, total }
  if (!prev || total === prev.total) return null
  return Math.max(0, Math.min(100, Math.round((1 - (idle - prev.idle) / (total - prev.total)) * 100)))
}

const SKIP = new Set(['node_modules', '.cache', 'AppData', '$Recycle.Bin', 'Library'])
/** Folders holding a `.git` up to `depth` levels below `root`, with Node only (Windows has no Unix `find`). */
export function findGitRepos(root: string, depth = 4): string[] {
  const found: string[] = []
  const walk = (dir: string, left: number): void => {
    let names: string[]
    try { names = readdirSync(dir) } catch { return }
    if (names.includes('.git')) { found.push(dir); return }
    if (left === 0) return
    for (const n of names) {
      if (SKIP.has(n) || n.startsWith('.')) continue
      const p = join(dir, n)
      try { if (statSync(p).isDirectory()) walk(p, left - 1) } catch { /* not readable */ }
    }
  }
  walk(root, depth)
  return found
}
