import type { AgentWorkAgent, AgentWorkEvent } from '../../../../../shared/contracts/agentwork'

/** Turn what the portal sent into the app's own types. Anything missing gets a plain fallback. */
type Rec = Record<string, unknown>
export const asRec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {})
export const str = (v: unknown, fallback = ''): string => (typeof v === 'string' && v.trim() ? v : fallback)

export function toAgent(raw: unknown): AgentWorkAgent {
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

export function toEvent(raw: unknown): AgentWorkEvent {
  const e = asRec(raw)
  return {
    type: str(e.type, 'event'),
    message: str(e.message, str(e.text, '')),
    timestamp: str(e.timestamp, str(e.created_at, ''))
  }
}
