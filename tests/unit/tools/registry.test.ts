import { describe, expect, it, vi } from 'vitest'
import { MALWARE_TAXONOMY } from '../../../security-scanner/core/taxonomy'
import { cleanVersion, locate, readToolkit, type DetectEnv } from '../../../security-scanner/tools/detect'
import { TOOLS, installFor, toolById } from '../../../security-scanner/tools/registry'
import type { HostInfo } from '../../../src/shared/laptop-host'

const host = (over: Partial<HostInfo>): HostInfo => ({ os: 'linux', name: 'Arch Linux', version: '', arch: 'x64', distro: 'arch', pkgManagers: ['pacman'], primaryPkgManager: 'pacman', isAdmin: false, initSystem: 'systemd', ...over })
const ARCH = host({})
const UBUNTU = host({ name: 'Ubuntu', distro: 'debian', pkgManagers: ['apt'], primaryPkgManager: 'apt' })
const MAC = host({ os: 'darwin', name: 'macOS 15', distro: undefined, pkgManagers: ['brew'], primaryPkgManager: 'brew', initSystem: 'launchd' })
const WIN = host({ os: 'win32', name: 'Windows 11', distro: undefined, pkgManagers: ['winget', 'scoop'], primaryPkgManager: 'winget', initSystem: 'windows-scm' })

describe('tool registry', () => {
  it('has 60+ tools with unique ids and complete metadata', () => {
    expect(TOOLS.length).toBeGreaterThanOrEqual(60)
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length)
    for (const t of TOOLS) {
      expect(t.platforms.length, t.id).toBeGreaterThan(0)
      expect(t.licence, t.id).toBeTruthy()
      expect(t.homepage, t.id).toBeTruthy()
      expect(Object.keys(t.install).length, `${t.id} has no install route`).toBeGreaterThan(0)
    }
  })

  it('knows every tool the threat taxonomy names, and only real category ids', () => {
    const named = new Set(MALWARE_TAXONOMY.flatMap((c) => [...c.tools]))
    expect([...named].filter((n) => !toolById(n))).toEqual([])
    const ids = new Set(MALWARE_TAXONOMY.map((c) => c.id))
    expect(TOOLS.flatMap((t) => t.categories.filter((c) => !ids.has(c)).map((c) => `${t.id}:${c}`))).toEqual([])
  })

  it('every threat category has a tool on Linux, macOS and Windows', () => {
    for (const os of ['linux', 'darwin', 'win32'] as const) {
      const uncovered = MALWARE_TAXONOMY.filter((c) => !TOOLS.some((t) => t.platforms.includes(os) && t.categories.includes(c.id))).map((c) => c.id)
      expect(uncovered, os).toEqual([])
    }
  })

  it('gives the install command of the computer it runs on', () => {
    const clam = toolById('clamav')!
    expect(installFor(clam, ARCH)).toEqual({ source: 'pacman', command: 'sudo pacman -S --needed clamav' })
    expect(installFor(clam, UBUNTU)).toEqual({ source: 'apt', command: 'sudo apt install clamav' })
    expect(installFor(clam, MAC)).toEqual({ source: 'brew', command: 'brew install clamav' })
    expect(installFor(clam, WIN)).toEqual({ source: 'manual', command: 'https://www.clamav.net/downloads' })
    expect(installFor(toolById('gitleaks')!, WIN)).toEqual({ source: 'scoop', command: 'scoop install gitleaks' })
    expect(installFor(toolById('autoruns')!, WIN)).toEqual({ source: 'winget', command: 'winget install --id Microsoft.Sysinternals.Autoruns -e' })
    expect(installFor(toolById('chkrootkit')!, host({ pkgManagers: ['pacman', 'yay'] }))).toEqual({ source: 'yay', command: 'yay -S --needed chkrootkit' })
    expect(installFor(toolById('guarddog')!, host({ pkgManagers: ['pacman', 'pipx'] }))).toEqual({ source: 'pipx', command: 'pipx install guarddog' })
    expect(installFor(toolById('guarddog')!, WIN)?.command).toBe('%USERPROFILE%\\.cosmic-security\\venv\\Scripts\\pip install guarddog')
    expect(installFor(toolById('rkhunter')!, WIN)).toBeNull()
    expect(installFor(toolById('knockknock')!, MAC)).toEqual({ source: 'brew', command: 'brew install --cask knockknock' })
  })
})

