import { describe, expect, it } from 'vitest'
import { detectHost, distroFamily, findPkgManagers, parseOsRelease, primaryManager, type DetectDeps } from '../../../security-scanner/platform/detect'

const OS_RELEASE: Record<string, string> = {
  arch: 'NAME="Arch Linux"\nPRETTY_NAME="Arch Linux"\nID=arch\nBUILD_ID=rolling\n',
  ubuntu: 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nID=ubuntu\nID_LIKE=debian\n',
  fedora: 'NAME="Fedora Linux"\nVERSION_ID=41\nID=fedora\nPRETTY_NAME="Fedora Linux 41 (Workstation Edition)"\n',
  tumbleweed: 'NAME="openSUSE Tumbleweed"\nID="opensuse-tumbleweed"\nID_LIKE="opensuse suse"\nPRETTY_NAME="openSUSE Tumbleweed"\n',
  mint: 'NAME="Linux Mint"\nID=linuxmint\nID_LIKE="ubuntu debian"\nPRETTY_NAME="Linux Mint 22"\nVERSION_ID="22"\n'
}

const deps = (over: Partial<DetectDeps> & { files?: string[]; answers?: Record<string, string> }): DetectDeps => ({
  platform: 'linux', arch: 'x64', kernel: '6.12.1', uid: 1000, pathDirs: ['/usr/bin'],
  read: () => '', run: async (cmd, args) => over.answers?.[`${cmd} ${args.join(' ')}`] ?? '',
  exists: (p) => (over.files ?? []).includes(p),
  ...over
})

describe('which computer is this', () => {
  it('reads /etc/os-release and groups distros into families', () => {
    expect(parseOsRelease(OS_RELEASE.ubuntu)).toMatchObject({ ID: 'ubuntu', ID_LIKE: 'debian', VERSION_ID: '24.04' })
    expect(distroFamily('arch', '')).toBe('arch')
    expect(distroFamily('ubuntu', 'debian')).toBe('debian')
    expect(distroFamily('linuxmint', 'ubuntu debian')).toBe('debian')
    expect(distroFamily('fedora', '')).toBe('fedora')
    expect(distroFamily('opensuse-tumbleweed', 'opensuse suse')).toBe('opensuse')
    expect(distroFamily('nixos', '')).toBe('other')
  })

  it.each([
    ['arch', ['/usr/bin/pacman', '/usr/bin/paru', '/usr/bin/flatpak'], 'Arch Linux', 'arch', 'pacman'],
    ['ubuntu', ['/usr/bin/apt', '/usr/bin/snap'], 'Ubuntu 24.04.1 LTS', 'debian', 'apt'],
    ['fedora', ['/usr/bin/dnf'], 'Fedora Linux 41 (Workstation Edition)', 'fedora', 'dnf'],
    ['tumbleweed', ['/usr/bin/zypper'], 'openSUSE Tumbleweed', 'opensuse', 'zypper'],
    ['mint', ['/usr/bin/apt'], 'Linux Mint 22', 'debian', 'apt']
  ])('detects %s with its own package manager first', async (key, files, name, distro, primary) => {
    const h = await detectHost(deps({ read: (p) => (p === '/etc/os-release' ? OS_RELEASE[key]! : ''), files: [...files, '/run/systemd/system'] }))
    expect(h).toMatchObject({ os: 'linux', name, distro, primaryPkgManager: primary, isAdmin: false, initSystem: 'systemd' })
  })

  it('detects macOS and Homebrew in /opt/homebrew', async () => {
    const h = await detectHost(deps({ platform: 'darwin', arch: 'arm64', pathDirs: ['/usr/bin'], files: ['/opt/homebrew/bin/brew'], answers: { 'sw_vers -productName': 'macOS\n', 'sw_vers -productVersion': '15.1\n' } }))
    expect(h).toMatchObject({ os: 'darwin', name: 'macOS 15.1', version: '15.1', arch: 'arm64', pkgManagers: ['brew'], primaryPkgManager: 'brew', initSystem: 'launchd' })
  })

  it('detects Windows, its edition, admin rights and winget (with .exe)', async () => {
    const h = await detectHost(deps({
      platform: 'win32', uid: null, pathDirs: ['C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps'],
      files: ['C:\\Users\\u\\AppData\\Local\\Microsoft\\WindowsApps/winget.exe'],
      answers: {
        'powershell.exe -NoProfile -NonInteractive -Command (Get-CimInstance Win32_OperatingSystem).Caption': 'Microsoft Windows 11 Pro\r\n',
        'powershell.exe -NoProfile -NonInteractive -Command ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)': 'False\r\n'
      }
    }))
    expect(h).toMatchObject({ os: 'win32', name: 'Windows 11 Pro', isAdmin: false, primaryPkgManager: 'winget', initSystem: 'windows-scm' })
  })

  it('falls back gracefully when nothing can be read', async () => {
    const h = await detectHost(deps({ files: [] }))
    expect(h).toMatchObject({ os: 'linux', name: 'Linux', version: '6.12.1', pkgManagers: [], primaryPkgManager: null, initSystem: 'unknown' })
  })

  it('picks a sensible manager when the distro is unknown, never a sandboxed one', () => {
    expect(primaryManager('linux', 'other', ['flatpak', 'dnf'])).toBe('dnf')
    expect(primaryManager('linux', 'other', ['flatpak', 'snap'])).toBeNull()
    expect(findPkgManagers({ platform: 'linux', pathDirs: [], exists: (p) => p === '/usr/local/bin/pipx' })).toEqual(['pipx'])
  })
})
