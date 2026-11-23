import { create } from 'zustand'

/**
 * Opens a card the way the card selector does (card mode, its sidebar, thin bar and tabs). The top bar registers the real handler; other screens (the People dropdown, Voids Plans Home)
 * ask with `open(cardId)`. A request made before the handler exists is kept and runs when it arrives.
 */
interface OpenCard { handler: ((cardId: string) => void) | null; pending: string | null; setHandler: (h: (cardId: string) => void) => void; open: (cardId: string) => void }
export const useOpenCard = create<OpenCard>((set, get) => ({
  handler: null, pending: null,
  setHandler: (handler) => { const p = get().pending; set({ handler, pending: null }); if (p) handler(p) },
  open: (cardId) => { const h = get().handler; if (h) h(cardId); else set({ pending: cardId }) }
}))
