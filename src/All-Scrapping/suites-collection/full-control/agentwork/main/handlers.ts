import type {
  AgentWorkAgentList,
  AgentWorkCreated,
  AgentWorkCreateAgentRequest,
  AgentWorkDispatched,
  AgentWorkDispatchRequest,
  AgentWorkEventList,
  AgentWorkEventsRequest,
  AgentWorkFailure,
  AgentWorkHealth,
  AgentWorkResult,
  AgentWorkSessionStatus,
  AgentWorkTarget
} from '../../../../../shared/contracts/agentwork'
import { resolveBaseUrl } from './base-url'
import { createPortalClient } from './portal-client'
import type { PortalFetch } from './portal-http'

export interface AgentWorkHandlerDeps {
  /** Fetch bound to the card's own session (cookies stay per card). */
  fetchFor: (projectId: string, profileId?: string) => PortalFetch
  openSignIn: (projectId: string, baseUrl: string, profileId?: string) => Promise<void>
  /** The profile that owns a card; its AgentWork login is shared with the AgentWork tab. Optional. */
  profileIdFor?: (projectId: string) => Promise<string | undefined>
  log: {
    info: (message: string, meta?: Record<string, unknown>) => void
    warn: (message: string, meta?: Record<string, unknown>) => void
  }
  now?: () => Date
}

const PROJECT_ID = /^[A-Za-z0-9_.-]{1,128}$/

const invalid = (message: string): AgentWorkFailure => ({ ok: false, reason: 'invalid_input', message })

export interface AgentWorkHandlers {
  health(t: AgentWorkTarget): Promise<AgentWorkResult<AgentWorkHealth>>
  listAgents(t: AgentWorkTarget): Promise<AgentWorkResult<AgentWorkAgentList>>
  dispatch(r: AgentWorkDispatchRequest): Promise<AgentWorkResult<AgentWorkDispatched>>
  sessionEvents(r: AgentWorkEventsRequest): Promise<AgentWorkResult<AgentWorkEventList>>
  createAgent(r: AgentWorkCreateAgentRequest): Promise<AgentWorkResult<AgentWorkCreated>>
  sessionStatus(t: AgentWorkTarget): Promise<AgentWorkResult<AgentWorkSessionStatus>>
  signIn(t: AgentWorkTarget): Promise<AgentWorkResult<{ opened: true }>>
}

/**
 * IPC-facing handlers. Each call is bound to one card's session; the project id is validated before
 * it reaches a session name. Outcomes are logged WITHOUT task text, cookies or tokens.
 */
export function createAgentWorkHandlers(deps: AgentWorkHandlerDeps): AgentWorkHandlers {
  const now = deps.now ?? (() => new Date())

  const profileOf = async (projectId: string): Promise<string | undefined> => {
    try {
      const id = await deps.profileIdFor?.(projectId)
      return id && PROJECT_ID.test(id) ? id : undefined
    } catch {
      return undefined // lookup failed: use the card's own session rather than failing the call
    }
  }

  const clientFor = async (projectId: string): Promise<ReturnType<typeof createPortalClient> | null> =>
    PROJECT_ID.test(projectId ?? '') ? createPortalClient({ fetch: deps.fetchFor(projectId, await profileOf(projectId)) }) : null

  const logOutcome = (op: string, projectId: string, r: AgentWorkResult<unknown>, extra?: Record<string, unknown>): void => {
    if (r.ok) deps.log.info(`[agentwork] ${op} ok`, { projectId, ...extra })
    else deps.log.warn(`[agentwork] ${op} failed`, { projectId, reason: r.reason, status: r.status, ...extra })
  }

  async function run<T>(
    op: string,
    t: AgentWorkTarget,
    call: (c: ReturnType<typeof createPortalClient>) => Promise<AgentWorkResult<T>>,
    extra?: Record<string, unknown>
  ): Promise<AgentWorkResult<T>> {
    const client = await clientFor(t?.projectId)
    if (!client) return invalid('The card id is not valid.')
    const r = await call(client)
    logOutcome(op, t.projectId, r, extra)
    return r
  }

  return {
    health: (t) => run('health', t, (c) => c.health(t.baseUrl)),
    listAgents: (t) => run('listAgents', t, (c) => c.listAgents(t.baseUrl)),
    dispatch: (r) => run('dispatch', r, (c) => c.dispatchQuery(r), { auditId: r.auditId }),
    sessionEvents: (r) => run('sessionEvents', r, (c) => c.getSessionEvents(r)),
    createAgent: (r) => run('createAgent', r, (c) => c.createAgent(r)),

    async sessionStatus(t) {
      const r = await run('sessionStatus', t, (c) => c.listAgents(t.baseUrl))
      const checkedAt = now().toISOString()
      if (r.ok) return { ok: true, state: 'ready', checkedAt }
      if (r.reason === 'signed_out') return { ok: true, state: 'signed_out', checkedAt }
      if (r.reason === 'unreachable' || r.reason === 'timeout') return { ok: true, state: 'unreachable', checkedAt }
      return r
    },

    async signIn(t) {
      if (!PROJECT_ID.test(t?.projectId ?? '')) return invalid('The card id is not valid.')
      const base = resolveBaseUrl(t.baseUrl)
      if (!base.ok) return invalid(base.message)
      await deps.openSignIn(t.projectId, base.url, await profileOf(t.projectId))
      deps.log.info('[agentwork] sign-in window opened', { projectId: t.projectId })
      return { ok: true, opened: true }
    }
  }
}
