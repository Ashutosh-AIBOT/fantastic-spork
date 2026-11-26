import { create } from 'zustand'
import {
  createFromLevelBase,
  type CardLevelId,
  type CreateFromLevelInput,
  type InheritedCardEntity
} from '../../../shared/card-levels'
import {
  armsOf,
  galaxies,
  planetsOf,
  systemsOf,
  type CosmosArm,
  type CosmosGalaxy,
  type CosmosItem,
  type CosmosSystem
} from '../../../shared/cosmos'
import { VOIDS } from './void-ui'

const STORAGE_KEY = 'cosmic:custom-celestial-v1'

export interface VoidItem {
  id: string
  name: string
  note: string
  ready: boolean
  isCustom?: boolean
  entity?: InheritedCardEntity
}

export type MergedCosmosItem = CosmosItem & {
  kind?: string
  isCustom?: boolean
  customFields?: Record<string, string>
}

function readStored(): InheritedCardEntity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStored(items: InheritedCardEntity[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    /* storage may be blocked in restricted environments */
  }
}

interface CelestialStoreState {
  entities: InheritedCardEntity[]
  createEntity: (level: Extract<CardLevelId, 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7'>, input: CreateFromLevelInput) => InheritedCardEntity
  removeEntity: (id: string) => void
  reload: () => void
}

/** Store for user-created L2–L6 entities that inherit their level's base reference card. */
export const useCelestialStore = create<CelestialStoreState>((set, get) => ({
  entities: readStored(),
  createEntity: (level, input) => {
    const entity = createFromLevelBase(level, input)
    const next = [...get().entities, entity]
    writeStored(next)
    set({ entities: next })
    return entity
  },
  removeEntity: (id) => {
    const next = get().entities.filter((e) => e.id !== id)
    writeStored(next)
    set({ entities: next })
  },
  reload: () => set({ entities: readStored() })
}))

export function getMergedVoids(entities: readonly InheritedCardEntity[]): VoidItem[] {
  const customVoids = entities.filter((e) => e.level === 'L2')
  const base: VoidItem[] = VOIDS.map((v) => {
    const override = customVoids.find((c) => c.id === v.id || c.name.toLowerCase() === v.name.toLowerCase())
    if (override) {
      return { id: override.id, name: override.name, note: override.note || 'custom universe', ready: true, isCustom: true, entity: override }
    }
    return { ...v }
  })
  const extras: VoidItem[] = customVoids
    .filter((c) => !VOIDS.some((v) => v.id === c.id || v.name.toLowerCase() === c.name.toLowerCase()))
    .map((c) => ({ id: c.id, name: c.name, note: c.note || 'custom universe', ready: true, isCustom: true, entity: c }))
  return [...base, ...extras]
}

export function getMergedGalaxies(voidId: string, entities: readonly InheritedCardEntity[]): Array<CosmosGalaxy & { isCustom?: boolean; customFields?: Record<string, string> }> {
  const staticList = voidId === 'v1' || !voidId ? galaxies() : []
  const custom = entities
    .filter((e) => e.level === 'L3' && (!e.parentId || e.parentId === voidId))
    .map((e) => ({
      id: e.id,
      name: e.name,
      icon: e.icon,
      note: e.note,
      arms: [] as CosmosArm[],
      isCustom: true,
      customFields: e.customFields
    }))
  return [...staticList, ...custom]
}

export function getMergedArms(galaxyId: string, entities: readonly InheritedCardEntity[]): Array<CosmosArm & { isCustom?: boolean; customFields?: Record<string, string> }> {
  if (!galaxyId) return []
  const staticList = armsOf(galaxyId)
  const custom = entities
    .filter((e) => e.level === 'L4' && e.parentId === galaxyId)
    .map((e) => ({
      id: e.id,
      name: e.name,
      icon: e.icon,
      note: e.note,
      systems: [] as CosmosSystem[],
      isCustom: true,
      customFields: e.customFields
    }))
  return [...staticList, ...custom]
}

export function getMergedSystems(armId: string, entities: readonly InheritedCardEntity[]): Array<CosmosSystem & { isCustom?: boolean; customFields?: Record<string, string> }> {
  if (!armId) return []
  const staticList = systemsOf(armId)
  const custom = entities
    .filter((e) => e.level === 'L5' && e.parentId === armId)
    .map((e) => ({
      id: e.id,
      name: e.name,
      icon: e.icon,
      note: e.note,
      planets: [] as CosmosItem[],
      isCustom: true,
      customFields: e.customFields
    }))
  return [...staticList, ...custom]
}

export function getMergedCelestials(systemId: string, entities: readonly InheritedCardEntity[]): MergedCosmosItem[] {
  if (!systemId) return []
  const staticList: MergedCosmosItem[] = planetsOf(systemId).map((p) => ({ ...p, kind: p.kind ?? 'planet' }))
  const custom: MergedCosmosItem[] = entities
    .filter((e) => e.level === 'L6' && e.parentId === systemId)
    .map((e) => ({
      id: e.id,
      name: e.name,
      icon: e.icon,
      note: e.note,
      kind: e.kind || 'planet',
      isCustom: true,
      customFields: e.customFields,
      life: { possible: true, reason: e.note || 'Custom L6 celestial body.' }
    }))
  return [...staticList, ...custom]
}
