import { NO_POWERS_MESSAGE, anyPowerOn, isGated, powerRefusal } from '../../../shared/powers'
import { suiteRegistry } from '../../../shared/suites'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import { refuse } from './reply'
import type { AgentAction, AgentActionResult } from './types'

const ALWAYS_ALLOWED: ReadonlyArray<AgentAction['type']> = ['show_help', 'list_capabilities']

const nameOf = (suiteId: string): string => suiteRegistry.get(suiteId)?.name ?? suiteId

/** The refusal for acting on this site, or null when its power is on (or the card is not gated yet). */
export function powerRefusalFor(project: DashboardProject, suiteId: string): string | null {
  return powerRefusal(project.powers, suiteId, nameOf(suiteId))
}

/** A card with powers but none switched on does nothing except explain itself. */
export function gateAction(action: AgentAction, project: DashboardProject): AgentActionResult | null {
  if (!isGated(project.powers) || ALWAYS_ALLOWED.includes(action.type) || anyPowerOn(project.powers)) return null
  return refuse(action, NO_POWERS_MESSAGE)
}
