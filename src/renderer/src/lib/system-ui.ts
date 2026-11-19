import { create } from 'zustand'

interface SystemUi { open: boolean; show: () => void; hide: () => void }

/** The System page (the users the system made: Domains-Lord now) opens from the Observatory and from the System button, without passing props through the app. */
export const useSystemUi = create<SystemUi>((set) => ({ open: false, show: () => set({ open: true }), hide: () => set({ open: false }) }))
