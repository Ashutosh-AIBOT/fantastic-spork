import { create } from 'zustand'
import type { ObservatoryView } from './cosmos'

export type SpecialCardKind = 'workspace' | 'identity' | 'planet' | 'place' | null

interface SpecialCardState {
  activeKind: SpecialCardKind
  activeTab: string
  placeId: ObservatoryView
  openWorkspaceCard: (tab?: string) => void
  openIdentityCard: (tab?: string) => void
  openPlanetCard: (tab?: string) => void
  openPlaceCard: (placeId: ObservatoryView, tab?: string) => void
  setSpecialTab: (tab: string) => void
  closeSpecialCard: () => void
}

/** UI state for the dedicated top-level cards: Workspace, Identity, Planet, and Place Cards. */
export const useSpecialCardUi = create<SpecialCardState>((set) => ({
  activeKind: null,
  activeTab: 'overview',
  placeId: 'people',
  openWorkspaceCard: (tab = 'overview') => set({ activeKind: 'workspace', activeTab: tab }),
  openIdentityCard: (tab = 'overview') => set({ activeKind: 'identity', activeTab: tab }),
  openPlanetCard: (tab = 'dashboard') => set({ activeKind: 'planet', activeTab: tab }),
  openPlaceCard: (placeId, tab = 'overview') => set({ activeKind: 'place', placeId, activeTab: tab }),
  setSpecialTab: (activeTab) => set({ activeTab }),
  closeSpecialCard: () => set({ activeKind: null })
}))
