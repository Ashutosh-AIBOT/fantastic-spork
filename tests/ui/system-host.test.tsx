// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SystemHost } from '../../src/renderer/src/layout/SystemHost'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { useWorld } from '../../src/renderer/src/lib/world'
import { HOME_PATH } from '../../src/shared/cosmos'

const setWorld = vi.fn(async (_w: string, _s?: string) => ({ ok: true, value: { changed: true } }))
const api = () => ({ collections: { setWorld }, profiles: { list: async () => [], setEmbedVisible: async () => undefined }, dashboard: { getSnapshot: async () => null }, people: { list: async () => ({ ok: true, value: { people: [], activeId: null } }) }, slack: { listWorkspaces: async () => [] } })
beforeEach(() => { localStorage.clear(); setWorld.mockClear(); useWorld.setState({ world: 'earth', space: 'workspace', epoch: 0, switching: false, ready: false }); useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' }); useNavMode.setState({ mode: 'company' }); (window as any).api = api() })
afterEach(cleanup)

describe('SystemHost', () => {
  it('switching worlds and spaces re-renders without a hook-order error, tells main each time (world and space) and never reloads the page', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const reload = vi.fn(); const loc = window.location; Object.defineProperty(window, 'location', { value: { ...loc, reload }, configurable: true })
    render(<SystemHost />); await act(async () => undefined)
    await act(async () => { useObservatory.setState({ view: 'system' }) })
    await act(async () => { useObservatory.setState({ view: 'people' }) })
    await act(async () => { useObservatory.setState({ view: 'voidplans' }) })
    await act(async () => { useNavMode.setState({ mode: 'companies' }) })
    expect(setWorld.mock.calls).toEqual([['earth', 'workspace', 'domains-lord'], ['system', 'workspace', 'domains-lord'], ['earth', 'workspace', 'domains-lord'], ['void-plans', 'workspace', 'domains-lord'], ['void-plans', 'companies', 'domains-lord']])
    expect(reload).not.toHaveBeenCalled(); expect(useWorld.getState().epoch).toBe(4); expect(useWorld.getState().switching).toBe(false)
    expect(errors.mock.calls.flat().join(' ')).not.toMatch(/order of Hooks|Rendered (more|fewer) hooks/)
    errors.mockRestore(); Object.defineProperty(window, 'location', { value: loc, configurable: true })
  })
})
