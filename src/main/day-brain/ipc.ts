import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { DayBrain, type DayBrainDeps, type DayEngine } from './service'

export type DayBrainAct = { action: 'enable'; on: boolean } | { action: 'setTime'; time: string } | { action: 'setEngine'; engine: DayEngine } | { action: 'runNow' } | { action: 'discard' } | { action: 'acceptProposal' } | { action: 'dismissProposal' } | { action: 'cancelToday' }
const TICK_MS = 5 * 60_000
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** The day brain's page channels and its 5-minute check (the first one 40 s after start, so a laptop that just woke catches up). */
export function registerDayBrain(deps: Omit<DayBrainDeps, 'dir'>, dir = join(homedir(), '.cosmic', 'day-brain')): DayBrain {
  const brain = new DayBrain({ ...deps, dir })
  handleInvoke(IpcChannels.DayBrainState, async () => { try { return { ok: true as const, value: brain.state() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.DayBrainAct, async (a: DayBrainAct) => {
    try {
      if (a.action === 'enable') return { ok: true as const, value: brain.set({ enabled: a.on }) }
      if (a.action === 'setTime') return { ok: true as const, value: brain.set({ time: a.time }) }
      if (a.action === 'setEngine') return { ok: true as const, value: brain.set({ engine: a.engine }) }
      if (a.action === 'discard') return { ok: true as const, value: brain.discard() }
      if (a.action === 'acceptProposal') return { ok: true as const, value: brain.acceptProposal() }
      if (a.action === 'dismissProposal') return { ok: true as const, value: brain.dismissProposal() }
      if (a.action === 'cancelToday') return { ok: true as const, value: brain.cancelToday() }
      const cur = brain.state()
      if (cur.running) throw new Error('The day brain is already running.')
      if (cur.runs + 2 > cur.maxRunsPerDay) throw new Error(`The daily budget of ${cur.maxRunsPerDay} agent runs is used up; it renews tomorrow.`)
      void brain.runNow().catch(() => undefined) // runs in the background; the page polls the state
      return { ok: true as const, value: brain.state() }
    } catch (e) { return fail(e) }
  })
  const first = setTimeout(() => void brain.tick().catch(() => undefined), 40_000)
  first.unref()
  const every = setInterval(() => void brain.tick().catch(() => undefined), TICK_MS)
  every.unref() // does not keep the app alive; stops with it
  return brain
}
