import { create } from 'zustand'

const KEY = 'cosmic:domain-pick'
interface Saved { byCard: Record<string, number>; current: number | null }

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
    return { byCard: v.byCard && typeof v.byCard === 'object' ? v.byCard : {}, current: typeof v.current === 'number' ? v.current : null }
  } catch { return { byCard: {}, current: null } }
}

interface DomainPickState extends Saved {
  /** Choose a domain (0-100) for a card, or for no card yet; null clears it. */
  pick: (cardId: string | null, domain: number | null) => void
}

/** Which knowledge domain each project card works in. Remembered between starts; no card = the general choice. */
export const useDomainPick = create<DomainPickState>((set, get) => ({
  ...read(),
  pick: (cardId, domain) => {
    const s = get()
    const byCard = { ...s.byCard }
    if (cardId) { if (domain === null) delete byCard[cardId]; else byCard[cardId] = domain }
    const next: Saved = { byCard, current: cardId ? s.current : domain }
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set(next)
  }
}))

/** The domain number of a card (or the general choice when there is no card), or null. */
export const domainOf = (s: Saved, cardId: string | null | undefined): number | null => (cardId ? s.byCard[cardId] ?? null : s.current)
