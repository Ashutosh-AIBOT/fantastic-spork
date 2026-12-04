// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { useActiveCompanyId } from '../../src/renderer/src/lib/active-company'
import { useInfoClass } from '../../src/renderer/src/lib/cosmos-info'
import { useObserverUi } from '../../src/renderer/src/lib/observer-ui'
import { useAgentPages } from '../../src/renderer/src/lib/agent-pages'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { ObserverStrip } from '../../src/renderer/src/components/workspace-card/ObserverStrip'
import { renderHook } from '@testing-library/react'

const co = (id: string, name: string) => ({ id, name, createdAt: '', updatedAt: '' })
const entry = (id: string, name: string, companyId: string, extra: Record<string, unknown> = {}) => ({ project: { id, name, companyId, profileId: 'p1', cardType: 'freelance' }, syncState: 'idle', newMessageCount: 2, lastUpdatedAt: new Date(Date.now() - 5 * 60000).toISOString(), ...extra })

beforeEach(() => {
  useObserverUi.setState({ open: false }); useActiveCompanyId.setState({ id: 'c1' })
  useProfileStore.setState({ profiles: [{ id: 'p1', companyId: 'c1', displayName: 'Ashutosh', accountScope: 'individual' }, { id: 'o1', companyId: 'c1', displayName: 'Observer', accountScope: 'observer' }, { id: 'p2', companyId: 'c2', displayName: 'Elsewhere', accountScope: 'individual' }] as never })
  useDashboardStore.setState({ snapshot: { projects: [entry('k1', 'Acme redesign', 'c1'), entry('k2', 'Other space', 'c2'), entry('k3', 'Second card', 'c1', { syncState: 'syncing', newMessageCount: 1 })], pinnedOrder: [] } as never })
  ;(window as any).api = { company: { list: async () => [co('c1', 'WorkingSpace01'), co('c2', 'Other')] } }
})
afterEach(cleanup)

describe('Observer = Xomni, always inside a card (never a page of its own)', () => {
  it('opening the Observer opens the Workspace card on its Xomni tab; no full page is drawn', () => {
    useSpecialCardUi.getState().closeSpecialCard()
    render(<CosmosInfoHost />)
    act(() => useObserverUi.getState().show())
    expect(useSpecialCardUi.getState()).toMatchObject({ activeKind: 'workspace', activeTab: 'xomni' })
    expect(useObserverUi.getState().open).toBe(false)
    expect(screen.queryByTestId('observer-page')).toBeNull()
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-9') // the bar up to the Workspace dropdown, like any Workspace card
  })
  it('the Xomni tab of the Workspace card shows what the Observer watches, only of its own workspace, above the chat', async () => {
    render(<ObserverStrip />)
    await waitFor(() => expect(screen.getByTestId('observer-workspace').textContent).toBe('WorkingSpace01'))
    const stats = screen.getByTestId('observer-stats').textContent!
    expect(stats).toMatch(/2\s*Profiles/); expect(stats).toMatch(/2\s*Cards/); expect(stats).toMatch(/3\s*New/); expect(stats).toMatch(/1\s*Reading/)
    fireEvent.click(screen.getByText('Details ▾'))
    expect(screen.getByTestId('observer-profiles').textContent).toContain('Ashutosh · 2 cards')
    const text = screen.getByTestId('observer-strip').textContent!
    expect(text).not.toContain('Acme redesign'); expect(text).not.toContain('Other space')
  })
  it('Xomni of the planet opens in the Planet card, Xomni of a workspace in that Workspace card', () => {
    act(() => useAgentPages.getState().openXomni('planet', 'earth'))
    expect(useSpecialCardUi.getState()).toMatchObject({ activeKind: 'planet', activeTab: 'xomni' })
    act(() => useAgentPages.getState().openXomni('workspace', 'c2'))
    expect(useSpecialCardUi.getState()).toMatchObject({ activeKind: 'workspace', activeTab: 'xomni' })
    expect(useActiveCompanyId.getState().id).toBe('c2')
  })
})
