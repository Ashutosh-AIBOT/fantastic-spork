import { create } from 'zustand'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'
import { usePeople } from './people'
import { useVoidUi } from './void-ui'

export type WorldName = 'earth' | 'system' | 'void-plans'
export type SpaceName = 'workspace' | 'companies'
export type SystemUserName = 'domains-lord' | 'world-leaders' | 'world-companies' | 'jobs-scrapper' | 'leads-scrapper'

interface WorldState { world: WorldName; space: SpaceName; /** Which user of the system's world is chosen (Domains-Lord or World Leaders). */ user: SystemUserName; /** Bumped after every real switch: whatever was read for the old world is read again. */ epoch: number; /** A switch is in progress: the old screen stays until the new data is ready. */ switching: boolean; /** Main has been told the world once (the first answer is not a switch). */ ready: boolean }
export const useWorld = create<WorldState>(() => ({ world: 'earth', space: 'workspace', user: 'domains-lord', epoch: 0, switching: false, ready: false }))

const setWorldApi = (): Window['api']['collections']['setWorld'] | undefined => (typeof window === 'undefined' ? undefined : window.api?.collections?.setWorld)
/** True once main knows the world. Where there is no main to ask (tests), it is true at once. */
export const worldReady = (s: Pick<WorldState, 'ready'>): boolean => s.ready || !setWorldApi()
export const useWorldReady = (): boolean => useWorld(worldReady)

/** Resolves when main knows the world, so nothing is read for the wrong world at start. */
export function whenWorldReady(): Promise<void> {
  if (worldReady(useWorld.getState())) return Promise.resolve()
  return new Promise((resolve) => { const off = useWorld.subscribe((s) => { if (worldReady(s)) { off(); resolve() } }) })
}

const skipsWorkspaceList = (id: string, scope?: string): boolean => id.startsWith('sys-') || scope === 'observer'

/** Reads everything that depends on the world and swaps it in at once: profiles, the cards (dashboard snapshot), the people. Nothing is shown empty in between. */
async function refreshAll(): Promise<void> {
  const api = window.api
  mark('reading lists')
  const [profiles, snapshot] = await Promise.all([api.profiles.list().then((v) => { mark('profiles read'); return v }), api.dashboard.getSnapshot().catch(() => null).then((v) => { mark('snapshot read'); return v }), usePeople.getState().reload().then(() => mark('people read'))])
  const prev = useProfileStore.getState()
  const keep = profiles.some((p) => p.id === prev.activeProfileId)
  useProfileStore.setState({ profiles, activeProfileId: keep ? prev.activeProfileId : (profiles.find((p) => p.accountScope !== 'observer')?.id ?? profiles[0]?.id ?? null), workspacesByProfileId: {}, workspaces: [], channels: [], selectedTeamId: null })
  useDashboardStore.setState({ ...(snapshot ? { snapshot } : {}), cosmicLevel1: 'all', cosmicSelectedCardId: null, dashboardOpen: false, wizardOpenFor: null })
  // The Slack workspaces of the profiles that can have any are read afterwards, a few at a time; the screen does not wait for them.
  void useProfileStore.getState().loadWorkspacesForAll(profiles.filter((p) => !skipsWorkspaceList(p.id, p.accountScope)).map((p) => p.id))
}

/** A full-screen page (planet, country, Observer, Void) is open: the native pages must stay hidden under it. */
const pageOpen = (): boolean => Boolean(useCosmosInfo.getState().page || useCountryUi.getState().page || useObserverUi.getState().open || useVoidUi.getState().open)

/** A card list main sent just before the switch can arrive just after it: read the cards once more a moment later, unless another switch came meanwhile. */
function settleSnapshot(epoch: number): void {
  window.setTimeout(() => {
    if (useWorld.getState().epoch !== epoch || useWorld.getState().world === 'system') return // the system's cards are never synced: no broadcast can arrive late, so no second full read
    mark('settling the card list again'); void window.api?.dashboard?.getSnapshot?.().then((snapshot) => { mark('settled snapshot read'); if (snapshot && useWorld.getState().epoch === epoch) useDashboardStore.setState({ snapshot }) }).catch(() => undefined)
  }, 700)
}

/** Choose Domains-Lord or World Leaders in the system's world: main shows only that user's workspaces, profiles and cards, and the screen reads its data again. */
export function chooseSystemUser(user: SystemUserName): Promise<void> {
  if (useWorld.getState().user === user) return Promise.resolve()
  useWorld.setState({ user })
  return applyWorld('system', 'workspace', undefined, true) // the button only exists in the system's world
}

/** Times of the steps of the last switches, for finding what makes one slow: `window.__switchTimings` = [[step, ms since start], ...]. */
export const mark = (step: string): void => { const w = window as unknown as { __switchTimings?: Array<[string, number]> }; (w.__switchTimings ??= []).push([step, Math.round(performance.now())]); if (w.__switchTimings.length > 200) w.__switchTimings.splice(0, 100) }

let chain: Promise<void> = Promise.resolve()
/** `force` asks main again although world and space are the same (a different person was chosen in Voids Plans: main answers `changed` and the screen reads its data again). Tells main which world and space are chosen and, when that really changed them, refreshes the screen's data in place (no page reload). Switches run one after another. */
export function applyWorld(world: WorldName, space: SpaceName, onReady?: () => void, force = false): Promise<void> {
  chain = chain.then(async () => {
    const api = setWorldApi(); const cur = useWorld.getState()
    if (!api) { useWorld.setState({ world, space, ready: true }); onReady?.(); return }
    if (cur.ready && cur.world === world && cur.space === space && !force) { onReady?.(); return }
    const first = !cur.ready
    if (!first) useWorld.setState({ switching: true })
    try {
      mark(`switch to ${world}/${cur.user}: asking main`); const r = await api(world, space, cur.user); mark('main answered')
      useWorld.setState({ world, space, ready: true })
      if (!first && r?.ok && r.value.changed) { await window.api.profiles.setEmbedVisible(false).catch(() => undefined); mark('views hidden'); await refreshAll(); mark('lists read and applied'); onReady?.(); useWorld.setState((s) => ({ epoch: s.epoch + 1 })); settleSnapshot(useWorld.getState().epoch); if (!pageOpen()) await window.api.profiles.setEmbedVisible(true).catch(() => undefined) }
      else onReady?.()
    } catch { useWorld.setState({ ready: true }) } finally { useWorld.setState({ switching: false }) }
  })
  return chain
}
