import type { ComponentType } from 'react'
import { create } from 'zustand'
import * as surfaces from '../../../suites-collection/surfaces'
import type { SuiteSlot } from '../../../shared/collections'

/** What a suite's page receives when the right rail opens it. */
export interface SuiteSlotProps { suiteId: string; projectId?: string; onClose: () => void }

/** The screens a suite hands to the core. Every part is optional; a slot left out uses the generic page. */
export interface SuiteSurface { slots?: Partial<Record<SuiteSlot, ComponentType<SuiteSlotProps>>> }

const all = surfaces as unknown as Record<string, { suiteSurface?: SuiteSurface } | undefined>

/** The page a suite supplies for a rail button, or undefined when the generic page should be used. */
export const surfaceSlot = (suiteId: string, slot: SuiteSlot): ComponentType<SuiteSlotProps> | undefined => all[suiteId]?.suiteSurface?.slots?.[slot]

interface OpenSlot { suiteId: string; slot: SuiteSlot; projectId?: string }
interface SuiteSlotUi { open: OpenSlot | null; show: (o: OpenSlot) => void; hide: () => void }

/** Which suite page is open. Any rail button opens one without passing props through the app. */
export const useSuiteSlotUi = create<SuiteSlotUi>((set) => ({ open: null, show: (open) => set({ open }), hide: () => set({ open: null }) }))
