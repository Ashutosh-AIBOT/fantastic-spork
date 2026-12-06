// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentBridgePanel } from '../../src/renderer/src/components/smart-ai/AgentBridgePanel'
import { CardMcpPage } from '../../src/renderer/src/components/smart-ai/card-common/CardMcpPage'

const mockStatus = {
  hermes: { online: true, connected: true, port: 9119, lastSyncedAt: null },
  openclaw: { online: true, connected: false, port: 18789, lastSyncedAt: null },
  syncedItems: { goal: true, stages: 5, bio: true, checkins: 0, ways: 8 },
  mcp: { openclawRegistered: false, hermesRegistered: false, opencodeRegistered: false, scriptPath: '/test/cosmic-card-mcp.mjs' }
}

const agentBridgeStatus = vi.fn(async () => ({ ok: true, value: mockStatus }))
const agentBridgeMcpRegister = vi.fn(async () => ({ ok: true, value: mockStatus }))
const mcpCardStatus = vi.fn(async () => ({
  ok: true,
  value: {
    cardId: 'proj-free-1',
    tokenPresent: false,
    tools: [],
    connect: { claude: '', agy: '', hermes: '', openclaw: '' },
    agencyEngine: { connect: { claude: '', agy: '', hermes: '', openclaw: '' } }
  }
}))

beforeEach(() => {
  ;(window as unknown as { api: unknown }).api = {
    collections: {
      agentBridgeStatus,
      agentBridgeMcpRegister,
      mcpCardStatus
    }
  }
  Object.assign(navigator, {
    clipboard: { writeText: vi.fn(async () => undefined) }
  })
  agentBridgeStatus.mockClear()
  agentBridgeMcpRegister.mockClear()
  mcpCardStatus.mockClear()
})

afterEach(cleanup)

describe('Scoped cardId in AgentBridgePanel & cardType in CardMcpPage', () => {
  it('copies --card <cardId> and passes cardId to agentBridgeMcpRegister for scoped cards', async () => {
    const project = { id: 'proj-free-1', name: 'Freelancer Build', cardType: 'freelance' } as never
    render(<AgentBridgePanel project={project} level="L12" entityId="proj-free-1" entityTitle="Freelancer Build" />)
    await act(async () => undefined)

    fireEvent.click(screen.getByTestId('right-copy-mcp-btn'))
    await act(async () => undefined)
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('node /test/cosmic-card-mcp.mjs --card proj-free-1')

    const registerBtns = screen.getAllByText('Register')
    fireEvent.click(registerBtns[1]!) // Hermes MCP
    await act(async () => undefined)
    expect(agentBridgeMcpRegister).toHaveBeenCalledWith('hermes', undefined, 'proj-free-1')
  })

  it('CardMcpPage passes ctx.cardType in mcpCardStatus', async () => {
    render(<CardMcpPage ctx={{ cardId: 'proj-free-1', level: 'L12', label: 'Freelancer Build', cardType: 'freelance' }} />)
    await act(async () => undefined)

    expect(mcpCardStatus).toHaveBeenCalledWith({ cardId: 'proj-free-1', level: 'L12', cardType: 'freelance' })
  })
})
