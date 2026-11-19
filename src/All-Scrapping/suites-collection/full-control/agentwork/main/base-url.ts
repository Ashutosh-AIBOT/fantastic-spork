import { DEFAULT_AGENTWORK_URL } from '../../../../../shared/contracts/agentwork'

export type BaseUrlResult = { ok: true; url: string } | { ok: false; message: string }

/**
 * Normalises a portal base URL. Only https is accepted (plain http only for localhost, for local
 * self-hosting), no embedded credentials, and path/query/hash are dropped so a caller can never
 * point a request at another route of the host through the base URL.
 */
export function resolveBaseUrl(raw?: string): BaseUrlResult {
  const text = (raw ?? '').trim() || DEFAULT_AGENTWORK_URL
  let parsed: URL
  try {
    parsed = new URL(text)
  } catch {
    return { ok: false, message: 'The AgentWork address is not a valid URL.' }
  }
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && local)) {
    return { ok: false, message: 'The AgentWork address must start with https://.' }
  }
  if (parsed.username || parsed.password) {
    return { ok: false, message: 'The AgentWork address must not contain a username or password.' }
  }
  return { ok: true, url: parsed.origin }
}
