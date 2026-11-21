import { create } from 'zustand'

export interface OpenSuiteControl {
  suiteId: string
  projectId: string
  projectName: string
  /** An extra page of the suite (for example `jobs`) instead of its control panel. */
  view?: string
  /** For the generic website control: which website (a Domain Scrapper card's website tab). */
  siteId?: string
  /** The name the tab shows for that website (a row of the sources has its own name, like a channel). */
  siteName?: string
}

/** Which suite control panel is open (one at a time) and for which card. */
export const useSuiteControlStore = create<{
  open: OpenSuiteControl | null
  openSuite: (target: OpenSuiteControl) => void
  close: () => void
}>((set) => ({
  open: null,
  openSuite: (open) => set({ open }),
  close: () => set({ open: null })
}))
