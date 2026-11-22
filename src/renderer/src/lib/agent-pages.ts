import { create } from 'zustand'
import type { AgentAnswer, AgentScope } from '../../../shared/contracts/collections'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'
import { useVoidUi } from './void-ui'

export type AgentPageKind = 'info' | 'dashboard'
interface AgentPages {
  /** The Profile info and Profile dashboard pages (opened from the card dropdown). */
  page: { kind: AgentPageKind; profileId: string; cardId?: string } | null
  /** The Xomni page of the planet (all workspaces) or of one workspace (its Observer): the full AI system. */
  xomni: { scope: Extract<AgentScope, 'planet' | 'workspace'>; id: string } | null
  /** An answer opened to see how it was made: who was asked what, and what each one said. Shown over the page that is open. */
  trace: AgentAnswer | null
  open: (kind: AgentPageKind, profileId: string, cardId?: string) => void
  openXomni: (scope: 'planet' | 'workspace', id: string) => void
  openTrace: (answer: AgentAnswer) => void
  closeTrace: () => void
  close: () => void
}
const others = (): void => { useCosmosInfo.getState().close(); useCountryUi.getState().close(); useVoidUi.getState().hide(); useObserverUi.getState().hide() }
/** The agent pages, full screen under the top bar like the Observer page. Esc closes the answer first, then the page. */
export const useAgentPages = create<AgentPages>((set) => ({
  page: null, xomni: null, trace: null,
  open: (kind, profileId, cardId) => { others(); set({ page: { kind, profileId, ...(cardId ? { cardId } : {}) }, xomni: null }) },
  openXomni: (scope, id) => { others(); set({ xomni: { scope, id }, page: null }) },
  openTrace: (answer) => set({ trace: answer }),
  closeTrace: () => set({ trace: null }),
  close: () => set({ page: null, xomni: null, trace: null })
}))
