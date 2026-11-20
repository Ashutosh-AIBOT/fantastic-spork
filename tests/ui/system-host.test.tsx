// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SystemHost } from '../../src/renderer/src/layout/SystemHost'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { HOME_PATH } from '../../src/shared/cosmos'

const setWorld = vi.fn(async (_w: string) => ({ ok: true, value: { changed: false } }))
beforeEach(() => { localStorage.clear(); setWorld.mockClear(); useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' }); (window as any).api = { collections: { setWorld } } })
afterEach(cleanup)

describe('SystemHost', () => {
  it('switching to System and back re-renders without a hook-order error (the window must not go blank), and tells main each time', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<SystemHost />)
    await act(async () => { useObservatory.setState({ view: 'system' }) })
    await act(async () => { useObservatory.setState({ view: 'people' }) })
    await act(async () => { useObservatory.setState({ view: 'voidplans' }) })
    expect(setWorld.mock.calls.map((c) => c[0])).toEqual(['earth', 'system', 'earth', 'void-plans'])
    expect(errors.mock.calls.flat().join(' ')).not.toMatch(/order of Hooks|Rendered (more|fewer) hooks/)
    errors.mockRestore()
  })
})
