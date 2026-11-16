import type {
  AgentWorkAgent,
  AgentWorkAgentList,
  AgentWorkCreated,
  AgentWorkCreateAgentRequest,
  AgentWorkDispatched,
  AgentWorkDispatchRequest,
  AgentWorkEvent,
  AgentWorkEventList,
  AgentWorkEventsRequest,
  AgentWorkHealth,
  AgentWorkResult
} from '../../shared/contracts/agentwork'
import { resolveBaseUrl } from './base-url'
import { portalFailure, portalRequest, type PortalFetch } from './portal-http'

type Rec = Record<string, unknown>
const asRec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {})
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' && v.trim() ? v : fallback)

const MAX_QUERY = 20_000
const SESSION_ID = /^[A-Za-z0-9._-]{1,128}$/

function toAgent(raw: unknown): AgentWorkAgent {
  const a = asRec(raw)
  const name = str(a.agent_name, str(a.name, 'Unnamed agent'))
  const online = Boolean(a.online)
  return {
    id: str(a.agent_id, str(a.id, `agent-${name}`)),
    name,
    label: str(a.label, name),
    purpose: str(a.purpose, str(a.description, 'AgentWork teammate')),
    role: str(a.role, 'custom'),
    online,
    presence: str(a.presence, online ? 'Online' : 'Offline'),
    deliveryMode: str(a.delivery_mode, 'queue'),
    provider: str(a.provider) || undefined
  }
}

function toEvent(raw: unknown): AgentWorkEvent {
  const e = asRec(raw)
  return {
    type: str(e.type, 'event'),
    message: str(e.message, str(e.text, '')),
    timestamp: str(e.timestamp, str(e.created_at, ''))
  }
}

export interface PortalClient {
  health(baseUrl?: string): Promise<AgentWorkResult<AgentWorkHealth>>
  listAgents(baseUrl?: string): Promise<AgentWorkResult<AgentWorkAgentList>>
  dispatchQuery(req: AgentWorkDispatchRequest): Promise<AgentWorkResult<AgentWorkDispatched>>
  getSessionEvents(req: AgentWorkEventsRequest): Promise<AgentWorkResult<AgentWorkEventList>>
  createAgent(req: AgentWorkCreateAgentRequest): Promise<AgentWorkResult<AgentWorkCreated>>
}

/** Client for the AgentWork portal API. `fetch` is the card session's fetch, so cookies stay per card. */
export function createPortalClient(opts: { fetch: PortalFetch; timeoutMs?: number; now?: () => number }): PortalClient {
  const now = opts.now ?? Date.now
  const http = { fetch: opts.fetch, timeoutMs: opts.timeoutMs }

  return {
    async health(baseUrl) {
      const base = resolveBaseUrl(baseUrl)
      if (!base.ok) return portalFailure('invalid_input', base.message)
      const url = `${base.url}/api/health`
      const start = now()
      const r = await portalRequest(http, 'GET', url)
      return r.ok ? { ok: true, url, latencyMs: now() - start } : r
    },

    async listAgents(baseUrl) {
      const base = resolveBaseUrl(baseUrl)
      if (!base.ok) return portalFailure('invalid_input', base.message)
      const r = await portalRequest(http, 'GET', `${base.url}/api/agent-directory`)
      if (!r.ok) return r
      const list = asRec(r.body).agents
      if (!Array.isArray(list)) return portalFailure('bad_response', 'AgentWork did not return an agent list.')
      return { ok: true, agents: list.map(toAgent) }
    },

    async dispatchQuery(req) {
      const base = resolveBaseUrl(req.baseUrl)
      if (!base.ok) return portalFailure('invalid_input', base.message)
      const query = (req.query ?? '').trim()
      if (!query) return portalFailure('invalid_input', 'The task text is empty.')
      if (query.length > MAX_QUERY) return portalFailure('invalid_input', `The task text is longer than ${MAX_QUERY} characters.`)
      const r = await portalRequest(http, 'POST', `${base.url}/api/query`, {
        query,
        agent_mode: 'multi-agent',
        delivery_mode: 'queue'
      })
      if (!r.ok) return r
      const b = asRec(r.body)
      const sessionId = str(b.session_id, str(b.sessionId))
      if (!sessionId) return portalFailure('bad_response', 'AgentWork accepted the task but returned no session id.')
      return { ok: true, sessionId, message: str(b.response, str(b.message)) }
    },

    async getSessionEvents(req) {
      const base = resolveBaseUrl(req.baseUrl)
      if (!base.ok) return portalFailure('invalid_input', base.message)
      if (!SESSION_ID.test(req.sessionId ?? '')) return portalFailure('invalid_input', 'The session id is not valid.')
      const r = await portalRequest(http, 'GET', `${base.url}/api/sessions/${encodeURIComponent(req.sessionId)}/events?limit=100`)
      if (!r.ok) return r
      const events = asRec(r.body).events
      if (!Array.isArray(events)) return portalFailure('bad_response', 'AgentWork did not return an event list.')
      return { ok: true, events: events.map(toEvent) }
    },

    async createAgent(req) {
      const base = resolveBaseUrl(req.baseUrl)
      if (!base.ok) return portalFailure('invalid_input', base.message)
      const name = (req.name ?? '').trim()
      if (!name || name.length > 80) return portalFailure('invalid_input', 'The agent name must be 1 to 80 characters.')
      const role = (req.role ?? '').trim() || 'custom'
      const r = await portalRequest(http, 'POST', `${base.url}/api/agent-profiles/work/projects`, {
        title: name,
        description: (req.systemPrompt ?? '').trim() || `Specialized agent for ${role}`,
        role
      })
      if (!r.ok) return r
      const b = asRec(r.body)
      const agentId = str(b.project_id, str(b.id))
      if (!agentId) return portalFailure('bad_response', 'AgentWork created the agent but returned no id.')
      return { ok: true, agentId }
    }
  }
}
