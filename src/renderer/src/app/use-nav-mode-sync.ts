import { useEffect, useRef } from 'react'
import { isProfileHomeId } from '../../../shared/profile-home'
import { useDashboardStore } from '../hooks/useDashboard'
import { useHomeView } from '../lib/cosmos'

interface Hooks {
  activeTabId: string
  handleSelectTab: (id: string) => void
  /** The card the user was on, restored when going back to Company. */
  activeCardId: string | null
  handleSelectProjectFromNavbar: (projectId: string) => void
  setTopbarMode: (mode: 'card' | 'browser') => void
}

/** Moves the app between Home and Company (cards) when the mode changes, and once at start if Home was saved. */
export function useNavModeSync(h: Hooks): void {
  const mode = useHomeView() ? 'home' : 'company'
  const started = useRef(false)
  const latest = useRef(h)
  latest.current = h
  useEffect(() => {
    const first = !started.current
    started.current = true
    if (first && mode === 'company') return
    const a = latest.current
    const selectedCard = useDashboardStore.getState().cosmicSelectedCardId
    const isProfileHome = isProfileHomeId(a.activeCardId) || isProfileHomeId(selectedCard)
    if (mode === 'home') {
      if (isProfileHome) {
        a.setTopbarMode('card')
        if (selectedCard) a.handleSelectProjectFromNavbar(selectedCard)
      } else {
        a.handleSelectTab(a.activeTabId)
      }
    } else if (a.activeCardId) {
      a.handleSelectProjectFromNavbar(a.activeCardId)
    } else {
      a.setTopbarMode('card')
    }
  }, [mode])
}
