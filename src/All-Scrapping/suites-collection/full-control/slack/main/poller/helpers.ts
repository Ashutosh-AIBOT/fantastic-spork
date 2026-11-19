// Two pure helpers: is an error a dead token, and the archive link Slack uses for a message.

/** Slack errors whose only fix is reconnecting the token. */
const SLACK_RECONNECT_ERRORS = new Set([
  'invalid_auth',
  'not_authed',
  'token_revoked',
  'account_inactive'
])

/** True when a poller error means "the token is dead" (never for network blips). */
export function isSlackAuthFailure(err: unknown): boolean {
  const slackError = (err as (Error & { slackError?: string }) | undefined)?.slackError
  return slackError !== undefined && SLACK_RECONNECT_ERRORS.has(slackError)
}

/** Build the canonical archive link Slack itself uses for a message. */
export function slackPermalink(
  teamUrl: string | null,
  channelId: string,
  ts: string
): string | undefined {
  if (!teamUrl) return undefined
  const base = teamUrl.replace(/\/+$/, '')
  if (!base) return undefined
  return `${base}/archives/${channelId}/p${ts.replace('.', '')}`
}
