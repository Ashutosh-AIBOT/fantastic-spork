import { create } from 'zustand'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useSpecialCardUi } from './special-card-ui'
import { useVoidUi } from './void-ui'

/**
 * The Observer of a workspace = its Xomni, and Xomni lives inside a card: `show` opens the Workspace card on its Xomni tab
 * (never a page of its own). `open` stays false; it is kept so code that asks "is the Observer page open?" gets no.
 */
export const useObserverUi = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => {
    useCosmosInfo.getState().close(); useCountryUi.getState().close(); useVoidUi.getState().hide(); set({ open: false })
    if (typeof window !== 'undefined') void window.api?.profiles?.setEmbedVisible?.(false)
    useSpecialCardUi.getState().openWorkspaceCard('xomni')
  },
  hide: () => set({ open: false })
}))
