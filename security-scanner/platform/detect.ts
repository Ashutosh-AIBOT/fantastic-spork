import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { arch as osArch, platform as osPlatform, release } from 'node:os'
import { delimiter, join } from 'node:path'
import type { DistroFamily, HostInfo, HostOs, PkgManager } from '../../src/shared/laptop-host'

/** What detection needs from the machine; tests pass recorded answers. */
export interface DetectDeps {
  platform: string
  arch: string
  kernel: string
  read: (path: string) => string
  /** Runs one fixed program (never a shell); '' when it is missing or fails. */
  run: (cmd: string, args: string[]) => Promise<string>
  exists: (path: string) => boolean
  pathDirs: string[]
  uid: number | null
}

export function realDeps(): DetectDeps {
  return {
    platform: osPlatform(), arch: osArch(), kernel: release(),
    read: (p) => { try { return readFileSync(p, 'utf8') } catch { return '' } },
    run: (cmd, args) => new Promise((resolve) => { execFile(cmd, args, { timeout: 4000, windowsHide: true, maxBuffer: 1_000_000 }, (err, stdout) => resolve(err ? '' : String(stdout))) }),
    exists: existsSync,
    pathDirs: (process.env.PATH ?? '').split(delimiter).filter(Boolean),
    uid: typeof process.getuid === 'function' ? process.getuid() : null
  }
}

/** `/etc/os-release` as key → value (quotes removed). */
export function parseOsRelease(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim())
    if (m) out[m[1]!] = m[2]!.replace(/^["']|["']$/g, '')
  }
  return out
}

export function distroFamily(id: string, idLike: string): DistroFamily {
  const ids = [id, ...idLike.split(/\s+/)].map((s) => s.toLowerCase())
  if (ids.some((i) => ['arch', 'manjaro', 'endeavouros', 'garuda', 'cachyos'].includes(i))) return 'arch'
  if (ids.some((i) => ['debian', 'ubuntu', 'linuxmint', 'pop', 'elementary', 'kali', 'zorin'].includes(i))) return 'debian'
  if (ids.some((i) => ['fedora', 'rhel', 'centos', 'rocky', 'almalinux', 'nobara'].includes(i))) return 'fedora'
  if (ids.some((i) => i.startsWith('opensuse') || i === 'suse' || i === 'sles')) return 'opensuse'
  return 'other'
}

const MANAGERS: readonly PkgManager[] = ['pacman', 'yay', 'paru', 'apt', 'dnf', 'zypper', 'flatpak', 'snap', 'brew', 'winget', 'scoop', 'choco', 'pipx']
const WIN_EXT = ['.exe', '.cmd', '.bat', '.ps1', '']
const EXTRA_DIRS: Record<string, string[]> = { darwin: ['/opt/homebrew/bin', '/usr/local/bin'], linux: ['/usr/bin', '/usr/local/bin'] }

/** Package managers present on PATH (checked by file existence; nothing is run). */
export function findPkgManagers(d: Pick<DetectDeps, 'platform' | 'exists' | 'pathDirs'>): PkgManager[] {
  const dirs = [...d.pathDirs, ...(EXTRA_DIRS[d.platform] ?? [])]
  const exts = d.platform === 'win32' ? WIN_EXT : ['']
  return MANAGERS.filter((m) => dirs.some((dir) => exts.some((e) => d.exists(join(dir, m + e)))))
}

/** Which manager install hints should use: the OS's own first. */
export function primaryManager(os: HostOs, distro: DistroFamily | undefined, found: PkgManager[]): PkgManager | null {
  const order: PkgManager[] = os === 'darwin' ? ['brew']
    : os === 'win32' ? ['winget', 'scoop', 'choco']
      : distro === 'arch' ? ['pacman', 'paru', 'yay'] : distro === 'debian' ? ['apt'] : distro === 'fedora' ? ['dnf'] : distro === 'opensuse' ? ['zypper'] : ['apt', 'dnf', 'pacman', 'zypper']
  return order.find((m) => found.includes(m)) ?? found.find((m) => m !== 'pipx' && m !== 'flatpak' && m !== 'snap') ?? null
}

const asOs = (p: string): HostOs => (p === 'linux' || p === 'darwin' || p === 'win32' ? p : 'other')

/** Works out what computer this is. Every probe is best-effort: a missing tool gives a generic answer, never an error. */
export async function detectHost(d: DetectDeps = realDeps()): Promise<HostInfo> {
  const os = asOs(d.platform)
  const pkgManagers = findPkgManagers(d)
  if (os === 'linux') {
    const rel = parseOsRelease(d.read('/etc/os-release'))
    const distro = distroFamily(rel.ID ?? '', rel.ID_LIKE ?? '')
    const initSystem = d.exists('/run/systemd/system') ? 'systemd' : d.exists('/sbin/openrc') ? 'openrc' : 'unknown'
    return { os, name: rel.PRETTY_NAME || rel.NAME || 'Linux', version: rel.VERSION_ID || d.kernel, arch: d.arch, distro, pkgManagers, primaryPkgManager: primaryManager(os, distro, pkgManagers), isAdmin: d.uid === null ? null : d.uid === 0, initSystem }
  }
  if (os === 'darwin') {
    const [name, version] = await Promise.all([d.run('sw_vers', ['-productName']), d.run('sw_vers', ['-productVersion'])])
    const v = version.trim() || d.kernel
    return { os, name: `${name.trim() || 'macOS'} ${v}`.trim(), version: v, arch: d.arch, pkgManagers, primaryPkgManager: primaryManager(os, undefined, pkgManagers), isAdmin: d.uid === null ? null : d.uid === 0, initSystem: 'launchd' }
  }
  if (os === 'win32') {
    const caption = (await d.run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(Get-CimInstance Win32_OperatingSystem).Caption'])).trim()
    const admin = (await d.run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'])).trim()
    return { os, name: caption.replace(/^Microsoft\s+/, '') || 'Windows', version: d.kernel, arch: d.arch, pkgManagers, primaryPkgManager: primaryManager(os, undefined, pkgManagers), isAdmin: admin === 'True' ? true : admin === 'False' ? false : null, initSystem: 'windows-scm' }
  }
  return { os, name: d.platform, version: d.kernel, arch: d.arch, pkgManagers, primaryPkgManager: primaryManager(os, undefined, pkgManagers), isAdmin: null, initSystem: 'unknown' }
}

let cached: Promise<HostInfo> | null = null
/** The host of this app, detected once per run. */
export function thisHost(): Promise<HostInfo> {
  cached ??= detectHost()
  return cached
}
