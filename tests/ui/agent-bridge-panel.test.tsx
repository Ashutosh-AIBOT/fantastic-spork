// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentBridgePanel } from '../../src/renderer/src/components/smart-ai/AgentBridgePanel'

const project = { id: 'vp-ashutosh-card-profilehome', name: 'Profile Home', cardType: 'smart_ai' } as never

const mockStatus = {
  hermes: { online: true, connected: true, port: 9119, lastSyncedAt: '2026-11-24T16:00:00.000Z' },
  openclaw: { online: true, connected: false, port: 18789, lastSyncedAt: null },
  syncedItems: { goal: true, stages: 5, bio: true, checkins: 3, ways: 8 },
  mcp: { openclawRegistered: false, hermesRegistered: false, scriptPath: '/test/cosmic-card-mcp.mjs' }
}

const agentBridgeStatus = vi.fn(async () => ({ ok: true, value: mockStatus }))
const agentBridgeSet = vi.fn(async (agent: string, connected: boolean) => ({
  ok: true,
  value: { ...mockStatus, [agent]: { ...mockStatus[agent as 'hermes' | 'openclaw'], connected } }
}))
const agentBridgeSync = vi.fn(async () => ({ ok: true, value: mockStatus }))
const agentBridgeMcpRegister = vi.fn(async () => ({ ok: true, value: mockStatus }))

beforeEach(() => {
  ;(window as any).api = {
    collections: {
      agentBridgeStatus,
      agentBridgeSet,
      agentBridgeSync,
      agentBridgeMcpRegister
    }
  }
  agentBridgeStatus.mockClear()
  agentBridgeSet.mockClear()
  agentBridgeSync.mockClear()
  agentBridgeMcpRegister.mockClear()
})

afterEach(cleanup)

describe('AgentBridgePanel', () => {
  it('renders Hermes as connected and OpenClaw as available', async () => {
    render(<AgentBridgePanel project={project} />)
    await act(async () => undefined)

    expect(screen.getByTestId('agent-bridge-panel')).toBeTruthy()
    expect(screen.getByTestId('bridge-hermes-card').textContent).toContain('● Connected')
    expect(screen.getByTestId('bridge-openclaw-card').textContent).toContain('○ Available (:18789)')
    expect(screen.getByText('Disconnect')).toBeTruthy()
    expect(screen.getByText('Connect to OpenClaw')).toBeTruthy()
  })

  it('clicking Connect to OpenClaw invokes agentBridgeSet with openclaw and true', async () => {
    render(<AgentBridgePanel project={project} />)
    await act(async () => undefined)

    const connectBtn = screen.getByText('Connect to OpenClaw')
    fireEvent.click(connectBtn)
    await act(async () => undefined)

    expect(agentBridgeSet).toHaveBeenCalledWith('openclaw', true, 'vp-person-ashutosh')
  })

  it('clicking Sync Profile invokes agentBridgeSync', async () => {
    render(<AgentBridgePanel project={project} />)
    await act(async () => undefined)

    const syncBtn = screen.getByText('Sync Profile')
    fireEvent.click(syncBtn)
    await act(async () => undefined)

    expect(agentBridgeSync).toHaveBeenCalledWith('vp-person-ashutosh')
  })

  it('clicking Register in OpenClaw invokes agentBridgeMcpRegister', async () => {
    render(<AgentBridgePanel project={project} />)
    await act(async () => undefined)

    const regBtn = screen.getByText('Register in OpenClaw')
    fireEvent.click(regBtn)
    await act(async () => undefined)

    expect(agentBridgeMcpRegister).toHaveBeenCalledWith('openclaw', 'vp-person-ashutosh')
  })
})
