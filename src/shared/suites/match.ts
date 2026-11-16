import type { SiteSuiteManifest, SuiteUrlPattern } from './types'

/** Specificity of a pattern against a URL, or -1 when it does not match. Higher = more specific. */
export function scorePattern(pattern: SuiteUrlPattern, url: URL): number {
  const host = url.hostname.toLowerCase()
  let score: number
  if (pattern.host.startsWith('*.')) {
    const suffix = pattern.host.slice(1) // ".slack.com"
    if (!host.endsWith(suffix) || host.length <= suffix.length) return -1
    score = 500 + suffix.length
  } else {
    if (host !== pattern.host) return -1
    score = 1000
  }
  if (pattern.pathPrefix) {
    const prefix = pattern.pathPrefix.replace(/\/+$/, '')
    if (!(url.pathname === prefix || url.pathname.startsWith(prefix + '/'))) return -1
    score += prefix.length
  }
  return score
}

/** Parses what a person typed or what a tab holds; only http(s) addresses can match a suite. */
export function parseSuiteUrl(input: string): URL | null {
  const text = (input ?? '').trim()
  if (!text) return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
  try {
    const url = new URL(candidate)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

/** The suite that best owns this address, or null. Most specific pattern wins. */
export function matchSuite(suites: readonly SiteSuiteManifest[], input: string): SiteSuiteManifest | null {
  const url = parseSuiteUrl(input)
  if (!url) return null
  let best: { suite: SiteSuiteManifest; score: number } | null = null
  for (const suite of suites) {
    for (const p of suite.urlPatterns) {
      const score = scorePattern(p, url)
      if (score >= 0 && (!best || score > best.score)) best = { suite, score }
    }
  }
  return best?.suite ?? null
}
