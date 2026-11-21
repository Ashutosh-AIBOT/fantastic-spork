import { create } from 'zustand'

export interface SiteMessage { id: number; from: 'user' | 'agent'; text: string }
let next = 1
/** The conversation with each website's agent, kept per website for as long as the app is open. */
export const useSiteChats = create<{ bySite: Record<string, SiteMessage[]>; add: (siteId: string, from: SiteMessage['from'], text: string) => void }>((set) => ({
  bySite: {},
  add: (siteId, from, text) => set((s) => ({ bySite: { ...s.bySite, [siteId]: [...(s.bySite[siteId] ?? []), { id: next++, from, text }].slice(-60) } }))
}))
export const SUGGESTIONS = ['What is new?', 'How is it doing?', 'When is it read next?', 'How many are stored?', 'Read it now']
