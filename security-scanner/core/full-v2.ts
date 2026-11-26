import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import type { HostInfo } from '../../src/shared/laptop-host'
import type { MalwareFinding, MalwareScanReport } from '../../src/shared/laptop'
import {
  ADAPTERS,
  AllowlistStore,
  applyAllowlist,
  mergeFindings,
  toMalwareFinding,
  type Finding
} from '../findings'
import { installFor, toolById } from '../tools/registry'
import { governor, type GovernorBudget } from './governor'

export type FullLayerId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7'

export interface FullLayerSpec {
  id: FullLayerId
  name: string
  weight: number
  toolId: string
}

export const FULL_LAYERS: ReadonlyArray<FullLayerSpec> = [
  { id: 'L1', name: 'PolinRider Full', weight: 15, toolId: 'scan-mac-linux.sh' },
  { id: 'L2', name: 'ClamAV Whole Disk', weight: 20, toolId: 'clamav' },
  { id: 'L3', name: 'YARA-Forge Extended', weight: 15, toolId: 'yara' },
  { id: 'L4', name: 'Package Integrity', weight: 15, toolId: 'pacman -Qkk' },
  { id: 'L5', name: 'Firmware & Boot Posture', weight: 15, toolId: 'firmware-posture' },
  { id: 'L6', name: 'Git History & Supply Chain', weight: 10, toolId: 'gitleaks' },
  { id: 'L7', name: 'Lynis Hardening Audit', weight: 10, toolId: 'lynis' }
]

export interface CoverageReport {
  filesOnDisk: number
  filesScannedPerEngine: Record<string, number>
  unreadableDirs: Array<{ dir: string; count: number }>
  skippedSteps: Array<{ layer: FullLayerId; toolId: string; reason: string }>
  feedAgeDays: number | null
  layersRan: FullLayerId[]
}

export interface ConfidenceResult {
  score: number
  cappedAt40: boolean
  summary: string
  notChecked: string[]
  raiseSuggestions: string[]
}

export interface FullScanCheckpoint {
  runId: string
  completedSteps: FullLayerId[]
  findings: Finding[]
  enginesRan: string[]
  skippedSteps: Array<{ layer: FullLayerId; toolId: string; reason: string }>
  filesScannedPerEngine: Record<string, number>
  /** Set when every layer ran; such a checkpoint is never resumed. */
  finishedAt?: number
}

export interface FullScanV2Options {
  checkpointPath?: string
  allowlistDir?: string
  host?: HostInfo
  filesOnDisk?: number
  unreadableDirs?: Array<{ dir: string; count: number }>
  feedAgeDays?: number | null
  hasRootApproval?: boolean
  isInstalled?: (toolId: string) => boolean
  execLayer?: (layer: FullLayerSpec) => Promise<{ stdout: string; filesScanned?: number; passed?: boolean }>
  pauseBeforeLayer?: FullLayerId
}

export interface FullScanV2Result {
  report: MalwareScanReport
  coverage: CoverageReport
  confidence: ConfidenceResult
  pausedAtLayer: FullLayerId | null
  budgetUsed: GovernorBudget
}

export function computeConfidenceScore(input: {
  layersRan: ReadonlyArray<FullLayerId>
  passedByLayer?: Partial<Record<FullLayerId, boolean>>
  feedAgeDays: number | null
  openHighOrCriticalCount: number
  enginesCount: number
  skippedSteps: ReadonlyArray<{ layer: FullLayerId; toolId: string; reason: string }>
}): ConfidenceResult {
  const ranSet = new Set(input.layersRan)
  const freshness =
    input.feedAgeDays === null ? 0.85 : input.feedAgeDays <= 2 ? 1 : input.feedAgeDays <= 7 ? 0.85 : 0.6

  let rawScore = 0
  const notChecked: string[] = []
  const raiseSuggestions: string[] = []

  for (const spec of FULL_LAYERS) {
    if (!ranSet.has(spec.id)) {
      notChecked.push(`${spec.id} (${spec.name})`)
      const skip = input.skippedSteps.find((s) => s.layer === spec.id)
      raiseSuggestions.push(
        skip ? `Enable ${spec.id} (${spec.name}): ${skip.reason}` : `Run ${spec.id} (${spec.name}) (+${spec.weight} pts)`
      )
      continue
    }
    const passed = input.passedByLayer?.[spec.id] !== false ? 1 : 0.5
    rawScore += spec.weight * 1 * passed * freshness
  }

  let score = Math.round(rawScore)
  const cappedAt40 = input.openHighOrCriticalCount > 0 && score > 40
  if (cappedAt40) {
    score = 40
    raiseSuggestions.unshift('Resolve open HIGH/CRITICAL findings to lift the 40/100 cap')
  }

  const notCheckedText = notChecked.length > 0 ? notChecked.join(', ') : 'none'
  const summary =
    input.openHighOrCriticalCount > 0
      ? `${input.openHighOrCriticalCount} open high/critical finding(s) across ${input.enginesCount} engines; confidence ${score}/100; not checked: ${notCheckedText}`
      : `no known malware found by ${input.enginesCount} engines; confidence ${score}/100; not checked: ${notCheckedText}`

  return { score, cappedAt40, summary, notChecked, raiseSuggestions }
}

