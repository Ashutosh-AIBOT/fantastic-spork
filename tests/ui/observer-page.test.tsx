// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosInfoHost } from '../../src/renderer/src/components/cosmos-info'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { useActiveCompanyId } from '../../src/renderer/src/lib/active-company'
import { useInfoClass } from '../../src/renderer/src/lib/cosmos-info'
import { useObserverUi } from '../../src/renderer/src/lib/observer-ui'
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

describe('Observer page', () => {
  it('opens in the app under the top bar with the Void heading, and watches only the profiles and cards of its own workspace', async () => {
    render(<CosmosInfoHost />)
    expect(screen.queryByTestId('observer-page')).toBeNull()
    act(() => useObserverUi.getState().show())
    expect(await screen.findByTestId('observer-heading')).toBeTruthy(); expect(screen.getByTestId('observer-page').textContent).toContain('Void inside me? Nah, I am the Void itself.')
    await waitFor(() => expect(screen.getByTestId('observer-workspace').textContent).toBe('WorkingSpace01'))
    const stats = screen.getByTestId('observer-stats').textContent!
    expect(stats).toMatch(/2Profiles watched/); expect(stats).toMatch(/2Cards watched/); expect(stats).toMatch(/3New messages/); expect(stats).toMatch(/1Reading now/)
    expect(screen.getByTestId('observer-profiles').textContent).toContain('Ashutosh · 2 cards')
    expect(screen.getByTestId('observer-quote').textContent).toContain('stepping stone')
    const page = screen.getByTestId('observer-page').textContent!
    expect(page).not.toContain('Acme redesign'); expect(page).not.toContain('Other space'); expect(screen.queryByTestId('observer-cards')).toBeNull()
  })
  it('gives the top bar the dropdowns up to Profile, and Esc returns to the app', async () => {
    expect(renderHook(() => useInfoClass()).result.current).toBe('')
    render(<CosmosInfoHost />)
    act(() => useObserverUi.getState().show())
    expect(renderHook(() => useInfoClass()).result.current).toBe(' is-info is-info-8')
    const { fireEvent } = await import('@testing-library/react')
    fireEvent.keyDown(window, { key: 'Escape' }); expect(useObserverUi.getState().open).toBe(false); expect(screen.queryByTestId('observer-page')).toBeNull()
  })
})
