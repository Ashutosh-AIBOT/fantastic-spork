// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToolkitPage } from '../../src/renderer/src/components/smart-ai/person/ToolkitPage'
import type { ToolkitItem, ToolkitReport } from '../../src/shared/toolkit'

const item = (over: Partial<ToolkitItem>): ToolkitItem => ({ id: 'x', name: 'X', purpose: 'does x', tier: 'optional', categories: [], availableHere: true, installed: false, install: null, sendsData: false, licence: 'MIT', homepage: 'https://x', ...over })
const report: ToolkitReport = {
  at: 1,
  host: { os: 'linux', name: 'EndeavourOS', version: '', arch: 'x64', distro: 'arch', pkgManagers: ['pacman'], primaryPkgManager: 'pacman', isAdmin: false, initSystem: 'systemd' },
  items: [
    item({ id: 'lynis', name: 'Lynis', tier: 'core', installed: true, version: '3.1.7' }),
    item({ id: 'clamav', name: 'ClamAV', tier: 'recommended', install: { source: 'pacman', command: 'sudo pacman -S --needed clamav' } }),
    item({ id: 'osv-scanner', name: 'OSV-Scanner', tier: 'core', installed: true, sendsData: 'package names to OSV.dev' }),
    item({ id: 'defender', name: 'Defender', tier: 'core', availableHere: false })
  ],
  coverage: [{ category: 'Rootkits & Kernel/Binary Tampering', installed: 0, available: 3 }]
}
let toolkit: ReturnType<typeof vi.fn>
const writeText = vi.fn(async () => undefined)
beforeEach(() => {
  toolkit = vi.fn(async () => ({ ok: true, value: report }))
  ;(window as unknown as { api: unknown }).api = { collections: { laptopToolkit: toolkit } }
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})
afterEach(cleanup)

describe('My Computer → Toolkit', () => {
  it('shows this computer, installed vs missing per tier, data warnings, and hides tools for other OSes', async () => {
    render(<ToolkitPage />)
    await act(async () => undefined)
    expect(screen.getByTestId('toolkit-summary').textContent).toBe('EndeavourOS · 2 of 3 tools installed · commands use pacman')
    expect(screen.getByTestId('toolkit-core').textContent).toContain('3.1.7')
    expect(screen.getByTestId('toolkit-missing').textContent).toContain('ClamAV')
    expect(screen.getByTestId('sends-osv-scanner').textContent).toContain('OSV.dev')
    expect(screen.queryByTestId('tool-defender')).toBeNull()
    expect(screen.getByTestId('toolkit-coverage').textContent).toContain('Rootkits & Kernel/Binary Tampering: 0/3')
  })

  it('copies the install command (it never installs anything itself) and can re-check', async () => {
    render(<ToolkitPage />)
    await act(async () => undefined)
    await act(async () => { fireEvent.click(screen.getByTestId('copy-clamav')) })
    expect(writeText).toHaveBeenCalledWith('sudo pacman -S --needed clamav')
    await act(async () => { fireEvent.click(screen.getByText('Check again')) })
    expect(toolkit.mock.calls.map((c) => c[0])).toEqual([false, true])
  })
})
