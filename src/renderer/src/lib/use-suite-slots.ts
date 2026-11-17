import type { SuiteSlot } from '../../../shared/collections'
import { surfaceSlot, useSuiteSlotUi } from './suite-slots'

interface SuiteRef { suiteId: string; projectId?: string; allowed: boolean }

/**
 * Turns a rail button's click into "open the suite's page" when the suite supplies one for this slot and
 * the card has its power on; otherwise the button keeps doing what it did before (the generic page).
 */
export function wrapSlot(suite: SuiteRef | null | undefined, slot: SuiteSlot, generic?: () => void): (() => void) | undefined {
  if (!suite || !suite.allowed || !surfaceSlot(suite.suiteId, slot)) return generic
  return () => useSuiteSlotUi.getState().show({ suiteId: suite.suiteId, slot, projectId: suite.projectId })
}