const env = (over: Partial<DetectEnv>): DetectEnv => ({ os: 'linux', exists: () => false, dirs: ['/usr/bin'], version: vi.fn(async () => 'v1.0'), polinrider: () => '/repo/scan-mac-linux.sh', ...over })

describe('finding installed tools', () => {
  it('looks on PATH, with .exe on Windows, and in /Applications for Mac apps', () => {
    expect(locate(toolById('clamav')!, env({ exists: (p) => p === '/usr/bin/clamscan' }))).toBe('/usr/bin/clamscan')
    expect(locate(toolById('defender')!, env({ os: 'win32', dirs: ['C:\\Program Files\\Windows Defender'], exists: (p) => p.endsWith('MpCmdRun.exe') }))).toContain('MpCmdRun.exe')
    expect(locate(toolById('knockknock')!, env({ os: 'darwin', exists: (p) => p === '/Applications/KnockKnock.app' }))).toBe('/Applications/KnockKnock.app')
    expect(locate(toolById('knockknock')!, env({ os: 'darwin' }))).toBeNull()
    expect(locate(toolById('entropy-scanner')!, env({}))).toBe('built in')
  })

  it('reads versions only for allow-listed tools and never on Windows; reports coverage per category', async () => {
    const version = vi.fn(async () => 'ClamAV 1.4.1')
    const r = await readToolkit(ARCH, env({ exists: (p) => ['/usr/bin/clamscan', '/usr/bin/chkrootkit', '/repo/scan-mac-linux.sh'].includes(p), version }), { force: true })
    expect(r.items.find((i) => i.id === 'clamav')).toMatchObject({ installed: true, version: 'ClamAV 1.4.1', install: { command: 'sudo pacman -S --needed clamav' } })
    expect(r.items.find((i) => i.id === 'chkrootkit')).toMatchObject({ installed: true })
    expect(r.items.find((i) => i.id === 'chkrootkit')?.version).toBeUndefined()
    expect(version).toHaveBeenCalledTimes(1)
    expect(version).toHaveBeenCalledWith('/usr/bin/clamscan', ['--version'])
    expect(r.items.find((i) => i.id === 'defender')).toMatchObject({ availableHere: false, installed: false, install: null })
    expect(r.coverage.find((c) => c.category.startsWith('Rootkits'))).toMatchObject({ installed: expect.any(Number), available: expect.any(Number) })
    const winVersion = vi.fn(async () => 'x')
    await readToolkit(WIN, env({ os: 'win32', exists: () => true, version: winVersion }), { force: true })
    expect(winVersion).not.toHaveBeenCalled()
  })

  it('caches for a day unless forced', async () => {
    const version = vi.fn(async () => 'v')
    const e = env({ exists: (p) => p === '/usr/bin/clamscan', version })
    await readToolkit(ARCH, e, { force: true, now: 1000 })
    await readToolkit(ARCH, e, { now: 1000 + 60_000 })
    expect(version).toHaveBeenCalledTimes(1)
    await readToolkit(ARCH, e, { now: 1000 + 25 * 3600_000 })
    expect(version).toHaveBeenCalledTimes(2)
  })
})

describe('version text', () => {
  it('keeps the first line without colour codes', () => {
    expect(cleanVersion('btop version: \x1b[1m1.4.8\x1b[0m\nmore')).toBe('btop version: 1.4.8')
    expect(cleanVersion('')).toBe('')
  })
})
