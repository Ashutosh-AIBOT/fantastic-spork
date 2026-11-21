import { useEffect } from 'react'
import { create } from 'zustand'
import type { PeopleResult, PeopleState, Person } from '../../../shared/contracts/ipc'

interface PeopleUi extends PeopleState {
  loaded: boolean
  load: () => Promise<void>
  /** Returns an error text, or null when the account was created. */
  create: (name: string, planetId: string, country?: string) => Promise<string | null>
  setActive: (id: string) => Promise<void>
  /** Reads the accounts again (after the world changed). */
  reload: () => Promise<void>
}

const api = (): Window['api']['people'] | undefined => (typeof window === 'undefined' ? undefined : window.api?.people)
const apply = (r: PeopleResult<PeopleState>): Partial<PeopleUi> => (r.ok ? { people: r.value.people, activeId: r.value.activeId } : {})

/** The people (accounts) of this computer, kept in main. Nothing is invented: until someone creates an account the list is empty. */
export const usePeople = create<PeopleUi>((set, get) => ({
  people: [], activeId: null, loaded: false,
  load: async () => {
    if (get().loaded) return
    const { whenWorldReady } = await import('./world') // the accounts are read for the right world
    await whenWorldReady()
    try { const r = await api()?.list(); set({ ...(r ? apply(r) : {}), loaded: true }) } catch { set({ loaded: true }) }
  },
  reload: async () => { try { const r = await api()?.list(); if (r) set({ ...apply(r), loaded: true }) } catch { /* the old list stays */ } },
  create: async (name, planetId, country) => {
    const r = await api()?.create(name, planetId, country)
    if (!r) return 'The accounts are not available.'
    if (r.ok) { set(apply(r)); return null }
    return r.error
  },
  setActive: async (id) => {
    const r = await api()?.setActive(id); if (r) set(apply(r))
    // In Voids Plans every person has their own workspaces, profiles and cards: the screen reads them again for the chosen person, in place.
    const { applyWorld, useWorld } = await import('./world'); const w = useWorld.getState()
    if (r?.ok && w.world === 'void-plans') await applyWorld(w.world, w.space, undefined, true)
  }
}))

/** Loads the accounts once, then returns the active person when they live on this planet. */
export function usePersonOn(planetId: string): Person | undefined {
  useEffect(() => { void usePeople.getState().load() }, [])
  return usePeople((s) => s.people.find((p) => p.id === s.activeId && p.planetId === planetId))
}
