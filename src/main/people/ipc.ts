import { join } from 'node:path'
import { IpcChannels, type PeopleResult } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { buildContext } from '../../shared/person-context'
import { defaultsOf } from '../../shared/persons'
import { PersonDataStore } from './person-data-store'
import { PeopleStore } from './people-store'

const reply = async <T>(fn: () => Promise<T>): Promise<PeopleResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

let activePeopleStore: PeopleStore | null = null
let activePersonDataStore: PersonDataStore | null = null
export const getPeopleStore = (): PeopleStore | null => activePeopleStore
export const getPersonDataStore = (): PersonDataStore | null => activePersonDataStore

export async function getPersonBrief(personId: string): Promise<string> {
  const store = activePeopleStore; const data = activePersonDataStore
  if (!store || !data) return ''
  const who = (await store.listAll()).find((x) => x.id === personId)
  return buildContext(who?.name ?? 'Unknown', defaultsOf(String(personId)), await data.get(String(personId)), 14, String(personId))
}

/** The people channels: list, create (checks that life is possible on the planet) and choose the active person. */
export function registerPeopleIpc(userData: string): PeopleStore {
  const store = new PeopleStore(join(userData, 'people.json'))
  activePeopleStore = store
  void store.list().catch(() => undefined) // read at once, so main knows whose Voids Plans items to list before the screen asks
  handleInvoke(IpcChannels.PeopleList, () => reply(() => store.list()))
  handleInvoke(IpcChannels.PeopleCreate, (p: { name: string; planetId: string; country?: string }) => reply(() => store.create(p?.name, p?.planetId, p?.country)))
  handleInvoke(IpcChannels.PeopleSetActive, (id: string) => reply(() => store.setActive(String(id))))
  const data = new PersonDataStore(join(userData, 'person-data.json'), undefined, undefined, undefined, (id) => {
    void import('../laptop').then((m) => m.syncProfileToAgents(id)).catch(() => undefined)
  })
  activePersonDataStore = data
  handleInvoke(IpcChannels.PeopleData, (id: string) => reply(() => data.get(String(id))))
  handleInvoke(IpcChannels.PeopleSetValue, (p: { personId: string; key: string; value: string }) => reply(() => data.setValue(p?.personId, p?.key, p?.value)))
  handleInvoke(IpcChannels.PeopleAddEntry, (p: { personId: string; entry: Parameters<PersonDataStore['addEntry']>[1] }) => reply(() => data.addEntry(p?.personId, p?.entry)))
  handleInvoke(IpcChannels.PeopleUpdateEntry, (p: { personId: string; entryId: string; patch: Record<string, string | number | boolean> }) => reply(() => data.updateEntry(p?.personId, String(p?.entryId), p?.patch)))
  handleInvoke(IpcChannels.PeopleRemoveEntry, (p: { personId: string; entryId: string }) => reply(() => data.removeEntry(p?.personId, String(p?.entryId))))
  handleInvoke(IpcChannels.PeopleContext, (id: string) => reply(async () => { const who = (await store.listAll()).find((x) => x.id === id); return buildContext(who?.name ?? 'Unknown', defaultsOf(String(id)), await data.get(String(id)), 14, String(id)) }))
  return store
}
