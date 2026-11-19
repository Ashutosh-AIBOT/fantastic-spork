// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { slackSlots } from '../../../src/All-Scrapping/suites-collection/full-control/slack/renderer'

const props = { suiteId: 'slack', projectId: 'p1', onClose: () => {} }
const traceRead = vi.fn()

afterEach(cleanup)
beforeEach(() => {
  traceRead.mockReset()
  traceRead.mockResolvedValue({ ok: true, value: [
    { id: '1', ts: new Date().toISOString(), event: 'slack.send', outcome: 'denied', reason: 'write is off', durationMs: 3 },
    { id: '2', ts: new Date().toISOString(), event: 'slack.read', outcome: 'ok', durationMs: 5 }
  ] });
  (window as unknown as { api: unknown }).api = { collections: { traceRead }, keys: {} }
})

describe('Slack rail slots', () => {
  it('supplies the five rail pages; the control page is supplied separately (controlPage), not in this map', () => {
    expect(Object.keys(slackSlots).sort()).toEqual(['agentPrompt', 'agentWorking', 'apis', 'security', 'storage'])
  })
  it('APIs page lists the Web API methods', () => {
    render(<slackSlots.apis />)
    expect(screen.getByText('conversations.history')).toBeTruthy()
    expect(screen.getByText('chat.postMessage')).toBeTruthy()
  })
  it('Storage page lists what is kept without showing secrets', () => {
    render(<slackSlots.storage />)
    expect(screen.getByText('API token')).toBeTruthy()
  })
  it('Security page shows scopes and only the blocked calls', async () => {
    render(<slackSlots.security {...props} />)
    expect(screen.getByText('chat:write')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('slack.send')).toBeTruthy())
    expect(screen.queryByText('slack.read')).toBeNull()
    expect(traceRead).toHaveBeenCalledWith({ scope: 'card', projectId: 'p1', suiteId: 'slack' })
  })
  it('Agent working page lists every call of the last 15 minutes', async () => {
    render(<slackSlots.agentWorking {...props} />)
    await waitFor(() => expect(screen.getByText('slack.read')).toBeTruthy())
    expect(screen.getByText('slack.send')).toBeTruthy()
  })
  it('Agent prompt page lists the three actions and their permissions', () => {
    window.api = { collections: { traceRead }, keys: { overview: vi.fn().mockReturnValue(new Promise(() => {})) } } as never
    render(<slackSlots.agentPrompt {...props} />)
    expect(screen.getByText('send_message')).toBeTruthy()
    expect(screen.getByText('Permission: list-channels')).toBeTruthy()
  })
})
