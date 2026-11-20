import { create } from 'zustand'

/** The working space chosen in the navbar, for screens that need it without passing props through the app (the sidebar shows a system workspace's own cards only). */
export const useActiveCompanyId = create<{ id: string | null }>(() => ({ id: null }))
