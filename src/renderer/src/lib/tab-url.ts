import { create } from 'zustand'

/** An address a website tab of a card was asked to show (for example a job opened from the Jobs page), keyed `<projectId>:<linkId>`. It wins over the tab's own address. */
export const useTabUrl = create<{ urls: Record<string, string>; show: (projectId: string, linkId: string, url: string) => void }>((set) => ({
  urls: {},
  show: (projectId, linkId, url) => set((s) => ({ urls: { ...s.urls, [`${projectId}:${linkId}`]: url } }))
}))
