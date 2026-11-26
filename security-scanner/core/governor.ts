import { AsyncLocalStorage } from 'node:async_hooks'
import { constants, cpus } from 'node:os'

export type GovernorMode = 'mini' | 'l2' | 'full' | 'sync' | 'cleanup'

export interface GovernorBudget {
  maxCores: number
  maxRamMiB: number
  ramFloorMiB: number
}

export interface SystemReadings {
  memAvailableMiB: number | null
  onBattery: boolean
  batteryPct: number | null
  fullscreenActive: boolean
  cpuTempC: number | null
}

export interface GovernorProgressEvent {
  jobId: string
  mode: GovernorMode
  step: string
  pct: number
  etaMs: number | null
  pausedReason: string | null
}

export interface GovernorJobContext {
  readonly jobId: string
  readonly mode: GovernorMode
  readonly budget: GovernorBudget
  reportProgress: (step: string, pct: number, etaMs?: number | null) => void
  waitIfPaused: (step: string, pct?: number) => Promise<void>
}

export interface ResourceGovernorOptions {
  readSystem?: () => Promise<SystemReadings> | SystemReadings
  pollIntervalMs?: number
  cpuCount?: number
  maxLightConcurrency?: number
}

const DEFAULT_READINGS: SystemReadings = {
  memAvailableMiB: 4096,
  onBattery: false,
  batteryPct: 100,
  fullscreenActive: false,
  cpuTempC: 50
}

export function budgetForMode(mode: GovernorMode, cpuCount = cpus().length): GovernorBudget {
  const safeCpus = Math.max(1, cpuCount)
  if (mode === 'mini' || mode === 'sync' || mode === 'cleanup') {
    return { maxCores: 1, maxRamMiB: 1024, ramFloorMiB: 512 }
  }
  if (mode === 'l2') {
    return { maxCores: Math.min(2, safeCpus), maxRamMiB: 2048, ramFloorMiB: 768 }
  }
  return { maxCores: Math.max(1, Math.floor(safeCpus / 2)), maxRamMiB: 4096, ramFloorMiB: 1843 }
}

export function buildLowPriorityCommand(
  cmd: string,
  args: string[],
  platform: NodeJS.Platform = process.platform
): { bin: string; args: string[]; priority?: number } {
  if (platform === 'darwin') {
    return { bin: 'taskpolicy', args: ['-b', cmd, ...args] }
  }
  if (platform === 'win32') {
    return { bin: cmd, args: [...args], priority: constants.priority.PRIORITY_BELOW_NORMAL }
  }
  return { bin: 'nice', args: ['-n', '19', 'ionice', '-c', '3', cmd, ...args] }
}

export function evaluatePauseReason(readings: SystemReadings, userPaused: boolean): string | null {
  if (userPaused) return 'Paused by user'
  if (readings.memAvailableMiB !== null && readings.memAvailableMiB < 512) {
    return `Low RAM (${readings.memAvailableMiB} MiB < 512 MiB)`
  }
  if (readings.onBattery && readings.batteryPct !== null && readings.batteryPct < 40) {
    return `Battery low (${readings.batteryPct}% < 40%)`
  }
  if (readings.fullscreenActive) return 'Fullscreen app or game active'
  if (readings.cpuTempC !== null && readings.cpuTempC > 90) {
    return `CPU temperature high (${readings.cpuTempC}°C > 90°C)`
  }
  return null
}

/**
 * Coordinates all heavy jobs (scans, syncs, cleanups) on a single reentrant heavy lane
 * plus a bounded light lane for T0 reads, enforcing OS priority, RAM/battery/temp/fullscreen pauses,
 * and streaming progress events.
 */
export class ResourceGovernor {
  private heavyTail: Promise<unknown> = Promise.resolve()
  private readonly heavyCtx = new AsyncLocalStorage<boolean>()
  private lightActive = 0
  private readonly lightQueue: Array<() => void> = []
  private userPaused = false
  private jobSeq = 0
  private readonly listeners = new Set<(ev: GovernorProgressEvent) => void>()

  constructor(private readonly opts: ResourceGovernorOptions = {}) {}

  pause(): void {
    this.userPaused = true
  }

  resume(): void {
    this.userPaused = false
  }

  isPaused(): boolean {
    return this.userPaused
  }

  onProgress(listener: (ev: GovernorProgressEvent) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit(ev: GovernorProgressEvent): void {
    for (const l of this.listeners) {
      try {
        l(ev)
      } catch {
        /* ignore listener errors */
      }
    }
  }

  async currentPauseReason(): Promise<string | null> {
    const readings = this.opts.readSystem ? await this.opts.readSystem() : DEFAULT_READINGS
    return evaluatePauseReason(readings, this.userPaused)
  }

  runHeavy<T>(
    mode: GovernorMode,
    fn: (ctx: GovernorJobContext) => Promise<T>
  ): Promise<T> {
    const jobId = `job-${++this.jobSeq}`
    const budget = budgetForMode(mode, this.opts.cpuCount)
    const pollMs = Math.max(5, this.opts.pollIntervalMs ?? 250)

    const ctx: GovernorJobContext = {
      jobId,
      mode,
      budget,
      reportProgress: (step, pct, etaMs = null) => {
        this.emit({ jobId, mode, step, pct, etaMs, pausedReason: null })
      },
      waitIfPaused: async (step, pct = 0) => {
        let reason = await this.currentPauseReason()
        while (reason !== null) {
          this.emit({ jobId, mode, step, pct, etaMs: null, pausedReason: reason })
          await new Promise<void>((r) => setTimeout(r, pollMs))
          reason = await this.currentPauseReason()
        }
      }
    }

    if (this.heavyCtx.getStore()) {
      return fn(ctx)
    }

    const execute = (): Promise<T> =>
      this.heavyCtx.run(true, async () => {
        await ctx.waitIfPaused('starting', 0)
        return fn(ctx)
      })

    const next = this.heavyTail.then(execute, execute)
    this.heavyTail = next.catch(() => undefined)
    return next
  }

  async runLight<T>(fn: () => Promise<T>): Promise<T> {
    const maxLight = Math.max(1, this.opts.maxLightConcurrency ?? 4)
    if (this.lightActive >= maxLight) {
      await new Promise<void>((resolve) => this.lightQueue.push(resolve))
    }
    this.lightActive++
    try {
      return await fn()
    } finally {
      this.lightActive--
      const next = this.lightQueue.shift()
      next?.()
    }
  }
}

export const governor = new ResourceGovernor()
