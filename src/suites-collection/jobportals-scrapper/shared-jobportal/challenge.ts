export interface PageSnapshot { url: string; title: string; text: string }
export type ChallengeKind = 'captcha' | 'bot-check' | 'login-wall' | 'blocked' | null

const COMMON: Array<[ChallengeKind, RegExp]> = [
  ['captcha', /captcha|i'?m not a robot|recaptcha|hcaptcha|turnstile/i],
  ['bot-check', /just a moment|checking your browser|verify you are human|access denied|unusual traffic|cf-chl/i],
  ['blocked', /\b(403|429|520)\b.*(forbidden|too many requests|error)|temporarily blocked|rate limit/i]
]

/**
 * Is the page a bot check, a captcha or a block instead of real content? The run then stops and waits for the person; it never tries to get past it.
 * `extra` are the portal's own hints. A login wall is reported separately so the screen can ask the person to sign in.
 */
export function detectChallenge(page: PageSnapshot, extra: readonly RegExp[] = [], loginWall?: RegExp): ChallengeKind {
  const hay = `${page.title}\n${page.text.slice(0, 4000)}`
  for (const [kind, re] of COMMON) if (re.test(hay)) return kind
  if (extra.some((re) => re.test(hay) || re.test(page.url))) return 'bot-check'
  if (loginWall && loginWall.test(hay) && page.text.length < 3000) return 'login-wall'
  return null
}
