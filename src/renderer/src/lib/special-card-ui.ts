import { create } from 'zustand'

export type SpecialCardKind = 'workspace' | 'identity' | null

interface SpecialCardState {
  activeKind: SpecialCardKind
  activeTab: string
  openWorkspaceCard: (tab?: string) => void
  openIdentityCard: (tab?: string) => void
  setSpecialTab: (tab: string) => void
  closeSpecialCard: () => void
}

/** UI state for the two dedicated top-level cards: Workspace Card and Planet-User-Identity Card. */
export const useSpecialCardUi = create<SpecialCardState>((set) => ({
  activeKind: null,
  activeTab: 'overview',
  openWorkspaceCard: (tab = 'overview') => set({ activeKind: 'workspace', activeTab: tab }),
  openIdentityCard: (tab = 'overview') => set({ activeKind: 'identity', activeTab: tab }),
  setSpecialTab: (activeTab) => set({ activeTab }),
  closeSpecialCard: () => set({ activeKind: null })
}))
