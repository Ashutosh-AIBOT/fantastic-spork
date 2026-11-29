// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentLanePage } from '../../src/renderer/src/components/smart-ai/lane/AgentLanePage'
import { CardCommonPage, isCommonTab } from '../../src/renderer/src/components/smart-ai'
import type { LaneState } from '../../src/shared/agent-lane'

const base = (o: Partial<LaneState> = {}): LaneState => ({ available: true, enabled: false, failStreak: 0, tickets: [], branches: [], maxPerDay: 3, maxBranches: 5, ...o })
const state = vi.fn(); const act = vi.fn(); const writeText = vi.fn()
beforeEach(() => {
  state.mockReset().mockResolvedValue({ ok: true, value: base() }); act.mockReset(); writeText.mockReset()
  Object.assign(window, { api: { collections: { agentLaneState: state, agentLaneAct: act } } })
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})
afterEach(cleanup)

describe('Agent lane page: the owner approves, reviews and merges', () => {
  it('is a card page reachable from the Smart AI group; the switch is OFF by default and cannot be used without the source checkout', async () => {
    expect(isCommonTab('card-agent-lane')).toBe(true)
    render(<CardCommonPage tab="card-agent-lane" />)
    expect((await screen.findByTestId('lane-switch') as HTMLInputElement).checked).toBe(false)
    cleanup(); state.mockResolvedValue({ ok: true, value: base({ available: false, reason: 'no .git' }) }); render(<AgentLanePage />)
    expect((await screen.findByTestId('lane-unavailable')).textContent).toBe('no .git'); expect((screen.getByTestId('lane-switch') as HTMLInputElement).disabled).toBe(true)
  })
  it('propose → approve → run are the owner\'s clicks; Run is disabled while the lane is off; errors are shown', async () => {
    const t = { id: 'T-1', title: 'Fix', why: 'w', evidence: 'e', allowedPaths: [], createdAt: '', status: 'approved' as const }
    state.mockResolvedValue({ ok: true, value: base({ tickets: [{ ...t, status: 'proposed' }, { ...t, id: 'T-2', status: 'approved' }] }) })
    act.mockResolvedValue({ ok: false, error: 'At most 3 tickets can be approved a day.' })
    render(<AgentLanePage />)
    await screen.findAllByTestId('lane-ticket')
    expect((screen.getByTestId('lane-run') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId('lane-approve')); await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'approve', id: 'T-1' }))
    expect((await screen.findByTestId('lane-error')).textContent).toContain('At most 3')
    fireEvent.change(screen.getByTestId('lane-title'), { target: { value: 'Shorter titles' } }); fireEvent.change(screen.getByTestId('lane-why'), { target: { value: 'cut off' } })
    act.mockResolvedValue({ ok: true, value: base() }); fireEvent.click(screen.getByTestId('lane-propose'))
    await waitFor(() => expect(act).toHaveBeenCalledWith({ action: 'propose', title: 'Shorter titles', why: 'cut off' }))
  })
  it('a branch to review: diff stat, files, and copy-only commands (review, merge, discard); a merged branch cannot be merged again', async () => {
    const b = { branch: 'agent/improve/2026-11-29-fix', sha: 'a'.repeat(40), date: '2026-11-29T10:00:00+05:30', subject: 'agent: T-1 Fix', files: ['src/renderer/src/lib/chats/a.ts'], stat: '2 files changed, 5 insertions(+)', ahead: 1 }
    state.mockResolvedValue({ ok: true, value: base({ enabled: true, tickets: [{ id: 'T-1', title: 'Fix', why: 'w', evidence: 'e', allowedPaths: [], createdAt: '', status: 'committed', branch: b.branch }], branches: [b, { ...b, branch: 'agent/improve/old', ahead: 0 }] }) })
    render(<AgentLanePage />)
    const rows = await screen.findAllByTestId('lane-branch'); expect(rows[0]!.textContent).toContain('2 files changed')
    fireEvent.click(screen.getAllByTestId('lane-copy-merge')[0]!); expect(writeText).toHaveBeenCalledWith(expect.stringContaining('git merge --no-ff agent/improve/2026-11-29-fix'))
    fireEvent.click(screen.getAllByTestId('lane-copy-review')[0]!); expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('git diff main...agent/improve/2026-11-29-fix'))
    fireEvent.click(screen.getAllByTestId('lane-copy-discard')[0]!); expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('worktree remove --force ~/.cosmic/agent-lane/worktree/T-1'))
    expect((screen.getAllByTestId('lane-copy-merge')[1] as HTMLButtonElement).disabled).toBe(true)
    expect(document.body.textContent).toContain('already merged')
    expect(act).not.toHaveBeenCalled() // the page never merges, pushes or deletes by itself
  })
})
