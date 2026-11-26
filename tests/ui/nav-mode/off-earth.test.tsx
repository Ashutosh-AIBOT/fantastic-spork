// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HomeMessage } from '../../../src/renderer/src/components/browser/nav-mode'
import { useNavModeSync } from '../../../src/renderer/src/app/use-nav-mode-sync'
import { homeTabTitle, useCosmos, useHomeView, useObservatory } from '../../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../../src/renderer/src/lib/nav-mode'
import { HOME_PATH } from '../../../src/shared/cosmos'

beforeEach(() => { localStorage.clear(); useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' }); useNavMode.setState({ mode: 'company' }) })
afterEach(cleanup)

describe('Away from Earth › Earthly Being', () => {
  it('the home view is off on Earth › People and on everywhere else', () => {
    const { result } = renderHook(() => useHomeView())
    expect(result.current).toBe(false)
    act(() => useCosmos.getState().pick('planet', 'mars'))
    expect(result.current).toBe(true)
    act(() => useCosmos.getState().pick('planet', 'earth'))
    expect(result.current).toBe(false)
    act(() => useObservatory.getState().setView('stats'))
    expect(result.current).toBe(true)
    act(() => { useObservatory.getState().setView('people'); useCosmos.getState().pick('galaxy', 'andromeda') })
    expect(result.current).toBe(true)
  })
  it('says Coming soon with the place name away from Earth, Home text on Earth', () => {
    render(<HomeMessage />)
    expect(screen.getByText('Home is coming soon')).toBeTruthy()
    cleanup()
    act(() => useCosmos.getState().pick('planet', 'mars'))
    render(<HomeMessage />)
    expect(screen.getByText('Coming soon')).toBeTruthy()
    expect(screen.getByText(/Mars \/ Mangal\s+has nothing here yet/)).toBeTruthy()
    cleanup()
    act(() => useCosmos.getState().pick('galaxy', 'andromeda'))
    render(<HomeMessage />)
    expect(screen.getByText(/Andromeda Galaxy \(M31\) has nothing here yet/)).toBeTruthy()
  })
  it('the start tab is called Coming soon away from Earth', () => {
    expect(homeTabTitle()).toBe('Home')
    act(() => useCosmos.getState().pick('planet', 'mars'))
    expect(homeTabTitle()).toBe('Coming soon')
  })
  it('leaving Earth goes to the plain browser tab and coming back restores the last card', () => {
    const h = { activeTabId: 't1', handleSelectTab: vi.fn(), activeCardId: 'card-1', handleSelectProjectFromNavbar: vi.fn(), setTopbarMode: vi.fn() }
    renderHook(() => useNavModeSync(h))
    expect(h.handleSelectTab).not.toHaveBeenCalled()
    act(() => useCosmos.getState().pick('planet', 'mars'))
    expect(h.handleSelectTab).toHaveBeenCalledWith('t1')
    act(() => useCosmos.getState().pick('planet', 'earth'))
    expect(h.handleSelectProjectFromNavbar).toHaveBeenCalledWith('card-1')
  })
})
