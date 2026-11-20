import { useEffect } from 'react'

const EVENT = 'cosmic:card-tab-selected'

/** A tab of a system card was picked in the sidebar: the top bar must show the card, not a browser tab that happened to be open. */
export const announceCardTab = (): void => { window.dispatchEvent(new Event(EVENT)) }

/** The top bar listens: it leaves any browser tab and shows the card. */
export function useCardTabSelected(showCard: () => void): void {
  useEffect(() => { window.addEventListener(EVENT, showCard); return () => window.removeEventListener(EVENT, showCard) }, [showCard])
}
