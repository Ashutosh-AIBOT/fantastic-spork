import { execFile } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, statfsSync, writeFileSync } from 'node:fs'
import { safeDeleter } from '../cleanup/safe-delete'
import { homedir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import type { DockerSandboxItem, DockerSandboxRunRequest, MalwareScanReport } from '../../src/shared/laptop'
import { buildNiceIoniceCommand, runMalwareScan, runWithHeavyJobMutex } from '../core/runner'

const execFileAsync = promisify(execFile)

export const DEFAULT_QUARANTINE_ROOT = join(homedir(), '.cosmic-security', 'quarantine')
export const DEFAULT_WORKSPACE_ROOT = join(homedir(), 'Desktop', 'Creator-Workshop')
export const LOW_DISK_THRESHOLD_MIB = 2048

export interface SandboxExecResult {
  exitCode: number
  stdout: string
  stderr: string
}

export interface SandboxOptions {
  quarantineRoot?: string
  workspaceRoot?: string
  getFreeDiskMiB?: (dir: string) => number | null
  execFn?: (bin: string, args: string[], timeoutMs: number) => Promise<SandboxExecResult>
  scanFn?: (targetPath: string) => Promise<MalwareScanReport>
}

export function validateRepoUrl(rawUrl: string): { ok: true; url: string; repoName: string } | { ok: false; error: string } {
  const url = rawUrl.trim()
  const httpsMatch = url.match(/^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/)
  const sshMatch = url.match(/^git@github\.com:([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/)
  const match = httpsMatch ?? sshMatch
  if (!match) {
    return { ok: false, error: 'Only valid GitHub repo URLs (https://github.com/<owner>/<repo>) are allowed.' }
  }
  const repoName = match[2]!.replace(/[^A-Za-z0-9_.-]/g, '_')
  if (!repoName || repoName === '.' || repoName === '..') {
    return { ok: false, error: 'Invalid repository name.' }
  }
  return { ok: true, url, repoName }
}

export function checkDiskFreeMiB(dir: string): number | null {
  try {
    mkdirSync(dir, { recursive: true })
    const st = statfsSync(dir)
    return Math.round((Number(st.bavail) * Number(st.bsize)) / (1024 * 1024))
  } catch {
    return null
  }
}

export function buildHardenedDockerArgs(
  quarantinePath: string,
  command: string[] = ['ls', '-la'],
  image = 'node:22-alpine'
): string[] {
  return [
    'run', '--rm',
    '--network', 'none',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges:true',
    '--read-only',
    '--tmpfs', '/tmp:rw,noexec,nosuid,size=128m',
    '--memory=1536m',
    '--memory-swap=1536m',
    '--cpus=2.0',
    '--pids-limit=128',
    '--user', '1000:1000',
    '-v', `${quarantinePath}:/workspace:ro`,
    '-w', '/workspace',
    image,
    ...command
  ]
}

export async function resolveSandboxImage(
  execFn: (bin: string, args: string[], timeoutMs: number) => Promise<SandboxExecResult>
): Promise<string> {
  const candidates = ['node:22-alpine', 'alpine:latest', 'busybox:latest']
  for (const img of candidates) {
    const res = await execFn('docker', ['image', 'inspect', img], 5_000)
    if (res.exitCode === 0) return img
  }
  throw new Error('No cached sandbox image found (checked node:22-alpine, alpine:latest, busybox:latest). Pull one before running offline sandbox.')
}

async function defaultExec(bin: string, args: string[], timeoutMs: number): Promise<SandboxExecResult> {
  const cmd = buildNiceIoniceCommand(bin, args)
  try {
    const res = await execFileAsync(cmd.bin, cmd.args, { timeout: timeoutMs, maxBuffer: 4_000_000 })
    return { exitCode: 0, stdout: res.stdout, stderr: res.stderr }
  } catch (e) {
    const err = e as { code?: number; stdout?: string; stderr?: string; message?: string }
    return {
      exitCode: typeof err.code === 'number' ? err.code : 1,
      stdout: typeof err.stdout === 'string' ? err.stdout : '',
      stderr: typeof err.stderr === 'string' ? err.stderr : (err.message ?? '')
    }
  }
}

function indexFile(quarantineRoot: string): string {
  return join(quarantineRoot, 'sandbox-index.json')
}

function readIndex(quarantineRoot: string): DockerSandboxItem[] {
  const f = indexFile(quarantineRoot)
  if (!existsSync(f)) return []
  try {
    return JSON.parse(readFileSync(f, 'utf8')) as DockerSandboxItem[]
  } catch {
    return []
  }
}

function writeIndex(quarantineRoot: string, items: DockerSandboxItem[]): void {
  mkdirSync(quarantineRoot, { recursive: true })
  writeFileSync(indexFile(quarantineRoot), JSON.stringify(items, null, 2), 'utf8')
}

export function listSandboxItems(quarantineRoot = DEFAULT_QUARANTINE_ROOT): DockerSandboxItem[] {
  return readIndex(quarantineRoot).filter((i) => i.status !== 'discarded')
}

export async function runDockerSandbox(
  req: DockerSandboxRunRequest,
  opts: SandboxOptions = {}
): Promise<DockerSandboxItem> {
  const validated = validateRepoUrl(req.repoUrl)
  if (!validated.ok) throw new Error(validated.error)

  const quarantineRoot = opts.quarantineRoot ?? DEFAULT_QUARANTINE_ROOT
  const getFree = opts.getFreeDiskMiB ?? checkDiskFreeMiB
  const execFn = opts.execFn ?? defaultExec
  const scanFn = opts.scanFn ?? ((p: string) => runMalwareScan({ mode: 'mini', targetPath: p }))

  return runWithHeavyJobMutex(async () => {
    mkdirSync(quarantineRoot, { recursive: true })
    const diskFreeMiB = getFree(quarantineRoot)
    const lowDiskWarning = diskFreeMiB !== null && diskFreeMiB < LOW_DISK_THRESHOLD_MIB

    const id = `${validated.repoName}-${Date.now()}`
    const quarantinePath = resolve(quarantineRoot, id)
    if (!quarantinePath.startsWith(resolve(quarantineRoot) + sep)) {
      throw new Error('Unsafe quarantine path rejected')
    }

    const cloneRes = await execFn('git', ['clone', '--depth=1', validated.url, quarantinePath], 120_000)
    if (cloneRes.exitCode !== 0) {
      throw new Error(`git clone failed: ${cloneRes.stderr || 'unknown error'}`)
    }

    try {
      const miniScan = await scanFn(quarantinePath)
      const hasHighOrCrit = miniScan.counts.critical > 0 || miniScan.counts.high > 0

      let sandboxRan = false
      let sandboxExitCode: number | null = null
      let sandboxOutput = ''
      let status: DockerSandboxItem['status'] = 'quarantined'

      if (hasHighOrCrit) {
        status = 'blocked'
        sandboxOutput = `Blocked before Docker start: Mini scan found ${miniScan.counts.critical} CRITICAL, ${miniScan.counts.high} HIGH.`
      } else {
        const image = await resolveSandboxImage(execFn)
        const dockerArgs = buildHardenedDockerArgs(quarantinePath, req.command?.length ? req.command : ['ls', '-la'], image)
        const runRes = await execFn('docker', dockerArgs, 120_000)
        sandboxRan = true
        sandboxExitCode = runRes.exitCode
        sandboxOutput = [runRes.stdout, runRes.stderr].filter(Boolean).join('\n').slice(0, 4000)
        status = runRes.exitCode === 0 ? 'passed' : 'blocked'
      }

      const item: DockerSandboxItem = {
        id,
        repoName: validated.repoName,
        repoUrl: validated.url,
        quarantinePath,
        clonedAt: Date.now(),
        diskFreeMiB,
        lowDiskWarning,
        miniScan,
        sandboxRan,
        sandboxExitCode,
        sandboxOutput,
        status
      }
      const items = readIndex(quarantineRoot)
      items.unshift(item)
      writeIndex(quarantineRoot, items.slice(0, 50))
      return item
    } catch (err) {
      if (existsSync(quarantinePath)) safeDeleter().removeOwned(quarantinePath, quarantineRoot)
      throw err
    }
  })
}

export function promoteSandboxItem(
  id: string,
  approved: boolean,
  opts: Pick<SandboxOptions, 'quarantineRoot' | 'workspaceRoot'> = {}
): DockerSandboxItem {
  if (!approved) {
    throw new Error('Explicit user approval is required before promoting a quarantined repo to the host workspace.')
  }
  const quarantineRoot = opts.quarantineRoot ?? DEFAULT_QUARANTINE_ROOT
  const workspaceRoot = opts.workspaceRoot ?? DEFAULT_WORKSPACE_ROOT
  const items = readIndex(quarantineRoot)
  const item = items.find((i) => i.id === id)
  if (!item) throw new Error(`Sandbox item not found: ${id}`)
  if (item.status !== 'passed') {
    throw new Error(`Cannot promote item with status "${item.status}". Only passed sandbox items may be promoted.`)
  }

  mkdirSync(workspaceRoot, { recursive: true })
  const dest = resolve(workspaceRoot, basename(item.repoName))
  if (!dest.startsWith(resolve(workspaceRoot) + sep)) {
    throw new Error('Unsafe destination path rejected')
  }
  if (existsSync(dest)) {
    throw new Error(`Destination already exists in workspace: ${dest}`)
  }

  cpSync(item.quarantinePath, dest, { recursive: true })
  item.status = 'promoted'
  item.promotedPath = dest
  writeIndex(quarantineRoot, items)
  return item
}

export function discardSandboxItem(
  id: string,
  quarantineRoot = DEFAULT_QUARANTINE_ROOT
): { ok: true; id: string } {
  const items = readIndex(quarantineRoot)
  const item = items.find((i) => i.id === id)
  if (item) {
    const absQuarantine = resolve(quarantineRoot)
    const absItem = resolve(item.quarantinePath)
    if (absItem.startsWith(absQuarantine + sep) && existsSync(absItem)) {
      safeDeleter().removeOwned(absItem, absQuarantine)
    }
    item.status = 'discarded'
    writeIndex(quarantineRoot, items)
  }
  return { ok: true, id }
}
