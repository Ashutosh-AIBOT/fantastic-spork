import { create } from 'zustand'

const KEY = 'cosmic:domain-pick'
interface Saved { byCard: Record<string, number>; filter: number | null }

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
    return { byCard: v.byCard && typeof v.byCard === 'object' ? v.byCard : {}, filter: typeof v.filter === 'number' ? v.filter : null }
  } catch { return { byCard: {}, filter: null } }
}

interface DomainPickState extends Saved {
  /** Which domain a card belongs to (0-100); null clears it. */
  pick: (cardId: string, domain: number | null) => void
  /** The Domains dropdown: show only the cards of this domain; null = All Domains. */
  setFilter: (domain: number | null) => void
}

function save(s: Saved): void {
  try { localStorage.setItem(KEY, JSON.stringify({ byCard: s.byCard, filter: s.filter })) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
}

/** The domain of each card and the Domains filter of the card list. Remembered between starts. */
export const useDomainPick = create<DomainPickState>((set, get) => ({
  ...read(),
  pick: (cardId, domain) => {
    const byCard = { ...get().byCard }
    if (domain === null) delete byCard[cardId]; else byCard[cardId] = domain
    save({ byCard, filter: get().filter }); set({ byCard })
  },
  setFilter: (filter) => { save({ byCard: get().byCard, filter }); set({ filter }) }
}))

/** The domain of a card, or null when it has none. */
export const domainOf = (s: Saved, cardId: string | null | undefined): number | null => (cardId ? s.byCard[cardId] ?? null : null)

/** Whether a card is shown under the current Domains filter (All Domains shows every card). */
export const cardInDomain = (s: Saved, cardId: string): boolean => s.filter === null || s.byCard[cardId] === s.filter
