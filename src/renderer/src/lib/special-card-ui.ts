import { create } from 'zustand'
import type { ObservatoryView } from './cosmos'

export type CosmosLevel = 'void' | 'void_instance' | 'galaxy' | 'arm' | 'system'
export type SpecialCardKind = 'workspace' | 'identity' | 'planet' | 'place' | 'cosmos' | 'profile' | null

interface SpecialCardState {
  activeKind: SpecialCardKind
  activeTab: string
  placeId: ObservatoryView
  cosmosLevel: CosmosLevel
  openWorkspaceCard: (tab?: string) => void
  openIdentityCard: (tab?: string) => void
  openPlanetCard: (tab?: string) => void
  openPlaceCard: (placeId: ObservatoryView, tab?: string) => void
  openCosmosCard: (level: CosmosLevel, tab?: string) => void
  openProfileCard: (tab?: string) => void
  setSpecialTab: (tab: string) => void
  closeSpecialCard: () => void
}

/** UI state for the dedicated top-level cards: Profile, Workspace, Identity, Planet, Place, and Cosmos (Void/Galaxy/Arm/Star System) Cards. */
export const useSpecialCardUi = create<SpecialCardState>((set) => ({
  activeKind: null,
  activeTab: 'overview',
  placeId: 'people',
  cosmosLevel: 'system',
  openWorkspaceCard: (tab = 'overview') => set({ activeKind: 'workspace', activeTab: tab }),
  openIdentityCard: (tab = 'overview') => set({ activeKind: 'identity', activeTab: tab }),
  openPlanetCard: (tab = 'dashboard') => set({ activeKind: 'planet', activeTab: tab }),
  openPlaceCard: (placeId, tab = 'overview') => set({ activeKind: 'place', placeId, activeTab: tab }),
  openCosmosCard: (cosmosLevel, tab = 'overview') => set({ activeKind: 'cosmos', cosmosLevel, activeTab: tab }),
  openProfileCard: (tab = 'overview') => set({ activeKind: 'profile', activeTab: tab }),
  setSpecialTab: (activeTab) => set({ activeTab }),
  closeSpecialCard: () => set({ activeKind: null })
}))
