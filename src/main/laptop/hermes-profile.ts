import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { out } from './health'
import { extractHermesCosmicMcpEntries, mergeHermesMcpEntries } from './mcp-config-register'

const SYNC_FILES = ['.env', 'auth.json'] as const
const ACP_CACHE_TTL_MS = 30_000

const cachedAcpByHome = new Map<string, { checkedAt: number; ready: boolean }>()

/** Isolated user-space HERMES_HOME so Cosmic never collides with a masked system unit. */
export const cosmicHermesHome = (home = homedir()): string => join(home, '.hermes', 'profiles', 'cosmic')

/** Base ~/.hermes directory holding user credentials and main config. */
export const baseHermesHome = (home = homedir()): string => join(home, '.hermes')

/** Environment with HERMES_HOME pinned to the shared ~/.hermes/profiles/cosmic profile. */
export function hermesEnv(baseEnv: NodeJS.ProcessEnv = process.env, home = homedir()): NodeJS.ProcessEnv {
  return { ...baseEnv, HERMES_HOME: cosmicHermesHome(home) }
}

function shouldCopyNewer(src: string, dest: string): boolean {
  if (!existsSync(dest)) return true
  try { return statSync(src).mtimeMs > statSync(dest).mtimeMs } catch { return false }
}

/** Ensures `gateway.standalone: true` is set so Hermes never routes the cosmic profile back to a masked default unit. */
export function ensureStandaloneGateway(yamlText: string): string {
  const lines = yamlText ? yamlText.split(/\r?\n/) : []
  if (lines.length && lines[lines.length - 1] === '') lines.pop()
  const gwIdx = lines.findIndex((l) => /^gateway:\s*(?:#.*)?$/.test(l))
  if (gwIdx < 0) {
    return `${[...lines, ...(lines.length ? [''] : []), 'gateway:', '  standalone: true'].join('\n')}\n`
  }
  const topRe = /^[A-Za-z0-9_.-]+:/
  let gwEnd = lines.length
  for (let i = gwIdx + 1; i < lines.length; i++) {
    if (topRe.test(lines[i]!)) { gwEnd = i; break }
  }
  for (let i = gwIdx + 1; i < gwEnd; i++) {
    const m = /^(\s+)standalone:\s*(.*)$/.exec(lines[i]!)
    if (m) {
      if (m[2]!.trim().startsWith('true')) return `${lines.join('\n')}\n`
      const out = [...lines]
      out[i] = `${m[1]}standalone: true`
      return `${out.join('\n')}\n`
    }
  }
  const out = [...lines.slice(0, gwIdx + 1), '  standalone: true', ...lines.slice(gwIdx + 1)]
  return `${out.join('\n')}\n`
}

/** Ensures ~/.hermes/profiles/cosmic exists and syncs config.yaml/.env/auth.json from ~/.hermes when present. */
export function ensureCosmicHermesProfile(home = homedir()): string {
  const baseDir = baseHermesHome(home)
  const profileDir = cosmicHermesHome(home)
  mkdirSync(profileDir, { recursive: true, mode: 0o700 })

  for (const name of SYNC_FILES) {
    const src = join(baseDir, name)
    const dest = join(profileDir, name)
    if (existsSync(src) && shouldCopyNewer(src, dest)) {
      atomicWriteFileSync(dest, readFileSync(src, 'utf8'), { mode: 0o600 })
    }
  }

  const srcCfg = join(baseDir, 'config.yaml')
  const destCfg = join(profileDir, 'config.yaml')
  if (existsSync(srcCfg)) {
    if (!existsSync(destCfg)) {
      atomicWriteFileSync(destCfg, ensureStandaloneGateway(readFileSync(srcCfg, 'utf8')), { mode: 0o600 })
    } else if (shouldCopyNewer(srcCfg, destCfg)) {
      const existingCosmic = extractHermesCosmicMcpEntries(readFileSync(destCfg, 'utf8'))
      const baseText = readFileSync(srcCfg, 'utf8')
      const merged = existingCosmic.length > 0 ? mergeHermesMcpEntries(baseText, existingCosmic) : baseText
      atomicWriteFileSync(destCfg, ensureStandaloneGateway(merged), { mode: 0o600 })
    } else {
      const cur = readFileSync(destCfg, 'utf8')
      const next = ensureStandaloneGateway(cur)
      if (next !== cur) atomicWriteFileSync(destCfg, next, { mode: 0o600 })
    }
  } else if (!existsSync(destCfg)) {
    atomicWriteFileSync(destCfg, ensureStandaloneGateway(''), { mode: 0o600 })
  }
  return profileDir
}

function isPidAlive(pid: unknown): boolean {
  if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0) return false
  try { process.kill(pid, 0); return true } catch (e) { return (e as NodeJS.ErrnoException)?.code !== 'ESRCH' }
}

/** Checks gateway.lock / gateway_state.json for a live gateway PID in the Cosmic profile or base ~/.hermes. */
export function isHermesGatewayRunning(home = homedir()): boolean {
  for (const dir of [cosmicHermesHome(home), baseHermesHome(home)]) {
    for (const file of ['gateway.lock', 'gateway_state.json']) {
      const p = join(dir, file)
      if (!existsSync(p)) continue
      try {
        const parsed = JSON.parse(readFileSync(p, 'utf8')) as { pid?: unknown; gateway_state?: unknown }
        if (parsed.gateway_state === 'stopped') continue
        if (isPidAlive(parsed.pid)) return true
      } catch { /* ignore */ }
    }
  }
  return false
}

export interface HermesHealthProbe {
  online: boolean
  port9119: boolean
  gatewayRunning: boolean
  acpReady: boolean
}

/** Probes Hermes health via port 9119, live gateway PID/lock, and cached `hermes acp --check`. */
export async function probeHermesHealth(
  ports?: ReadonlySet<number>,
  opts: { home?: string; force?: boolean; checkAcp?: () => Promise<boolean> } = {}
): Promise<HermesHealthProbe> {
  const home = opts.home ?? homedir()
  const port9119 = ports ? ports.has(9119) : false
  const gatewayRunning = isHermesGatewayRunning(home)

  let acpReady = false
  const now = Date.now()
  const cached = cachedAcpByHome.get(home)
  if (!opts.force && cached && now - cached.checkedAt < ACP_CACHE_TTL_MS) {
    acpReady = cached.ready
  } else if (opts.checkAcp) {
    acpReady = await opts.checkAcp().catch(() => false)
    cachedAcpByHome.set(home, { checkedAt: now, ready: acpReady })
  } else if (port9119 || gatewayRunning) {
    acpReady = true
  } else {
    const res = await out('hermes', ['acp', '--check'], 5000, hermesEnv(process.env, home))
    acpReady = /Hermes ACP check OK/i.test(res)
    cachedAcpByHome.set(home, { checkedAt: now, ready: acpReady })
  }

  return { online: port9119 || gatewayRunning || acpReady, port9119, gatewayRunning, acpReady }
}

export function resetHermesProbeCache(): void {
  cachedAcpByHome.clear()
}
