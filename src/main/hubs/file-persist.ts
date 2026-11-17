import { join } from 'path'
import { atomicWriteFile } from '../storage/atomic-write'
import { readJsonSafe } from '../storage/read-json'
import { emptyHubData, type HubData, type HubPersist } from '../../hubs'
import { log } from '../logging'

/** Hub data in one JSON file under the user data folder, written atomically. */
export function fileHubPersist(userData: string): HubPersist {
  const file = join(userData, 'hubs.json')
  return {
    load: () =>
      readJsonSafe<HubData>(file, emptyHubData, {
        isValid: (v): v is HubData => typeof v === 'object' && v !== null && Array.isArray((v as HubData).hubs) && Array.isArray((v as HubData).grants) && Array.isArray((v as HubData).tasks),
        onProblem: (p) => log.warn('hubs file problem; starting empty', p)
      }),
    save: (data) => atomicWriteFile(file, JSON.stringify(data, null, 2))
  }
}
