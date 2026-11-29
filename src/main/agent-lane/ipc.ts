import { homedir } from 'node:os'
import { join } from 'node:path'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import type { LaneAct } from '../../shared/agent-lane'
import { realChecks } from './checks'
import { LaneService } from './service'
import { loadPolicy } from './policy'
import { claudeEdit } from './runner'
import { laneDir } from './lane'

let service: LaneService | null = null
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** The two channels of the agent lane page: read the state, and one action (switch, propose, approve, reject, run). */
export function registerAgentLaneIpc(repo: string): void {
  const get = (): LaneService => {
    if (!service) service = new LaneService({ dir: join(homedir(), '.cosmic', 'agent-lane'), repo, policy: loadPolicy(join(repo, 'agent-lane.policy.json')), edit: claudeEdit, checks: realChecks(repo), worktreeDir: laneDir() })
    return service
  }
  handleInvoke(IpcChannels.AgentLaneState, async () => { try { return { ok: true as const, value: await get().state() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.AgentLaneAct, async (a: LaneAct) => { try { return { ok: true as const, value: await get().act(a) } } catch (e) { return fail(e) } })
}
