// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ComputerOverviewPage } from '../../src/renderer/src/components/smart-ai/person/ComputerOverviewPage'

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const health = { at: 1, host: 'box', uptimeSec: 7200, cores: 8, load: [0.5, 0.4, 0.3], cpuPct: 12, memTotal: 16e9, memUsed: 8e9, swapTotal: 0, swapUsed: 0, disks: [{ mount: '/', used: 9e10, size: 1e11, pct: 90 }, { mount: '/boot', used: 1, size: 100, pct: 1 }], temps: [], battery: null, gpu: null, top: [], ports: [], failed: [], containers: [], tools: [], notes: [{ level: 'bad', text: 'Disk / is 90% full.' }] }
const morning = { date: '2026-11-26', miniScan: { counts: { critical: 0, high: 2 } }, syncSummary: { totalRepos: 5, syncedCount: 4 }, requiresUserApproval: true }

beforeEach(() => {
  ;(window as unknown as { api: unknown }).api = {
    collections: {
      laptopStatus: vi.fn(async () => ok({ health, agents: [], host: { os: 'linux', name: 'EndeavourOS', version: '', arch: 'x64', distro: 'arch', pkgManagers: ['pacman'], primaryPkgManager: 'pacman', isAdmin: false, initSystem: 'systemd' } })),
      laptopMorningReport: vi.fn(async () => ok(morning)),
      cardControlApprovals: vi.fn(async () => ok({ pending: [{ id: 'a' }, { id: 'b' }], history: [] })),
      protectionList: vi.fn(async () => ok([{}, {}, {}])),
      trashList: vi.fn(async () => ok([{}]))
    }
  }
})
afterEach(cleanup)

describe('My Computer → Overview', () => {
  it('shows live health, the last morning scan, and what waits for the person, each opening its page', async () => {
    const go = vi.fn()
    render(<ComputerOverviewPage go={go} />)
    await act(async () => undefined)
    expect(screen.getByTestId('computer-overview-page').textContent).toContain('EndeavourOS (x64) · box · up 2 h · 8 cores · installs with pacman')
    expect(screen.getByTestId('ov-cpu').textContent).toContain('12%')
    expect(screen.getByTestId('ov-mem').textContent).toContain('50%')
    expect(screen.getByTestId('ov-disk').textContent).toContain('90%')
    expect(screen.getByTestId('ov-threats').textContent).toContain('2 high/critical')
    expect(screen.getByTestId('ov-threats').textContent).toContain('4/5 repos synced')
    expect(screen.getByTestId('ov-approvals').textContent).toContain('2')
    expect(screen.getByTestId('ov-protected').textContent).toContain('1 item(s) in the trash')
    expect(screen.getByTestId('ov-notes').textContent).toContain('Disk / is 90% full.')
    expect(screen.getByTestId('ov-morning-approval')).toBeTruthy()
    fireEvent.click(screen.getByTestId('ov-approvals'))
    fireEvent.click(screen.getByTestId('ov-disk'))
    expect(go.mock.calls.map((c) => c[0])).toEqual(['agent-approvals', 'computer-storage'])
  })

  it('says the morning scan has not run yet when there is no report', async () => {
    ;(window as unknown as { api: { collections: Record<string, unknown> } }).api.collections.laptopMorningReport = vi.fn(async () => ok(null))
    render(<ComputerOverviewPage go={vi.fn()} />)
    await act(async () => undefined)
    expect(screen.getByTestId('ov-threats').textContent).toContain('not run')
  })
})
