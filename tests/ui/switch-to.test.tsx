// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCosmos, useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useNavMode } from '../../src/renderer/src/lib/nav-mode'
import { switchTo, usePendingSwitch, worldFor } from '../../src/renderer/src/lib/switch'
import { useWorld } from '../../src/renderer/src/lib/world'
import { HOME_PATH } from '../../src/shared/cosmos'

type Api = Window['api']
let release: Array<() => void> = []
const install = (): void => {
  const setWorld = vi.fn(() => new Promise((res) => { release.push(() => res({ ok: true, value: { changed: true } })) }))
  ;(window as unknown as { api: unknown }).api = { collections: { setWorld }, profiles: { list: async () => [], setEmbedVisible: async () => ({}) }, dashboard: { getSnapshot: async () => null }, people: { list: async () => [], active: async () => null } } as unknown as Api
}
beforeEach(() => {
  localStorage.clear(); release = []
  useCosmos.setState({ path: HOME_PATH }); useObservatory.setState({ view: 'people' }); useNavMode.setState({ mode: 'company' })
  useWorld.setState({ world: 'earth', space: 'workspace', epoch: 0, switching: false, ready: true }); usePendingSwitch.setState({ view: null, mode: null })
})
afterEach(() => { delete (window as unknown as { api?: unknown }).api })

describe('worldFor', () => {
  it('maps place and mode to world and space, and is always Earthly Being where life is not possible', () => {
    expect(worldFor('system', 'company', true)).toEqual({ world: 'system', space: 'workspace' })
    expect(worldFor('voidplans', 'companies', true)).toEqual({ world: 'void-plans', space: 'companies' })
    expect(worldFor('voidplans', 'home', false)).toEqual({ world: 'earth', space: 'workspace' })
    expect(worldFor('stats', 'company', true).world).toBe('earth')
  })
})

describe('switchTo', () => {
  it('commits at once when there is no new data to read (same world)', async () => {
    install(); await switchTo({ view: 'stats' })
    expect(useObservatory.getState().view).toBe('stats'); expect(release).toHaveLength(0)
  })
  it('keeps the old choice, marks the new one pending, and commits only when the data is ready', async () => {
    install()
    const p = switchTo({ view: 'voidplans' })
    await Promise.resolve(); await Promise.resolve()
    expect(useObservatory.getState().view).toBe('people'); expect(usePendingSwitch.getState().view).toBe('voidplans')
    release[0]!(); await p
    expect(useObservatory.getState().view).toBe('voidplans'); expect(usePendingSwitch.getState().view).toBeNull()
    expect(useWorld.getState().world).toBe('void-plans')
  })
  it('a later click replaces an earlier one that is still switching: only the last choice shows', async () => {
    install()
    const a = switchTo({ view: 'voidplans' }); await Promise.resolve(); await Promise.resolve()
    const b = switchTo({ view: 'system' })
    release[0]!(); await vi.waitFor(() => expect(release).toHaveLength(2)); release[1]!()
    await Promise.all([a, b])
    expect(useObservatory.getState().view).toBe('system'); expect(useWorld.getState().world).toBe('system')
  })
  it('My Companies is a space switch: the mode changes together with the data', async () => {
    install()
    const p = switchTo({ mode: 'companies' }); await Promise.resolve(); await Promise.resolve()
    expect(useNavMode.getState().mode).toBe('company'); release[0]!(); await p
    expect(useNavMode.getState().mode).toBe('companies'); expect(useWorld.getState().space).toBe('companies')
  })
})
