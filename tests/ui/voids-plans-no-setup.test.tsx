// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CosmosPath } from '../../src/renderer/src/components/browser/nav-mode'
import { useSetupNav, useWelcomeStep } from '../../src/renderer/src/components/welcome'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { usePeople } from '../../src/renderer/src/lib/people'
import { HOME_PATH } from '../../src/shared/cosmos'

beforeEach(() => {
  localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' })
  usePeople.setState({ people: [{ id: 'a', name: 'Asha', planetId: 'earth', createdAt: '' }], activeId: 'a', loaded: true })
})
afterEach(cleanup)

describe('Voids Plans does not repeat the first-time steps', () => {
  it('with the same person and no workspace yet, the welcome steps (workspace, profile, card) do not show, and the top bar is the normal one', () => {
    const earth = renderHook(() => useWelcomeStep([], [])).result
    expect(earth.current).toBe('workspace') // Earthly Being, still new: it asks for its first workspace
    act(() => useObservatory.setState({ view: 'voidplans' }))
    const plans = renderHook(() => ({ step: useWelcomeStep([], []), nav: useSetupNav([], []) })).result
    expect(plans.current.step).toBe('finished'); expect(plans.current.nav).toBeNull()
  })
  it('the person is the same: choosing Voids Plans shows Home / Working Space at once and no account is asked for', () => {
    render(<CosmosPath />)
    fireEvent.click(screen.getByTestId('observatory-btn')); fireEvent.click(screen.getByTestId('observatory-voidplans'))
    expect(screen.getByTestId('nav-mode-btn')).toBeTruthy(); expect(screen.queryByText(/Create account/)).toBeNull()
  })
})
