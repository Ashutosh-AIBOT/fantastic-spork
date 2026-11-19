// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { whatsappSlots } from '../../../src/All-Scrapping/suites-collection/full-control/whatsapp/renderer'
import { teamsSlots } from '../../../src/All-Scrapping/suites-collection/full-control/teams/renderer'
import { agentworkSlots } from '../../../src/All-Scrapping/suites-collection/full-control/agentwork/renderer'

const traceRead = vi.fn()
afterEach(cleanup)
beforeEach(() => {
  traceRead.mockReset()
  traceRead.mockResolvedValue({ ok: true, value: [{ id: '1', ts: new Date().toISOString(), event: 'x.send', outcome: 'denied', reason: 'write is off', durationMs: 1 }] });
  (window as unknown as { api: unknown }).api = { collections: { traceRead } }
})

const suites = [['whatsapp', whatsappSlots, 'send-messages'], ['teams', teamsSlots, 'send-messages'], ['agentwork', agentworkSlots, 'run-audits']] as const

describe.each(suites)('%s rail slots', (id, slots, permission) => {
  it('supplies the five rail pages; the control page is supplied separately by the suite modal (AgentWork has none)', () => {
    expect(Object.keys(slots).sort()).toEqual(['agentPrompt', 'agentWorking', 'apis', 'security', 'storage'])
  })
  it('APIs and Storage pages render facts', () => {
    render(<slots.apis suiteId={id} onClose={() => {}} />)
    expect(screen.getAllByRole('row').length).toBeGreaterThan(0)
    cleanup()
    render(<slots.storage suiteId={id} onClose={() => {}} />)
    expect(screen.getByText('Web login')).toBeTruthy()
  })
  it('Security page names its permission and shows blocked calls of this suite only', async () => {
    render(<slots.security suiteId={id} projectId="p1" onClose={() => {}} />)
    expect(screen.getByText(permission)).toBeTruthy()
    await waitFor(() => expect(screen.getByText('x.send')).toBeTruthy())
    expect(traceRead).toHaveBeenCalledWith({ scope: 'card', projectId: 'p1', suiteId: id })
  })
  it('Agent prompt page lists actions and rules', () => {
    render(<slots.agentPrompt suiteId={id} onClose={() => {}} />)
    expect(screen.getByText('Actions')).toBeTruthy()
    expect(screen.getByText('Rules')).toBeTruthy()
  })
})
