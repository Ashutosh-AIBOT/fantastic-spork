import { create } from 'zustand'

const KEY = 'cosmic:country-pick'
interface Saved { byCard: Record<string, string>; filter: string | null }

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
    return { byCard: v.byCard && typeof v.byCard === 'object' ? v.byCard : {}, filter: typeof v.filter === 'string' ? v.filter : null }
  } catch { return { byCard: {}, filter: null } }
}

interface CountryPickState extends Saved {
  /** Which country a card is about (ISO code); null clears it. Optional: a card without one is a global card. */
  pick: (cardId: string, country: string | null) => void
  /** The Countries dropdown: show only the cards of this country; null = All Countries. */
  setFilter: (country: string | null) => void
}

function save(s: Saved): void {
  try { localStorage.setItem(KEY, JSON.stringify({ byCard: s.byCard, filter: s.filter })) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
}

/** The country of each card and the Countries filter of the card list. Remembered between starts. */
export const useCountryPick = create<CountryPickState>((set, get) => ({
  ...read(),
  pick: (cardId, country) => {
    const byCard = { ...get().byCard }
    if (country === null) delete byCard[cardId]; else byCard[cardId] = country
    save({ byCard, filter: get().filter }); set({ byCard })
  },
  setFilter: (filter) => { save({ byCard: get().byCard, filter }); set({ filter }) }
}))

/** The country of a card, or null when it has none. */
export const countryOf = (s: Saved, cardId: string | null | undefined): string | null => (cardId ? s.byCard[cardId] ?? null : null)

/** Whether a card is shown under the current Countries filter (All Countries shows every card). */
export const cardInCountry = (s: Saved, cardId: string): boolean => s.filter === null || s.byCard[cardId] === s.filter
