/** Which computer this is, found automatically (no setup): OS, distro, package managers, admin rights, power. */

export type HostOs = 'linux' | 'darwin' | 'win32' | 'other'
export type DistroFamily = 'arch' | 'debian' | 'fedora' | 'opensuse' | 'other'
export type PkgManager = 'pacman' | 'yay' | 'paru' | 'apt' | 'dnf' | 'zypper' | 'flatpak' | 'snap' | 'brew' | 'winget' | 'scoop' | 'choco' | 'pipx'

export interface HostInfo {
  os: HostOs
  /** Human name, e.g. "Arch Linux", "Ubuntu 24.04", "macOS 15.1", "Windows 11 Pro". */
  name: string
  version: string
  arch: string
  /** Linux only. */
  distro?: DistroFamily
  pkgManagers: PkgManager[]
  /** The package manager install hints should use first (null when none was found). */
  primaryPkgManager: PkgManager | null
  isAdmin: boolean | null
  initSystem: 'systemd' | 'openrc' | 'launchd' | 'windows-scm' | 'unknown'
}
