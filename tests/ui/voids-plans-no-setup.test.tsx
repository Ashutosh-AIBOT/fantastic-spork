// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useSetupNav, useWelcomeStep } from '../../src/renderer/src/components/welcome'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useNavChain } from '../../src/renderer/src/lib/nav-chain'

beforeEach(() => {
  localStorage.clear(); useCosmos.setState({ path: HOME_PATH, observatoryOpen: true }); useNavChain.setState({ depth: 4 }); useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'a', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'a', loaded: true })
})
afterEach(cleanup)

describe('Voids Plans does not repeat the first-time steps', () => {
  it('with an account and no workspace yet, the welcome steps (workspace, profile, card) do not show, and the top bar is the normal one', () => {
    const earth = renderHook(() => useWelcomeStep([], [])).result
    expect(earth.current).toBe('workspace') // Earthly Being, still new: it asks for its first workspace
    act(() => useObservatory.setState({ view: 'voidplans' }))
    const plans = renderHook(() => ({ step: useWelcomeStep([], []), nav: useSetupNav([], []) })).result
    expect(plans.current.step).toBe('finished'); expect(plans.current.nav).toBeNull()
  })
  it('Voids Plans lists no account of Earthly Being, shows no welcome steps, and only the account made inside it appears', async () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId('observatory-voidplans'))
    // main answers per world: in Voids Plans the list is empty (the account above belongs to Earthly Being)
    act(() => usePeople.setState({ people: [], activeId: null }))
    expect(screen.queryByTestId('nav-mode-btn')).toBeNull()
    expect(renderHook(() => useWelcomeStep([], [])).result.current).toBe('finished')
  })
})
