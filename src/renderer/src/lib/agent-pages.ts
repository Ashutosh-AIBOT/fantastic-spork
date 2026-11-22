import { create } from 'zustand'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'
import { useVoidUi } from './void-ui'

export type AgentPageKind = 'info' | 'dashboard'
/** The Profile info and Profile dashboard pages (opened from the card dropdown), full screen under the top bar like the Observer page. Esc closes. */
export const useAgentPages = create<{ page: { kind: AgentPageKind; profileId: string; cardId?: string } | null; open: (kind: AgentPageKind, profileId: string, cardId?: string) => void; close: () => void }>((set) => ({
  page: null,
  open: (kind, profileId, cardId) => { useCosmosInfo.getState().close(); useCountryUi.getState().close(); useVoidUi.getState().hide(); useObserverUi.getState().hide(); set({ page: { kind, profileId, ...(cardId ? { cardId } : {}) } }) },
  close: () => set({ page: null })
}))
