// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../../src/All-Scrapping/suites-collection/surfaces', () => ({
  slack: { suiteSurface: { slots: { apis: ({ suiteId }: { suiteId: string }) => <div data-testid="fake-page">page of {suiteId}</div> } } }
}))

import { wrapSlot } from '../../../src/renderer/src/lib/use-suite-slots'
import { useSuiteSlotUi } from '../../../src/renderer/src/lib/suite-slots'
import { SuiteSlotHost } from '../../../src/renderer/src/layout/SuiteSlotHost'

afterEach(() => useSuiteSlotUi.getState().hide())

describe('rail slots', () => {
  it('a slot the suite supplies opens the suite page when the power is on', () => {
    const generic = vi.fn()
    wrapSlot({ suiteId: 'slack', projectId: 'p1', allowed: true }, 'apis', generic)?.()
    expect(generic).not.toHaveBeenCalled()
    expect(useSuiteSlotUi.getState().open).toEqual({ suiteId: 'slack', slot: 'apis', projectId: 'p1' })
  })
  it('a slot the suite does not supply keeps the generic page', () => {
    const generic = vi.fn()
    wrapSlot({ suiteId: 'slack', allowed: true }, 'storage', generic)?.()
    expect(generic).toHaveBeenCalledTimes(1)
    expect(useSuiteSlotUi.getState().open).toBeNull()
  })
  it('with the power off the suite page never opens', () => {
    const generic = vi.fn()
    wrapSlot({ suiteId: 'slack', allowed: false }, 'apis', generic)?.()
    expect(generic).toHaveBeenCalledTimes(1)
    expect(useSuiteSlotUi.getState().open).toBeNull()
  })
  it('a tab that is not a suite keeps the generic page', () => {
    const generic = vi.fn()
    wrapSlot(null, 'apis', generic)?.()
    expect(generic).toHaveBeenCalledTimes(1)
  })
  it('the host shows the suite page and nothing when closed', () => {
    render(<SuiteSlotHost />)
    expect(screen.queryByTestId('fake-page')).toBeNull()
    act(() => useSuiteSlotUi.getState().show({ suiteId: 'slack', slot: 'apis' }))
    expect(screen.getByTestId('fake-page').textContent).toBe('page of slack')
  })
})
