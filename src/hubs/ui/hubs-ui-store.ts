import { create } from 'zustand'

interface HubsUi { open: boolean; show: () => void; hide: () => void }

/** Whether the hubs window is open. Any button can open it without passing props through the app. */
export const useHubsUi = create<HubsUi>((set) => ({ open: false, show: () => set({ open: true }), hide: () => set({ open: false }) }))
