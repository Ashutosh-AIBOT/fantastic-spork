import type { AgentWorkFailure } from '../../../../../shared/contracts/agentwork'

export type PortalFetch = (url: string, init: RequestInit) => Promise<Response>

export interface PortalHttpOptions {
  fetch: PortalFetch
  timeoutMs?: number
}

export type PortalReply = { ok: true; body: unknown; status: number } | AgentWorkFailure

const DEFAULT_TIMEOUT_MS = 15_000

const fail = (reason: AgentWorkFailure['reason'], message: string, status?: number): AgentWorkFailure => ({
  ok: false,
  reason,
  message,
  ...(status === undefined ? {} : { status })
})

/** True when the response was bounced to a different host (typically the sign-in page). */
function redirectedAway(res: Response, requestUrl: string): boolean {
  if (!res.redirected || !res.url) return false
  try {
    return new URL(res.url).host !== new URL(requestUrl).host
  } catch {
    return false
  }
}

/**
 * One JSON request with a timeout. Every outcome is classified; nothing is ever turned into a
 * success that the portal did not report.
 */
export async function portalRequest(
  opts: PortalHttpOptions,
  method: 'GET' | 'POST',
  url: string,
  body?: unknown
): Promise<PortalReply> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  try {
    const res = await opts.fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal
    })
    if (res.status === 401 || res.status === 403 || redirectedAway(res, url)) {
      return fail('signed_out', 'Sign in to AgentWork to continue.', res.status)
    }
    if (!res.ok) {
      return fail('http_error', `AgentWork answered HTTP ${res.status}.`, res.status)
    }
    try {
      return { ok: true, body: await res.json(), status: res.status }
    } catch {
      return fail('bad_response', 'AgentWork returned a reply that is not valid JSON.', res.status)
    }
  } catch (err) {
    if (controller.signal.aborted) return fail('timeout', 'AgentWork did not answer in time.')
    return fail('unreachable', err instanceof Error ? err.message : 'AgentWork is unreachable.')
  } finally {
    clearTimeout(timer)
  }
}

export const portalFailure = fail
