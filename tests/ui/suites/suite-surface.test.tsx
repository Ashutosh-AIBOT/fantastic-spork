// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RightTabActionSidebar } from '../../../src/renderer/src/platforms/components/RightTabActionSidebar'

afterEach(cleanup)

const base = {
  open: true, onClose: () => undefined, currentUrl: 'https://app.slack.com/client', activeTabTitle: 'Slack Workspace', projectName: 'Test-card01',
  platform: 'slack', defaultView: 'tab' as const, onOpenProjectSettings: vi.fn(), onOpenProjectCardLogs: vi.fn(), onOpenProjectObservability: vi.fn(),
  onOpenTabObservability: vi.fn(), onReauthenticate: vi.fn(), onOpenAgentPrompt: vi.fn(), onOpenAgentWorking: vi.fn(),
  platformControl: { platform: 'slack', label: 'Slack Control', onClick: vi.fn() }
}
const locked = { suiteId: 'slack', suiteName: 'Slack', allowed: false }
const on = { suiteId: 'slack', suiteName: 'Slack', allowed: true }

describe('Right sidebar: a suite shows only when its power is on', () => {
  it('without the power: only the page information, a plain message and Add Power', () => {
    const addPower = vi.fn()
    render(<RightTabActionSidebar {...base} suitePower={locked} platformControl={undefined} onOpenAddPower={addPower} />)
    expect(screen.getAllByText('Slack Workspace').length).toBeGreaterThan(0)
    expect(screen.getByText('https://app.slack.com/client')).toBeTruthy()
    for (const hidden of ['Slack Control', 'All APIs & Endpoints', 'All Caches & Storage Values', 'Current Tab Observability & Security', 'Re-authenticate Workspace']) {
      expect(screen.queryByText(hidden), hidden).toBeNull()
    }
    expect(screen.getByTestId('suite-locked')).toBeTruthy()
    // the header keeps only the four project-level buttons; the shield there is the project one
    expect(screen.getByTestId('right-sidebar-observability-btn').getAttribute('title')).toMatch(/Project Observability/)
    expect(screen.queryByTestId('right-sidebar-split-btn')).toBeNull()
    fireEvent.click(screen.getByTestId('suite-locked-add-power'))
    expect(addPower).toHaveBeenCalledTimes(1)
  })
  it('with the power: the four suite buttons and the footer are there', () => {
    render(<RightTabActionSidebar {...base} suitePower={on} onOpenAddPower={() => undefined} />)
    for (const shown of ['Slack Control', 'All APIs & Endpoints', 'All Caches & Storage Values', 'Current Tab Observability & Security']) {
      expect(screen.getByText(shown), shown).toBeTruthy()
    }
    expect(screen.queryByTestId('suite-locked')).toBeNull()
  })
  it('a legacy tab that is not a suite keeps working as before', () => {
    render(<RightTabActionSidebar {...base} suitePower={null} platformControl={undefined} />)
    expect(screen.getByText('All APIs & Endpoints')).toBeTruthy()
  })
  it('the agent view without the power shows information and the message, no agent logs or prompts', () => {
    render(<RightTabActionSidebar {...base} defaultView="agent" suitePower={locked} platformControl={undefined} onOpenAddPower={() => undefined} />)
    expect(screen.getByText('Current Agent')).toBeTruthy()
    expect(screen.getByText(/Add the Slack suite power for full control from the agent/)).toBeTruthy()
    expect(screen.queryByTestId('right-sidebar-agent-prompt-btn')).toBeNull()
    expect(screen.queryByTestId('right-sidebar-agent-working-btn')).toBeNull()
  })
  it('the agent view with the power keeps its prompt and logs buttons', () => {
    render(<RightTabActionSidebar {...base} defaultView="agent" suitePower={on} />)
    expect(screen.getByTestId('right-sidebar-agent-prompt-btn')).toBeTruthy()
    expect(screen.getByTestId('right-sidebar-agent-working-btn')).toBeTruthy()
  })
  it('the sidebar header keeps the tab shield and Add Power; card-level logs and settings are only in the rail (no split button)', () => {
    render(<RightTabActionSidebar {...base} suitePower={on} onToggleSplitView={() => undefined} onOpenAddPower={() => undefined} />)
    expect(screen.queryByTestId('right-sidebar-split-btn')).toBeNull()
    for (const id of ['right-sidebar-add-power-btn', 'right-sidebar-observability-btn']) expect(screen.getByTestId(id)).toBeTruthy()
    // card-level logs and settings are only in the collapsed rail
    for (const id of ['right-sidebar-header-project-settings-btn', 'right-sidebar-header-project-logs-btn']) expect(screen.queryByTestId(id)).toBeNull()
    // the tab's own buttons use other icons than the project-level ⚙️ 🛡️ ⚡ 📜
    const tabButtons = [screen.getByTestId('right-sidebar-platform-control-btn')]
    for (const b of tabButtons) expect(b.textContent).not.toMatch(/[⚙🛡⚡📜]/u)
    expect(screen.getByText('📡', { exact: false })).toBeTruthy()
  })
  it('the tab logo is the app mark for Slack and a globe for other websites', () => {
    const { container, rerender } = render(<RightTabActionSidebar {...base} suitePower={on} />)
    expect(container.querySelector('svg')).toBeTruthy()
    rerender(<RightTabActionSidebar {...base} platform="web" platformControl={undefined} suitePower={null} />)
    expect(screen.getAllByText('🌐', { exact: false }).length).toBeGreaterThan(0)
  })
  it('Add Power is also a project-level button on the collapsed rail', () => {
    const addPower = vi.fn()
    render(<RightTabActionSidebar {...base} open={false} suitePower={locked} onOpenAddPower={addPower} />)
    expect(screen.getByTestId('right-rail-project-logs-btn')).toBeTruthy()
    expect(screen.getByTestId('right-rail-observability-btn')).toBeTruthy()
    expect(screen.getByTestId('right-rail-project-settings-btn')).toBeTruthy()
    fireEvent.click(screen.getByTestId('right-rail-add-power-btn'))
    expect(addPower).toHaveBeenCalledTimes(1)
  })
})
