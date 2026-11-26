import { dirname } from 'node:path'
import type { HostInfo } from '../../src/shared/laptop-host'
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
import { installFor, toolById } from '../tools/registry'
import { governor, type GovernorBudget } from './governor'

export type L2SubStep = 'process' | 'rootkit' | 'network' | 'logs' | 'repo'

export interface ProcessSnapshot {
  pid: number
  ppid: number
  comm: string
  exePath: string
  deletedExe?: boolean
}

export interface SocketSnapshot {
  proto: 'tcp' | 'udp'
  localAddr: string
  remoteIp: string
  remotePort: number
  pid?: number
  processName?: string
}

export interface L2ScanOptions {
  targetPath?: string
  steps?: readonly L2SubStep[]
  allowlistDir?: string
  host?: HostInfo
  hasRootApproval?: boolean
  readProcesses?: () => Promise<ProcessSnapshot[]> | ProcessSnapshot[]
  readSockets?: () => Promise<SocketSnapshot[]> | SocketSnapshot[]
  iocIps?: ReadonlySet<string>
  isInstalled?: (toolId: string) => boolean
  execTool?: (toolId: string, args: string[]) => Promise<string>
  /** OS packs (macOS login items, Windows autostarts …) add their findings to a step. */
  extraFindings?: (step: L2SubStep) => Promise<Finding[]>
}

export interface L2SkippedStep {
  step: L2SubStep
  tool?: string
  reason: string
}

export interface L2ScanResult {
  report: MalwareScanReport
  stepsRun: L2SubStep[]
  skipped: L2SkippedStep[]
  budgetUsed: GovernorBudget
}

const ALL_STEPS: readonly L2SubStep[] = ['process', 'rootkit', 'network', 'logs', 'repo']

export async function runL2TargetedScan(opts: L2ScanOptions = {}): Promise<L2ScanResult> {
  return governor.runHeavy('l2', async (ctx) => {
    const started = Date.now()
    const steps = opts.steps && opts.steps.length > 0 ? opts.steps : ALL_STEPS
    const findings: Finding[] = []
    const stepsRun: L2SubStep[] = []
    const skipped: L2SkippedStep[] = []
    const toolsRun: string[] = []

    const checkMissingTool = (step: L2SubStep, toolId: string): boolean => {
      if (opts.isInstalled?.(toolId)) return true
      const def = toolById(toolId)
      const cmd = def && opts.host ? installFor(def, opts.host)?.command : null
      skipped.push({ step, tool: toolId, reason: `not installed: ${cmd ?? `install ${toolId}`}` })
      return false
    }

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]!
      await ctx.waitIfPaused(`l2:${step}`, Math.round(((i + 1) / steps.length) * 90))
      stepsRun.push(step)
      if (opts.extraFindings) findings.push(...(await opts.extraFindings(step).catch(() => [])))

      if (step === 'process') {
        const procs = opts.readProcesses ? await opts.readProcesses() : []
        toolsRun.push('process-inspector')
        for (const p of procs) {
          if (p.deletedExe || p.exePath.includes('(deleted)')) {
            findings.push(
              makeFinding({
                tool: 'process-inspector',
                ruleId: 'process-deleted-exe',
                title: `Process running from deleted executable: ${p.comm} (PID ${p.pid})`,
                category: 'fileless-memory',
                severity: 'high',
                kind: 'process',
                ref: `${p.pid}:${p.exePath}`,
                evidence: `ppid=${p.ppid} exe=${p.exePath}`
              })
            )
          }
        }
        if (!opts.hasRootApproval) {
          skipped.push({ step: 'process', tool: 'yara-proc-mem', reason: 'requires root approval to inspect process memory' })
        }
      } else if (step === 'rootkit') {
        for (const toolId of ['rkhunter', 'chkrootkit']) {
          if (!checkMissingTool('rootkit', toolId)) continue
          toolsRun.push(toolId)
          if (opts.execTool) {
            const out = await opts.execTool(toolId, toolId === 'rkhunter' ? ['--sk', '--rwo'] : [])
            const adapter = ADAPTERS[toolId]
            if (adapter) findings.push(...adapter(out).findings)
          }
        }
      } else if (step === 'network') {
        const sockets = opts.readSockets ? await opts.readSockets() : []
        toolsRun.push('socket-ioc-check')
        const iocIps = opts.iocIps ?? new Set<string>()
        for (const s of sockets) {
          if (s.remoteIp && iocIps.has(s.remoteIp)) {
            findings.push(
              makeFinding({
                tool: 'socket-ioc-check',
                ruleId: 'socket-ioc-ip',
                title: `Active socket to listed IOC IP ${s.remoteIp}:${s.remotePort}`,
                category: 'network-c2-exfil',
                severity: 'high',
                kind: 'socket',
                ref: `${s.proto}://${s.remoteIp}:${s.remotePort}`,
                evidence: `pid=${s.pid ?? '?'} proc=${s.processName ?? 'unknown'}`
              })
            )
          }
        }
      } else if (step === 'logs') {
        if (!opts.execTool || !opts.isInstalled?.('sigma')) {
          skipped.push({ step: 'logs', tool: 'sigma', reason: 'not installed: sigma / journald ruleset not configured' })
        } else {
          toolsRun.push('sigma')
          await opts.execTool('sigma', ['--last-7d'])
        }
      } else if (step === 'repo') {
        if (!opts.targetPath) {
          skipped.push({ step: 'repo', reason: 'no targetPath provided for git history scan' })
        } else {
          for (const toolId of ['scan-mac-linux.sh', 'gitleaks']) {
            if (!checkMissingTool('repo', toolId)) continue
            toolsRun.push(toolId)
            if (opts.execTool) {
              const args = toolId === 'gitleaks' ? ['detect', '--source', opts.targetPath, '--log-opts=--all'] : [opts.targetPath]
              const out = await opts.execTool(toolId, args)
              const adapter = ADAPTERS[toolId]
              if (adapter) findings.push(...adapter(out).findings)
            }
          }
        }
      }
    }

    const merged = mergeFindings(findings)
    const allowStore = opts.allowlistDir ? new AllowlistStore(dirname(opts.allowlistDir) === '.' ? opts.allowlistDir : opts.allowlistDir) : null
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

    ctx.reportProgress('done', 100)
    return {
      report: {
        at: started,
        mode: 'targeted',
        durationMs: Date.now() - started,
        exitCode: counts.high > 0 || counts.critical > 0 ? 1 : 0,
        memAvailableMiB: null,
        clamavRan: false,
        iocFileUsed: null,
        suppressedAllowlistCount: suppressedCount,
        findings: malwareFindings,
        counts,
        toolsRun
      },
      stepsRun,
      skipped,
      budgetUsed: ctx.budget
    }
  })
}
