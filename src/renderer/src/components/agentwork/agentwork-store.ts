import { create } from 'zustand'
import type {
  AgentWorkAgent,
  AgentWorkEvent,
  AgentWorkFailure,
  AgentWorkSessionState
} from '../../../../shared/contracts/agentwork'
import type { AgentWorkApi } from '../../../../shared/contracts/ipc'
import { loadRuns, saveRuns } from './run-history'
import { deriveRunStatus, type RunStatus } from './run-status'

export type PortalState = 'unknown' | 'checking' | AgentWorkSessionState

export interface AgentWorkRun {
  id: string
  auditId?: string
  title: string
  status: RunStatus
  sessionId?: string
  error?: string
  startedAt: string
}

export interface ProjectSlice {
  portal: PortalState
  checkedAt?: string
  portalError?: string
  agents: AgentWorkAgent[]
  agentsLoaded: boolean
  agentsError?: string
  runs: AgentWorkRun[]
  events: Record<string, AgentWorkEvent[]>
  eventsError: Record<string, string>
}

export const emptySlice = (): ProjectSlice => ({
  portal: 'unknown',
  agents: [],
  agentsLoaded: false,
  runs: [],
  events: {},
  eventsError: {}
})

interface State {
  byProject: Record<string, ProjectSlice>
  refreshStatus: (projectId: string) => Promise<void>
  loadAgents: (projectId: string) => Promise<void>
  startRun: (projectId: string, run: { auditId?: string; title: string; query: string }) => Promise<void>
  pollRun: (projectId: string, runId: string) => Promise<void>
  createAgent: (projectId: string, a: { name: string; role: string; systemPrompt?: string }) => Promise<AgentWorkFailure | null>
  signIn: (projectId: string) => Promise<string | null>
}

const NO_BRIDGE = 'The AgentWork bridge is not available in this window.'

/** One store, state keyed by card id, so cards never share agents, runs or events. */
export function createAgentWorkStore(getApi: () => AgentWorkApi | undefined) {
  return create<State>((set, get) => {
    const slice = (id: string): ProjectSlice => get().byProject[id] ?? { ...emptySlice(), runs: loadRuns(id) }
    const patch = (id: string, p: Partial<ProjectSlice>): void => {
      set((s) => ({ byProject: { ...s.byProject, [id]: { ...(s.byProject[id] ?? { ...emptySlice(), runs: loadRuns(id) }), ...p } } }))
      if (p.runs) saveRuns(id, p.runs)
    }
    const patchRun = (id: string, runId: string, p: Partial<AgentWorkRun>): void =>
      patch(id, { runs: slice(id).runs.map((r) => (r.id === runId ? { ...r, ...p } : r)) })

    return {
      byProject: {},

      async refreshStatus(projectId) {
        const api = getApi()
        if (!api) return patch(projectId, { portal: 'unreachable', portalError: NO_BRIDGE })
        patch(projectId, { portal: 'checking', portalError: undefined })
        const r = await api.sessionStatus({ projectId })
        if (r.ok) patch(projectId, { portal: r.state, checkedAt: r.checkedAt })
        else patch(projectId, { portal: 'unknown', portalError: r.message })
      },

      async loadAgents(projectId) {
        const api = getApi()
        if (!api) return patch(projectId, { agentsError: NO_BRIDGE })
        const r = await api.listAgents({ projectId })
        if (r.ok) patch(projectId, { agents: r.agents, agentsLoaded: true, agentsError: undefined })
        else patch(projectId, { agentsError: r.message, ...(r.reason === 'signed_out' ? { portal: 'signed_out' as const } : {}) })
      },

      async startRun(projectId, { auditId, title, query }) {
        const id = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
        const run: AgentWorkRun = { id, auditId, title, status: 'sending', startedAt: new Date().toISOString() }
        patch(projectId, { runs: [run, ...slice(projectId).runs] })
        const api = getApi()
        if (!api) return patchRun(projectId, id, { status: 'failed', error: NO_BRIDGE })
        const r = await api.dispatch({ projectId, query, auditId })
        if (r.ok) patchRun(projectId, id, { status: 'running', sessionId: r.sessionId })
        else patchRun(projectId, id, { status: 'failed', error: r.message })
      },

      async pollRun(projectId, runId) {
        const api = getApi()
        const run = slice(projectId).runs.find((r) => r.id === runId)
        if (!api || !run?.sessionId) return
        const r = await api.sessionEvents({ projectId, sessionId: run.sessionId })
        if (r.ok) {
          patch(projectId, {
            events: { ...slice(projectId).events, [run.sessionId]: r.events },
            eventsError: { ...slice(projectId).eventsError, [run.sessionId]: '' }
          })
          patchRun(projectId, runId, { status: deriveRunStatus(r.events) })
        } else {
          patch(projectId, { eventsError: { ...slice(projectId).eventsError, [run.sessionId]: r.message } })
        }
      },

      async createAgent(projectId, a) {
        const api = getApi()
        if (!api) return { ok: false, reason: 'unreachable', message: NO_BRIDGE }
        const r = await api.createAgent({ projectId, ...a })
        if (!r.ok) return r
        await get().loadAgents(projectId)
        return null
      },

      async signIn(projectId) {
        const api = getApi()
        if (!api) return NO_BRIDGE
        const r = await api.signIn({ projectId })
        return r.ok ? null : r.message
      }
    }
  })
}

export const useAgentWorkStore = createAgentWorkStore(() => window.api?.agentwork)
