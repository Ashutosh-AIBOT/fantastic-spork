import type { HostInfo, PkgManager } from '../../src/shared/laptop-host'
import { DEV_TOOLS } from './registry-dev'
import { MALWARE_TOOLS } from './registry-malware'
import { SYSTEM_TOOLS } from './registry-system'
import type { InstallSource, ToolDef, ToolPlatform } from './types'

export type { ToolDef, ToolPlatform, ToolTier } from './types'

/** Every tool the card knows, in display order. */
export const TOOLS: readonly ToolDef[] = [...MALWARE_TOOLS, ...DEV_TOOLS, ...SYSTEM_TOOLS]
const BY_ID = new Map(TOOLS.map((t) => [t.id, t]))
export const toolById = (id: string): ToolDef | undefined => BY_ID.get(id)

const NATIVE: readonly PkgManager[] = ['pacman', 'paru', 'yay', 'apt', 'dnf', 'zypper', 'brew', 'winget', 'scoop', 'choco']

/** The command for one source; `sudo` only where that manager needs it. */
export function commandFor(source: InstallSource, pkg: string, os: HostInfo['os']): string {
  switch (source) {
    case 'pacman': return `sudo pacman -S --needed ${pkg}`
    case 'yay': case 'paru': return `${source} -S --needed ${pkg}`
    case 'apt': return `sudo apt install ${pkg}`
    case 'dnf': return `sudo dnf install ${pkg}`
    case 'zypper': return `sudo zypper install ${pkg}`
    case 'brew': return `brew install ${pkg}`
    case 'winget': return `winget install --id ${pkg} -e`
    case 'scoop': return `scoop install ${pkg}`
    case 'choco': return `choco install ${pkg}`
    case 'pipx': return `pipx install ${pkg}`
    case 'venv': return os === 'win32' ? `%USERPROFILE%\\.cosmic-security\\venv\\Scripts\\pip install ${pkg}` : `~/.cosmic-security/venv/bin/pip install ${pkg}`
    case 'flatpak': return `flatpak install ${pkg}`
    case 'snap': return `sudo snap install ${pkg}`
    case 'manual': return pkg
  }
}

/**
 * How to get `t` on this computer: the OS's own package manager first, then another one that is present,
 * then pipx / the Cosmic venv for Python tools, then the manual link. Null when the tool does not run on this OS.
 */
export function installFor(t: ToolDef, host: HostInfo): { source: InstallSource; command: string } | null {
  if (host.os === 'other' || !t.platforms.includes(host.os as ToolPlatform)) return null
  const pick = (s: InstallSource): { source: InstallSource; command: string } | null => (t.install[s] ? { source: s, command: commandFor(s, t.install[s]!, host.os) } : null)
  const order: InstallSource[] = [
    ...(host.primaryPkgManager ? [host.primaryPkgManager] : []),
    ...host.pkgManagers.filter((m) => NATIVE.includes(m) && m !== host.primaryPkgManager)
  ]
  for (const s of order) { const c = pick(s); if (c) return c }
  if (host.pkgManagers.includes('pipx')) { const c = pick('pipx'); if (c) return c }
  return pick('venv') ?? pick('pipx') ?? pick('manual') ?? { source: 'manual', command: t.homepage }
}
