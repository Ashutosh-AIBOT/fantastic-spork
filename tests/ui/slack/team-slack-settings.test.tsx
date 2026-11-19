// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TeamSlackSettings from '../../../src/All-Scrapping/suites-collection/full-control/slack/renderer/team-settings/TeamSlackSettings'

const connectedWs: any = {
  connected: true, source: 'manual', teamId: 'T1', teamName: 'Acme', teamDomain: 'acme',
  maskedToken: 'xoxb-***', status: 'connected', lastVerifiedAt: null
}
let api: any
beforeEach(() => {
  api = {
    getTeamWorkspace: vi.fn().mockResolvedValue(null),
    listTeamWorkspaceCandidates: vi.fn().mockResolvedValue([{ teamId: 'T9', teamName: 'Beta', profileId: 'p1', profileName: 'Main' }]),
    connectTeamWorkspace: vi.fn().mockResolvedValue(connectedWs),
    clearTeamWorkspace: vi.fn().mockResolvedValue({ connected: false, source: 'none' })
  }
  ;(window as any).api = { dashboard: api }
})
afterEach(() => cleanup())

describe('TeamSlackSettings', () => {
  it('shows the loading hint, then the connect form with candidates and a disabled Connect', async () => {
    render(<TeamSlackSettings />)
    expect(screen.getByText('Checking Our Slack…')).toBeTruthy()
    await screen.findByText('Or paste a Slack bot token')
    expect(screen.getByText('Beta · Main')).toBeTruthy()
    expect((screen.getByText('Connect') as HTMLButtonElement).disabled).toBe(true)
  })

  it('connects with a pasted token (trimmed), then shows the connected view and notice', async () => {
    render(<TeamSlackSettings />)
    const input = (await screen.findByPlaceholderText('xoxb-…')) as HTMLInputElement
    expect(input.type).toBe('password')
    fireEvent.click(screen.getByText('Show'))
    expect(input.type).toBe('text')
    fireEvent.change(input, { target: { value: '  xoxb-abc  ' } })
    fireEvent.click(screen.getByText('Connect'))
    await screen.findByText('Connected workspace')
    expect(api.connectTeamWorkspace).toHaveBeenCalledWith({ source: 'manual', token: 'xoxb-abc' })
    expect(screen.getByText('Acme')).toBeTruthy()
    expect(screen.getByText('Connected. Each project can now choose its Our Slack channels.')).toBeTruthy()
    expect(screen.getByText(/Bot token xoxb-\*\*\* · acme\.slack\.com/)).toBeTruthy()
  })

  it('connects with a picked workspace (oauth) and locks the token field', async () => {
    render(<TeamSlackSettings />)
    await screen.findByText('Beta · Main')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'T9' } })
    expect((screen.getByPlaceholderText('xoxb-…') as HTMLInputElement).disabled).toBe(true)
    fireEvent.click(screen.getByText('Connect'))
    await waitFor(() => expect(api.connectTeamWorkspace).toHaveBeenCalledWith({ source: 'oauth', profileId: 'p1', teamId: 'T9' }))
  })

  it('shows the error text when connecting fails', async () => {
    api.connectTeamWorkspace.mockRejectedValue(new Error('bad token'))
    render(<TeamSlackSettings />)
    fireEvent.change(await screen.findByPlaceholderText('xoxb-…'), { target: { value: 'x' } })
    fireEvent.click(screen.getByText('Connect'))
    await screen.findByText('bad token')
  })

  it('toggles the setup steps', async () => {
    render(<TeamSlackSettings />)
    fireEvent.click(await screen.findByText('How to get this token'))
    expect(screen.getByText(/Create a Slack app at api.slack.com\/apps/)).toBeTruthy()
    fireEvent.click(screen.getByText('Hide setup steps'))
    expect(screen.queryByText(/Create a Slack app at/)).toBeNull()
  })

  it('connected view: disconnect, and replace token with Cancel', async () => {
    api.getTeamWorkspace.mockResolvedValue({ ...connectedWs, status: 'needs-reconnect', lastVerifiedAt: '2026-11-17T10:00:00Z' })
    render(<TeamSlackSettings />)
    await screen.findByText('Connected workspace')
    expect(screen.getByText('Needs reconnect')).toBeTruthy()
    fireEvent.click(screen.getByText('Replace token'))
    fireEvent.click(await screen.findByText('Cancel'))
    expect(screen.getByText('Connected workspace')).toBeTruthy()
    fireEvent.click(screen.getByText('Disconnect'))
    await screen.findByText('Disconnected. Stored messages are kept.')
    expect(api.clearTeamWorkspace).toHaveBeenCalled()
  })
})
