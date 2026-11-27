import { create } from 'zustand'
import type { AgentAnswer } from '../../../shared/contracts/collections'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'
import { useActiveCompanyId } from './active-company'
import { useSpecialCardUi } from './special-card-ui'
import { useVoidUi } from './void-ui'

export type AgentPageKind = 'info' | 'dashboard'
interface AgentPages {
  /** The Profile info and Profile dashboard pages (opened from the card dropdown). */
  page: { kind: AgentPageKind; profileId: string; cardId?: string } | null
  /** An answer opened to see how it was made: who was asked what, and what each one said. Shown over the page that is open. */
  trace: AgentAnswer | null
  open: (kind: AgentPageKind, profileId: string, cardId?: string) => void
  /** Xomni is never a page of its own: it opens inside its card (the Planet card for all workspaces, the Workspace card for one = its Observer). */
  openXomni: (scope: 'planet' | 'workspace', id: string) => void
  openTrace: (answer: AgentAnswer) => void
  closeTrace: () => void
  close: () => void
}
const others = (): void => { useCosmosInfo.getState().close(); useCountryUi.getState().close(); useVoidUi.getState().hide(); useObserverUi.getState().hide() }
/** The agent pages, full screen under the top bar like the Observer page. Esc closes the answer first, then the page. */
export const useAgentPages = create<AgentPages>((set) => ({
  page: null, trace: null,
  open: (kind, profileId, cardId) => { others(); set({ page: { kind, profileId, ...(cardId ? { cardId } : {}) } }) },
  openXomni: (scope, id) => {
    others(); set({ page: null })
    if (scope === 'workspace') { useActiveCompanyId.setState({ id }); useSpecialCardUi.getState().openWorkspaceCard('xomni') } else useSpecialCardUi.getState().openPlanetCard('xomni')
  },
  openTrace: (answer) => set({ trace: answer }),
  closeTrace: () => set({ trace: null }),
  close: () => set({ page: null, trace: null })
}))

/** The address the bar shows while a profile agent view is chosen (null when none is): cosmic://profile/info, cosmic://profile/dashboard. */
export function useAgentUrl(): string | null {
  const p = useAgentPages((s) => s.page)
  return p ? `cosmic://profile/${p.kind}` : null
}
