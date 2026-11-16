import { create } from 'zustand'

export interface OpenSuiteControl {
  suiteId: string
  projectId: string
  projectName: string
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
