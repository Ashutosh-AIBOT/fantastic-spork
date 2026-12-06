// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RightSidebarControls } from '../../src/renderer/src/components/smart-ai/RightSidebarControls'
import RightSidebar from '../../src/cards-collection/freelancer/renderer/RightSidebar'
import { FreelancerPanelBody, FreelancerWorkspaceBar } from '../../src/cards-collection/freelancer/renderer/FreelancerWorkspaceBar'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import type { CardRightSidebar } from '../../src/cards-collection/freelancer/renderer/card-view'

const goalsState = {
  cardId: 'proj-free-ui-1',
  cardName: 'Freelancer UI Card',
  workspacePath: '/tmp/ws-free',
  requirementsDir: '/tmp/ws-free/req',
  activeController: 'Xomni' as const,
  completionPercent: 50,
  steps: [{ id: 'step_1', title: 'Scaffold', status: 'done' as const }, { id: 'step_2', title: 'Build UI', status: 'in_progress' as const }]
}

const rightData: CardRightSidebar = {
  needsReplyOpenQuestions: { needsReply: false, urgency: 'low', openQuestions: [], lastClientMessage: null },
  blockers: [],
  risks: [],
  nextSteps: ['Ship step 2'],
  moodSignals: { mood: 'good', moodReason: 'Smooth', moodQuote: '' },
  activity: { messages24h: 2, messages7d: 5, lastClientMessage: null, myLastReply: null },
  history: []
}

const cuaHubState = vi.fn(async () => ({ ok: true, value: { ram: { totalGb: 16, usedGb: 5, freeGb: 11, usedPercent: 31 }, settings: { ramLimitPercent: 80, autoKillEnabled: true }, sessions: [], a2aFeed: [] } }))
const cuaHubToggle = vi.fn(async () => ({ ok: true, value: {} }))
const freelancerGoalsGet = vi.fn(async () => ({ ok: true, value: { current: goalsState, all: [goalsState] } }))
const freelancerGoalsHandover = vi.fn(async ({ controller }: { controller: string }) => ({ ok: true, value: { goals: { ...goalsState, activeController: controller } } }))
const mcpCardStatus = vi.fn(async () => ({ ok: true, value: { cardId: 'proj-free-ui-1', tokenPresent: false, tools: [], connect: { claude: 'c', agy: 'a', hermes: 'h', openclaw: 'o' }, agencyEngine: { connect: { claude: 'c', agy: 'a', hermes: 'h', openclaw: 'o' } } } }))

beforeEach(() => {
  ;(window as any).api = {
    collections: { cuaHubState, cuaHubToggle, freelancerGoalsGet, freelancerGoalsHandover, mcpCardStatus },
    dashboard: {
      getSidebarState: vi.fn(async () => null),
      updateSidebarState: vi.fn(async () => undefined)
    }
  }
  useCurrentCard.setState({ ctx: { cardId: 'proj-free-ui-1', level: 'L12', label: 'Freelancer UI Card', cardType: 'freelance', path: [] } } as never)
  vi.clearAllMocks()
})

afterEach(cleanup)

describe('L12 Freelancer UI Wiring & Role Guards', () => {
  it('RightSidebarControls shows RightSidebarComputerUse on Freelancer L12 and hides it on non-coding L12', async () => {
    const { rerender } = render(<RightSidebarControls scope="card" id="proj-free-ui-1" title="Free" level="L12" cardType="freelance" />)
    await act(async () => undefined)
    expect(screen.getByTestId('right-sidebar-computer-use')).toBeTruthy()

    useCurrentCard.setState({ ctx: { cardId: 'proj-saas-1', level: 'L12', label: 'SaaS Card', cardType: 'saas_startup', path: [] } } as never)
    rerender(<RightSidebarControls scope="card" id="proj-saas-1" title="SaaS" level="L12" cardType="saas_startup" />)
    await act(async () => undefined)
    expect(screen.queryByTestId('right-sidebar-computer-use')).toBeNull()
  })

  it('L12 RightSidebar renders EngineSwitcher + RightSidebarComputerUse and syncs controller handover via IPC', async () => {
    render(<RightSidebar data={rightData} projectId="proj-free-ui-1" projectName="Freelancer UI Card" cardType="freelance" />)
    await act(async () => undefined)

    expect(screen.getByTestId('freelancer-right-controls')).toBeTruthy()
    expect(screen.getByTestId('right-sidebar-computer-use')).toBeTruthy()
    expect(screen.getByTestId('engine-hermes')).toBeTruthy()
    expect(screen.getByTestId('engine-openclaw')).toBeTruthy()

    fireEvent.click(screen.getByTestId('engine-hermes'))
    await act(async () => undefined)
    expect(freelancerGoalsHandover).toHaveBeenCalledWith({ cardId: 'proj-free-ui-1', controller: 'Hermes' })
  })

  it('L12 FreelancerWorkspaceBar surfaces Goals, Computer Use Hub, and Card MCP panels', async () => {
    const project = { id: 'proj-free-ui-1', name: 'Freelancer UI Card', cardType: 'freelance' } as never
    let tab: 'main' | 'goals' | 'cua' | 'mcp' = 'goals'
    const onTab = vi.fn((t) => { tab = t })
    const { rerender } = render(
      <>
        <FreelancerWorkspaceBar project={project} activeTab={tab} onTab={onTab} rightOpen={false} onToggleRight={() => undefined} />
        <FreelancerPanelBody project={project} activeTab="goals" />
      </>
    )
    await act(async () => undefined)
    expect(screen.getByTestId('l12-tab-goals')).toBeTruthy()
    expect(screen.getByTestId('l12-tab-cua')).toBeTruthy()
    expect(screen.getByTestId('l12-tab-mcp')).toBeTruthy()
    expect(screen.getByTestId('freelancer-goals-panel')).toBeTruthy()

    rerender(
      <>
        <FreelancerWorkspaceBar project={project} activeTab="cua" onTab={onTab} rightOpen={false} onToggleRight={() => undefined} />
        <FreelancerPanelBody project={project} activeTab="cua" />
      </>
    )
    await act(async () => undefined)
    expect(screen.getByTestId('card-cua-hub-page')).toBeTruthy()

    rerender(
      <>
        <FreelancerWorkspaceBar project={project} activeTab="mcp" onTab={onTab} rightOpen={false} onToggleRight={() => undefined} />
        <FreelancerPanelBody project={project} activeTab="mcp" />
      </>
    )
    await act(async () => undefined)
    expect(screen.getByTestId('card-mcp-page')).toBeTruthy()
  })
})