function loadCheckpoint(path?: string): FullScanCheckpoint | null {
  if (!path || !existsSync(path)) return null
  try {
    const cp = JSON.parse(readFileSync(path, 'utf8')) as FullScanCheckpoint
    // A finished run is history, not something to resume: the next weekly run starts fresh.
    return cp.finishedAt ? null : cp
  } catch {
    return null
  }
}

function saveCheckpoint(path: string | undefined, cp: FullScanCheckpoint): void {
  if (!path) return
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  atomicWriteFileSync(path, JSON.stringify(cp, null, 2), { mode: 0o600 })
}

export async function runFullWeeklyScanV2(opts: FullScanV2Options = {}): Promise<FullScanV2Result> {
  return governor.runHeavy('full', async (ctx) => {
    const started = Date.now()
    const cp: FullScanCheckpoint = loadCheckpoint(opts.checkpointPath) ?? {
      runId: `full-${started}`,
      completedSteps: [],
      findings: [],
      enginesRan: [],
      skippedSteps: [],
      filesScannedPerEngine: {}
    }

    const passedByLayer: Partial<Record<FullLayerId, boolean>> = {}
    let pausedAtLayer: FullLayerId | null = null

    for (let i = 0; i < FULL_LAYERS.length; i++) {
      const layer = FULL_LAYERS[i]!
      if (cp.completedSteps.includes(layer.id)) continue

      if (opts.pauseBeforeLayer === layer.id) {
        pausedAtLayer = layer.id
        saveCheckpoint(opts.checkpointPath, cp)
        break
      }

      await ctx.waitIfPaused(`full:${layer.id}`, Math.round(((i + 1) / FULL_LAYERS.length) * 90))
      const installed = opts.isInstalled ? opts.isInstalled(layer.toolId) : false

      if (!installed) {
        const def = toolById(layer.toolId)
        const cmd = def && opts.host ? installFor(def, opts.host)?.command : null
        cp.skippedSteps.push({
          layer: layer.id,
          toolId: layer.toolId,
          reason: `not installed: ${cmd ?? `install ${layer.toolId}`}`
        })
        cp.completedSteps.push(layer.id)
        saveCheckpoint(opts.checkpointPath, cp)
        continue
      }

      cp.enginesRan.push(layer.toolId)
      if (opts.execLayer) {
        const out = await opts.execLayer(layer)
        passedByLayer[layer.id] = out.passed !== false
        if (typeof out.filesScanned === 'number') {
          cp.filesScannedPerEngine[layer.toolId] = out.filesScanned
        }
        const adapter = ADAPTERS[layer.toolId]
        if (adapter && out.stdout) {
          cp.findings.push(...adapter(out.stdout).findings)
        }
      }
      cp.completedSteps.push(layer.id)
      saveCheckpoint(opts.checkpointPath, cp)
    }

    if (pausedAtLayer === null) saveCheckpoint(opts.checkpointPath, { ...cp, finishedAt: Date.now() })

    const merged = mergeFindings(cp.findings)
    const allowStore = opts.allowlistDir ? new AllowlistStore(opts.allowlistDir) : null
    const withAllow = allowStore ? applyAllowlist(merged, allowStore.list()) : merged
    const kept = withAllow.filter((f) => f.status !== 'allowlisted')
    const suppressedCount = withAllow.length - kept.length
    const malwareFindings: MalwareFinding[] = kept.map(toMalwareFinding)

    const counts = { critical: 0, high: 0, check: 0, login: 0, info: 0 }
    for (const f of malwareFindings) {
      if (f.level === 'CRITICAL') counts.critical++
      else if (f.level === 'HIGH') counts.high++
      else if (f.level === 'CHECK') counts.check++
      else if (f.level === 'LOGIN') counts.login++
      else counts.info++
    }

    const layersRan = FULL_LAYERS.filter((l) => cp.enginesRan.includes(l.toolId)).map((l) => l.id)
    const confidence = computeConfidenceScore({
      layersRan,
      passedByLayer,
      feedAgeDays: opts.feedAgeDays ?? 0,
      openHighOrCriticalCount: counts.high + counts.critical,
      enginesCount: cp.enginesRan.length,
      skippedSteps: cp.skippedSteps
    })

    const coverage: CoverageReport = {
      filesOnDisk: opts.filesOnDisk ?? 0,
      filesScannedPerEngine: cp.filesScannedPerEngine,
      unreadableDirs: opts.unreadableDirs ?? [],
      skippedSteps: cp.skippedSteps,
      feedAgeDays: opts.feedAgeDays ?? null,
      layersRan
    }

    return {
      report: {
        at: started,
        mode: 'full',
        durationMs: Date.now() - started,
        exitCode: counts.high > 0 || counts.critical > 0 ? 1 : 0,
        memAvailableMiB: null,
        clamavRan: cp.enginesRan.includes('clamav'),
        iocFileUsed: null,
        suppressedAllowlistCount: suppressedCount,
        findings: malwareFindings,
        counts,
        toolsRun: cp.enginesRan
      },
      coverage,
      confidence,
      pausedAtLayer,
      budgetUsed: ctx.budget
    }
  })
}
