import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { SystemTree } from '../../shared/system'
import { atomicWriteFile } from '../storage/atomic-write'
import { createSystemCards, type SystemCards } from './system-cards'
import { buildSystemData } from './system-tree'

export type { SystemCards } from './system-cards'

/** The system users (Domains-Lord): their workspaces and cards, built once from the sources, and the saved choices of their cards. */
export function createSystem(userData: string): { cards: SystemCards; tree: () => SystemTree } {
  const data = buildSystemData()
  const file = (k: string): string => join(userData, k)
  const cards = createSystemCards(data, {
    read: async (k) => { try { return await readFile(file(k), 'utf8') } catch { return null } },
    write: async (k, t) => { await mkdir(dirname(file(k)), { recursive: true }); await atomicWriteFile(file(k), t) }
  })
  return { cards, tree: () => data.tree }
}
