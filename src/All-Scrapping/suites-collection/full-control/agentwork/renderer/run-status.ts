import type { AgentWorkEvent } from '../../../../../shared/contracts/agentwork'

export type RunStatus = 'sending' | 'running' | 'finished' | 'failed'

const FAILED = /(error|fail|abort|cancel)/i
const FINISHED = /(complete|finish|done|success|end)/i

/**
 * Status of a portal run from its REAL events. No events means still running: a run is never
 * called finished or passed unless the portal said so.
 */
export function deriveRunStatus(events: AgentWorkEvent[]): RunStatus {
  for (let i = events.length - 1; i >= 0; i--) {
    const t = events[i].type
    if (FAILED.test(t)) return 'failed'
    if (FINISHED.test(t)) return 'finished'
  }
  return 'running'
}
