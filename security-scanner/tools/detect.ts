import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'
import type { HostInfo } from '../../src/shared/laptop-host'
import type { ToolkitItem, ToolkitReport } from '../../src/shared/toolkit'
import { resolvePolinriderScript } from '../core/runner'
import { MALWARE_TAXONOMY } from '../core/taxonomy'
import { TOOLS, installFor, type ToolDef, type ToolPlatform } from './registry'

/**
 * Only these tools are ever run, and only with these exact arguments, to read their version. An unknown flag can make
 * some tools start a scan (chkrootkit) or open a licence dialog (Sysinternals), so everything else shows no version.
 */
const VERSION_ARGS: Record<string, string[]> = {
  clamav: ['--version'], yara: ['--version'], rkhunter: ['--version'], lynis: ['--version'], 'osv-scanner': ['--version'], gitleaks: ['version'],
  trivy: ['--version'], semgrep: ['--version'], guarddog: ['--version'], 'docker ps': ['--version'], file: ['--version'], osquery: ['--version'],
  syft: ['version'], grype: ['version'], zizmor: ['--version'], actionlint: ['-version'], smartctl: ['--version'], btop: ['--version']
}

/** First line of a version banner, without terminal colour codes. */
export const cleanVersion = (text: string): string => text.replace(/\x1b\[[0-9;]*m/g, '').trim().split('\n')[0]!.trim().slice(0, 80)

export interface DetectEnv {
  os: HostInfo['os']
  exists: (p: string) => boolean
  dirs: string[]
  /** Reads the first line of `<path> <args>` output; '' on any problem. */
  version: (path: string, args: string[]) => Promise<string>
  polinrider: () => string
}

export function realEnv(os: HostInfo['os']): DetectEnv {
  const home = homedir()
  const extra = os === 'win32'
    ? [join(home, '.cosmic-security', 'venv', 'Scripts'), 'C:\\Program Files\\Windows Defender', join(home, 'scoop', 'shims')]
    : [join(home, '.cosmic-security', 'venv', 'bin'), join(home, '.local', 'bin'), '/usr/sbin', '/sbin', '/usr/local/bin', '/opt/homebrew/bin']
  return {
    os, exists: existsSync,
    dirs: [...(process.env.PATH ?? '').split(delimiter).filter(Boolean), ...extra],
    version: (path, args) => new Promise((resolve) => { execFile(path, args, { timeout: 2000, windowsHide: true, maxBuffer: 200_000 }, (err, out, errOut) => resolve(err && !out ? '' : cleanVersion(`${out || errOut}`))) }),
    polinrider: resolvePolinriderScript
  }
}

/** Where `t` is on this computer, or null. Built-in tools (no program) count as present. */
export function locate(t: ToolDef, env: DetectEnv): string | null {
  if (t.id === 'scan-mac-linux.sh') { const p = env.polinrider(); return env.exists(p) ? p : null }
  if (t.app) { const p = join('/Applications', t.app); return env.os === 'darwin' && env.exists(p) ? p : null }
  if (t.bin === null) return 'built in'
  const names = env.os === 'win32' ? [t.winBin ?? `${t.bin}.exe`, `${t.bin}.cmd`] : [t.bin]
  for (const dir of env.dirs) for (const n of names) { const p = join(dir, n); if (env.exists(p)) return p }
  return null
}

let cache: { key: string; at: number; report: ToolkitReport } | null = null
const DAY = 24 * 60 * 60 * 1000

/** Every tool for this computer: present or not, version, and the exact install command. Cached for a day. */
export async function readToolkit(host: HostInfo, env: DetectEnv = realEnv(host.os), opts: { force?: boolean; now?: number } = {}): Promise<ToolkitReport> {
  const now = opts.now ?? Date.now()
  const key = `${host.os}:${host.primaryPkgManager}`
  if (!opts.force && cache && cache.key === key && now - cache.at < DAY) return cache.report
  const items: ToolkitItem[] = await Promise.all(TOOLS.map(async (t): Promise<ToolkitItem> => {
    const availableHere = host.os !== 'other' && t.platforms.includes(host.os as ToolPlatform)
    const path = availableHere ? locate(t, env) : null
    const args = VERSION_ARGS[t.id]
    const version = path && args && path !== 'built in' && host.os !== 'win32' ? await env.version(path, args) : ''
    return {
      id: t.id, name: t.name, purpose: t.purpose, tier: t.tier, categories: t.categories, availableHere, installed: Boolean(path),
      ...(path ? { path } : {}), ...(version ? { version } : {}), install: installFor(t, host), sendsData: t.sendsData, licence: t.licence, homepage: t.homepage
    }
  }))
  const coverage = MALWARE_TAXONOMY.map((c) => {
    const mine = items.filter((i) => i.availableHere && i.categories.includes(c.id))
    return { category: c.title, installed: mine.filter((i) => i.installed).length, available: mine.length }
  })
  const report: ToolkitReport = { host, at: now, items, coverage }
  cache = { key, at: now, report }
  return report
}
