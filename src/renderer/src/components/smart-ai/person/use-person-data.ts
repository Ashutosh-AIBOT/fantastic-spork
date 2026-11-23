import { useEffect } from 'react'
import { create } from 'zustand'
import type { PeopleResult, PersonData, PersonEntry } from '../../../../../shared/contracts/ipc'
import { defaultsOf } from '../../../../../shared/persons'

const EMPTY: PersonData = { values: {}, entries: [] }
const api = (): Window['api']['people'] | undefined => (typeof window === 'undefined' ? undefined : window.api?.people)
interface Ui { byId: Record<string, PersonData>; error: string | null; load: (id: string) => Promise<void>; set: (id: string, key: string, value: string) => Promise<void>; add: (id: string, kind: PersonEntry['kind'], data: PersonEntry['data'], way?: string) => Promise<void>; patch: (id: string, entryId: string, data: PersonEntry['data']) => Promise<void>; remove: (id: string, entryId: string) => Promise<void> }

/** What a person wrote on their Home page, kept in main (so an AI agent can read it). Every call returns the whole updated data. */
export const usePersonStore = create<Ui>((set, get) => {
  const apply = (id: string) => (r: PeopleResult<PersonData> | undefined): void => { if (r?.ok) set({ byId: { ...get().byId, [id]: r.value }, error: null }); else if (r) set({ error: r.error }) }
  return {
    byId: {}, error: null,
    load: async (id) => { try { apply(id)(await api()?.data(id)) } catch { /* the page then shows the written defaults only */ } },
    set: async (id, key, value) => apply(id)(await api()?.setValue(id, key, value)),
    add: async (id, kind, data, way) => apply(id)(await api()?.addEntry(id, { kind, data, ...(way ? { way } : {}) })),
    patch: async (id, entryId, data) => apply(id)(await api()?.updateEntry(id, entryId, data)),
    remove: async (id, entryId) => apply(id)(await api()?.removeEntry(id, entryId))
  }
})

/** The data of one person, loaded once, with the answers written in their hand-written file as the starting values. */
export function usePerson(id: string): { values: Record<string, string>; entries: PersonEntry[]; get: (key: string) => string } {
  useEffect(() => { void usePersonStore.getState().load(id) }, [id])
  const d = usePersonStore((s) => s.byId[id]) ?? EMPTY
  const values = { ...defaultsOf(id), ...d.values }
  return { values, entries: d.entries, get: (key) => values[key] ?? '' }
}
