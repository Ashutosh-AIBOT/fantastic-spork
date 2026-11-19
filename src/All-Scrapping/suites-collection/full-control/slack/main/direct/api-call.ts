// One authenticated call to the Slack Web API with the session token and cookie, inside the rate limiter.
import { reportSlackRateLimit, slackTokenKey, withSlackLimit } from '../api/slack-throttle'
import type { SlackSessionCredentials } from '../reader/session-token-extractor'

export async function callSlackApi(
  credentials: SlackSessionCredentials,
  method: string,
  params: Record<string, string>,
  signal?: AbortSignal
): Promise<any> {
  const token = credentials.token
  const cookie = credentials.cookie

  const bodyParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      bodyParams.append(key, value)
    }
  }

  return withSlackLimit(slackTokenKey(token), async () => {
    const res = await fetch(`https://slack.com/api/${method}`, {
      method: 'POST',
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        Cookie: `d=${cookie}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: bodyParams
    })

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('Retry-After') ?? '1')
      const waitMs = (Number.isFinite(retryAfter) ? Math.max(1, retryAfter) : 1) * 1000
      reportSlackRateLimit(slackTokenKey(token), waitMs)
      const err = new Error(`slack ${method}: ratelimited (429)`)
      ;(err as any).slackError = 'ratelimited'
      throw err
    }

    const body = (await res.json()) as any
    if (!body.ok) {
      const err = new Error(`slack ${method} failed: ${body.error || 'unknown_error'}`)
      ;(err as any).slackError = body.error
      throw err
    }
    return body
  })
}
