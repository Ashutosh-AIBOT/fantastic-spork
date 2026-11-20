import { join } from 'node:path'
import { IpcChannels, type PeopleResult } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { PeopleStore } from './people-store'

const reply = async <T>(fn: () => Promise<T>): Promise<PeopleResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

/** The people channels: list, create (checks that life is possible on the planet) and choose the active person. */
export function registerPeopleIpc(userData: string): PeopleStore {
  const store = new PeopleStore(join(userData, 'people.json'))
  handleInvoke(IpcChannels.PeopleList, () => reply(() => store.list()))
  handleInvoke(IpcChannels.PeopleCreate, (p: { name: string; planetId: string; country?: string }) => reply(() => store.create(p?.name, p?.planetId, p?.country)))
  handleInvoke(IpcChannels.PeopleSetActive, (id: string) => reply(() => store.setActive(String(id))))
  return store
}
