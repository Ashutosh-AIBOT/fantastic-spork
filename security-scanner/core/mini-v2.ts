import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, watch, type FSWatcher } from 'node:fs'
import { dirname, join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import type { MalwareFinding, MalwareScanReport } from '../../src/shared/laptop'
import {
  ADAPTERS,
  AllowlistStore,
  applyAllowlist,
  makeFinding,
  mergeFindings,
  toMalwareFinding,
  type Finding
} from '../findings'
import type { HostInfo } from '../../src/shared/laptop-host'
import { toolById, installFor } from '../tools/registry'
import { BaselineStore, collectDefaultBaselineEntries } from './baselines'
import { governor, type GovernorBudget } from './governor'

export interface FileStatEntry {
  size: number
  mtimeMs: number
  ino: number
}

export type StatBaselineMap = Record<string, FileStatEntry>

export class StatBaselineStore {
  constructor(private readonly filePath: string) {}

  load(): StatBaselineMap {
    if (!existsSync(this.filePath)) return {}
    try {
      return JSON.parse(readFileSync(this.filePath, 'utf8')) as StatBaselineMap
    } catch {
      return {}
    }
  }

  save(map: StatBaselineMap): void {
    mkdirSync(dirname(this.filePath), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.filePath, JSON.stringify(map), { mode: 0o600 })
  }
}

export function collectChangedFiles(
  rootDir: string,
  prev: StatBaselineMap
): { totalFiles: number; changedFiles: string[]; nextStats: StatBaselineMap } {
  const nextStats: StatBaselineMap = {}
  const changedFiles: string[] = []
  let totalFiles = 0

  const walk = (dir: string): void => {
    let entries: string[]
    try {
      entries = readdirSync(dir)
    } catch {
      return
    }
    for (const name of entries) {
      if (name === 'node_modules' || name === '.git') continue
      const full = join(dir, name)
      let st: ReturnType<typeof statSync>
      try {
        st = statSync(full)
      } catch {
        continue
      }
      if (st.isDirectory()) {
        walk(full)
      } else if (st.isFile()) {
        totalFiles++
        const cur: FileStatEntry = { size: st.size, mtimeMs: st.mtimeMs, ino: st.ino }
        nextStats[full] = cur
        const old = prev[full]
        if (!old || old.size !== cur.size || old.mtimeMs !== cur.mtimeMs || old.ino !== cur.ino) {
          changedFiles.push(full)
        }
      }
    }
  }

  if (existsSync(rootDir)) walk(rootDir)
  return { totalFiles, changedFiles, nextStats }
}

export function scanWorkspaceTrojans(files: readonly string[]): Finding[] {
  const findings: Finding[] = []
  for (const file of files) {
    if (file.endsWith('.vscode/tasks.json') || file.endsWith('tasks.json')) {
      try {
        const text = readFileSync(file, 'utf8')
        if (/"runOn"\s*:\s*"folderOpen"/i.test(text)) {
          findings.push(
            makeFinding({
              tool: 'workspace-trojan',
              ruleId: 'vscode-folder-open-task',
              title: 'VS Code tasks.json executes automatically on folderOpen',
              category: 'supply-chain-repos',
              severity: 'high',
              kind: 'file',
              ref: file,
              evidence: 'runOptions.runOn = folderOpen'
            })
          )
        }
      } catch { /* ignore unreadable */ }
    }
  }
  return findings
}

export interface MiniScanV2Options {
  targetDir: string
  statDbPath: string
  allowlistPath?: string
  baselinePath?: string
  host?: HostInfo
  isInstalled?: (bin: string) => boolean
  execTool?: (toolId: string, targetDir: string, changedFiles: readonly string[]) => Promise<string>
  quarantineOnHigh?: boolean
}

export interface MiniScanV2Result {
  report: MalwareScanReport
  totalFiles: number
  changedFilesCount: number
  skippedTools: Array<{ toolId: string; reason: string }>
  quarantinedMarkerPath: string | null
  budgetUsed: GovernorBudget
}

export async function runMiniScanV2(opts: MiniScanV2Options): Promise<MiniScanV2Result> {
  return governor.runHeavy('mini', async (ctx) => {
    const started = Date.now()
    ctx.reportProgress('incremental-diff', 10)
    const statStore = new StatBaselineStore(opts.statDbPath)
    const prevStats = statStore.load()
    const { totalFiles, changedFiles, nextStats } = collectChangedFiles(opts.targetDir, prevStats)

    const rawFindings: Finding[] = []
    const toolsRun: string[] = ['workspace-trojan', 'baseline-drift']
    const skippedTools: Array<{ toolId: string; reason: string }> = []

    if (changedFiles.length > 0) {
      rawFindings.push(...scanWorkspaceTrojans(changedFiles))

      const externalTools = ['scan-mac-linux.sh', 'osv-scanner', 'guarddog', 'clamav', 'yara']
      for (const toolId of externalTools) {
        await ctx.waitIfPaused(`tool:${toolId}`, 40)
        const def = toolById(toolId)
        const installed = opts.isInstalled ? opts.isInstalled(toolId) : false
        if (!installed) {
          const cmd = def && opts.host ? installFor(def, opts.host)?.command : null
          skippedTools.push({
            toolId,
            reason: `not installed: ${cmd ?? `install ${toolId}`}`
          })
          continue
        }
        toolsRun.push(toolId)
        if (opts.execTool) {
          const out = await opts.execTool(toolId, opts.targetDir, changedFiles)
          const adapter = ADAPTERS[toolId]
          if (adapter) rawFindings.push(...adapter(out).findings)
        }
      }
    }

    if (opts.baselinePath) {
      const bStore = new BaselineStore(opts.baselinePath)
      const driftRes = bStore.evaluate(collectDefaultBaselineEntries(opts.targetDir))
      rawFindings.push(...driftRes.findings)
    }

    const merged = mergeFindings(rawFindings)
    const allowStore = opts.allowlistPath ? new AllowlistStore(dirname(opts.allowlistPath)) : null
    const withAllow = allowStore ? applyAllowlist(merged, allowStore.list()) : merged
    const kept = withAllow.filter((f) => f.status !== 'allowlisted')
    const suppressedCount = withAllow.length - kept.length
    const malwareFindings: MalwareFinding[] = kept.map(toMalwareFinding)

    statStore.save(nextStats)

    let quarantinedMarkerPath: string | null = null
    if (opts.quarantineOnHigh !== false && malwareFindings.some((f) => f.level === 'HIGH' || f.level === 'CRITICAL')) {
      quarantinedMarkerPath = join(opts.targetDir, '.cosmic-quarantine')
      atomicWriteFileSync(
        quarantinedMarkerPath,
        JSON.stringify({ at: new Date().toISOString(), reason: 'Mini scan HIGH/CRITICAL finding', count: malwareFindings.length }, null, 2)
      )
    }

    const counts = { critical: 0, high: 0, check: 0, login: 0, info: 0 }
    for (const f of malwareFindings) {
      if (f.level === 'CRITICAL') counts.critical++
      else if (f.level === 'HIGH') counts.high++
      else if (f.level === 'CHECK') counts.check++
      else if (f.level === 'LOGIN') counts.login++
      else counts.info++
    }

    ctx.reportProgress('done', 100)
    return {
      report: {
        at: started,
        mode: 'mini',
        durationMs: Date.now() - started,
        exitCode: counts.high > 0 || counts.critical > 0 ? 1 : 0,
        memAvailableMiB: null,
        clamavRan: toolsRun.includes('clamav'),
        iocFileUsed: null,
        suppressedAllowlistCount: suppressedCount,
        findings: malwareFindings,
        counts,
        toolsRun
      },
      totalFiles,
      changedFilesCount: changedFiles.length,
      skippedTools,
      quarantinedMarkerPath,
      budgetUsed: ctx.budget
    }
  })
}

/** Debounced directory watcher that triggers Mini Scan v2 on newly cloned repos or downloaded executables/archives. */
export class MiniWatchTrigger {
  private readonly watchers: FSWatcher[] = []
  private readonly timers = new Map<string, NodeJS.Timeout>()

  constructor(
    private readonly dirs: readonly string[],
    private readonly onTrigger: (targetDir: string) => Promise<void> | void,
    private readonly debounceMs = 30_000
  ) {}

  start(): void {
    for (const dir of this.dirs) {
      if (!existsSync(dir)) continue
      const w = watch(dir, { persistent: false }, (_ev, filename) => {
        if (!filename) return
        this.schedule(join(dir, String(filename)))
      })
      this.watchers.push(w)
    }
  }

  schedule(targetPath: string): void {
    const prev = this.timers.get(targetPath)
    if (prev) clearTimeout(prev)
    const t = setTimeout(() => {
      this.timers.delete(targetPath)
      void this.onTrigger(targetPath)
    }, this.debounceMs)
    this.timers.set(targetPath, t)
  }

  stop(): void {
    for (const t of this.timers.values()) clearTimeout(t)
    this.timers.clear()
    for (const w of this.watchers) w.close()
    this.watchers.length = 0
  }
}
