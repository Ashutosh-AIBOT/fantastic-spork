// One poller call to the Slack Web API: 20 s timeout, rate limiter, bounded 429 retries, scopes header.
import { reportSlackRateLimit, slackTokenKey, withSlackLimit } from '../api/slack-throttle'

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const SLACK_TIMEOUT_MS = 20_000
/** A 429 is retried at most this many times, then the sync fails cleanly. */
const MAX_RATE_LIMIT_RETRIES = 3

export interface SlackCallResult<T> {
  body: T
  /** x-oauth-scopes header, when Slack returns it. */
  scopes: string[] | null
}

function parseScopes(header: string | null): string[] | null {
  if (!header) return null
  const scopes = header
    .split(',')
    .map((scope) => scope.trim())
    .filter(Boolean)
  return scopes.length > 0 ? scopes : null
}

async function fetchSlack(
  method: string,
  token: string,
  params: Record<string, string>
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SLACK_TIMEOUT_MS)
  try {
    return await fetch(`https://slack.com/api/${method}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams(params)
    })
  } catch (err) {
    throw new Error(`slack ${method}: ${err instanceof Error ? err.message : 'request failed'}`)
  } finally {
    clearTimeout(timer)
  }
}

function rateLimitWaitMs(res: Response): number {
  const retryAfter = Number(res.headers.get('Retry-After') ?? '1')
  const waitSeconds = Number.isFinite(retryAfter) ? Math.min(60, Math.max(1, retryAfter)) : 1
  return waitSeconds * 1000
}

async function handleRateLimit<T extends { ok: boolean; error?: string }>(
  method: string,
  token: string,
  params: Record<string, string>,
  attempt: number,
  res: Response
): Promise<SlackCallResult<T>> {
  if (attempt >= MAX_RATE_LIMIT_RETRIES) {
    const err = new Error(`slack ${method}: still rate limited after ${attempt + 1} attempts`)
    ;(err as Error & { slackError?: string }).slackError = 'ratelimited'
    throw err
  }
  const waitMs = rateLimitWaitMs(res)
  // Every other caller on this token must also wait out the window.
  reportSlackRateLimit(slackTokenKey(token), waitMs)
  await sleep(waitMs)
  return callApiDetailed<T>(method, token, params, attempt + 1)
}

export async function callApiDetailed<T extends { ok: boolean; error?: string }>(
  method: string,
  token: string,
  params: Record<string, string>,
  attempt = 0
): Promise<SlackCallResult<T>> {
  const res = await withSlackLimit(slackTokenKey(token), () => fetchSlack(method, token, params))
  // A 429 status is a rate limit even when the body is not Slack's JSON error.
  if (res.status === 429) {
    return handleRateLimit<T>(method, token, params, attempt, res)
  }
  const body = (await res.json()) as T
  if (!body.ok) {
    if (body.error === 'ratelimited') {
      return handleRateLimit<T>(method, token, params, attempt, res)
    }
    const err = new Error(`slack ${method}: ${body.error}`)
    ;(err as Error & { slackError?: string }).slackError = body.error
    throw err
  }
  return { body, scopes: parseScopes(res.headers.get('x-oauth-scopes')) }
}

export async function callApi<T extends { ok: boolean; error?: string }>(
  method: string,
  token: string,
  params: Record<string, string>,
  attempt = 0
): Promise<T> {
  return (await callApiDetailed<T>(method, token, params, attempt)).body
}
