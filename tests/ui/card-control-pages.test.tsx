// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SmartAiRows } from '../../src/renderer/src/components/smart-ai'
import { AgentAccessPage } from '../../src/renderer/src/components/smart-ai/person/AgentAccessPage'
import { AgentApprovalsPage } from '../../src/renderer/src/components/smart-ai/person/AgentApprovalsPage'
import type { ApprovalsState } from '../../src/shared/card-control'

const pending = { id: 'a1', tool: 'execute_cleanup', title: 'Delete approved cleanup items', args: { repoPaths: ['/home/u/old-repo'] }, personId: 'vp-person-ashutosh', caller: 'mcp:hermes', requestedAt: '2026-11-26T10:00:00Z', expiresAt: '2026-11-27T10:00:00Z' }
let state: ApprovalsState
const decide = vi.fn(async ({ approvalId, approved }: { approvalId: string; approved: boolean }) => {
  const item = state.pending.find((p) => p.id === approvalId)!
  const done = { ...item, decision: approved ? 'approved' as const : 'rejected' as const, decidedAt: '2026-11-26T10:05:00Z', ...(approved ? { outcome: { ok: true } } : {}) }
  state = { pending: state.pending.filter((p) => p.id !== approvalId), history: [done, ...state.history] }
  return { ok: true as const, value: done }
})
const tool = (name: string, readOnly: boolean, destructive: boolean): object => ({ name, title: name, description: `${name} tool`, annotations: { readOnlyHint: readOnly, destructiveHint: destructive, idempotentHint: readOnly, openWorldHint: false } })

beforeEach(() => {
  state = { pending: [pending], history: [] }
  decide.mockClear()
  ;(window as unknown as { api: unknown }).api = {
    collections: {
      cardControlApprovals: vi.fn(async () => ({ ok: true, value: state })),
      cardControlDecide: decide,
      cardControlTools: vi.fn(async () => ({ ok: true, value: [tool('get_laptop_health', true, false), tool('run_malware_scan', false, false), tool('execute_cleanup', false, true)] }))
    },
    profiles: { setEmbedVisible: vi.fn(), clearCardSlackEmbed: vi.fn() }
  }
})
afterEach(cleanup)

describe('Safety controls on the Profile Home card', () => {
  it('shows the Safety dropdown only on Profile Home, with Approvals and Agent Access', () => {
    const picked: string[] = []
    const { unmount } = render(<SmartAiRows projectId="c1" selected active="dashboard" onSelect={() => undefined} />)
    expect(screen.queryByTestId('smart-group-safety')).toBeNull()
    unmount()
    render(<SmartAiRows projectId="vp-ashutosh-card-profilehome" selected active="dashboard" onSelect={(_, k) => picked.push(k)} />)
    expect(screen.getByTestId('smart-group-safety')).toBeTruthy()
    fireEvent.click(screen.getByTestId('smart-row-agent-approvals'))
    fireEvent.click(screen.getByTestId('smart-row-agent-access'))
    expect(picked).toEqual(['c:page:agent-approvals', 'c:page:agent-access'])
  })

  it('lists waiting actions with the exact arguments, and approving runs it and moves it to history', async () => {
    render(<AgentApprovalsPage />)
    await act(async () => undefined)
    expect(screen.getByTestId('approval-a1').textContent).toContain('/home/u/old-repo')
    expect(screen.getByTestId('approval-a1').textContent).toContain('asked by hermes')
    await act(async () => { fireEvent.click(screen.getByTestId('approve-a1')) })
    expect(decide).toHaveBeenCalledWith({ approvalId: 'a1', approved: true })
    expect(screen.queryByTestId('approval-a1')).toBeNull()
    expect(screen.getByTestId('agent-approvals-page').textContent).toContain('approved')
  })

  it('rejecting does not approve', async () => {
    render(<AgentApprovalsPage />)
    await act(async () => undefined)
    await act(async () => { fireEvent.click(screen.getByTestId('reject-a1')) })
    expect(decide).toHaveBeenCalledWith({ approvalId: 'a1', approved: false })
    expect(screen.getByTestId('agent-approvals-page').textContent).toContain('rejected')
  })

  it('groups the agent tools by what they may do, and shows how to connect each agent', async () => {
    render(<AgentAccessPage personId="vp-person-ashutosh" />)
    await act(async () => undefined)
    expect(screen.getByTestId('tier-read').textContent).toContain('get_laptop_health')
    expect(screen.getByTestId('tier-change').textContent).toContain('run_malware_scan')
    expect(screen.getByTestId('tier-approval').textContent).toContain('execute_cleanup')
    expect(screen.getByTestId('connect-hermes').textContent).toContain('node scripts/cosmic-card-mcp.mjs')
    expect(screen.getByTestId('connect-hermes').textContent).toContain('--agent hermes')
  })
})
