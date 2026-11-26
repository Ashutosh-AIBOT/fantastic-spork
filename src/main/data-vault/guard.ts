import { basename } from 'node:path'

/**
 * A second lock behind encryption: some things never leave the laptop at all, encrypted or not, because one leaked
 * vault key must not expose logins. Files are refused by name; text is checked for live credentials.
 */
const FORBIDDEN_NAMES: ReadonlyArray<[RegExp, string]> = [
  [/^\.env(\..*)?$/i, 'environment file (.env)'],
  [/^\.?(id_(rsa|dsa|ecdsa|ed25519))(\.pub)?$/, 'SSH key'],
  [/\.(pem|key|p12|pfx|jks|keystore|kdbx|gpg|asc)$/i, 'key or keystore file'],
  [/^(\.npmrc|\.pypirc|\.netrc|\.git-credentials|credentials(\.json)?|hosts\.yml|\.cosmic-mcp\.token)$/i, 'credentials file'],
  [/(^|[._-])(cookies?|login data|web data)([._-]|$)/i, 'browser session data']
]
const FORBIDDEN_DIRS = /(^|[\\/])(\.ssh|\.gnupg|\.config[\\/]gh|\.aws|\.kube|\.docker[\\/]config)([\\/]|$)/

/** Live credential shapes (GitHub, Hugging Face, OpenAI/Anthropic-style, Slack, Google, NVIDIA, AWS, private keys). */
export const SECRET_PATTERNS: readonly RegExp[] = [
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g, /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g, /\bhf_[A-Za-z0-9]{30,}\b/g, /\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}\b/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, /\bAIza[0-9A-Za-z_-]{35}\b/g, /\bnvapi-[A-Za-z0-9_-]{20,}\b/g, /\bAKIA[0-9A-Z]{16}\b/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g
]

/** Why a file must not be stored at all, or null when it may be. */
export function refusedPath(path: string): string | null {
  if (FORBIDDEN_DIRS.test(path)) return 'it is inside a keys/credentials folder'
  const name = basename(path)
  for (const [rx, what] of FORBIDDEN_NAMES) if (rx.test(name)) return `it is a ${what}`
  return null
}

/** Text with every credential replaced by [REDACTED]; `count` says how many were removed. */
export function redact(text: string): { text: string; count: number } {
  let count = 0
  let out = text
  for (const rx of SECRET_PATTERNS) out = out.replace(rx, () => { count++; return '[REDACTED]' })
  return { text: out, count }
}

const looksText = (b: Buffer): boolean => !b.subarray(0, 8000).includes(0)

/**
 * What may be stored for one file: refused by name, text with credentials redacted, or binary as is
 * (binary files are only accepted from sources that are known to hold no secrets).
 */
export function prepare(path: string, bytes: Buffer): { ok: true; bytes: Buffer; redacted: number } | { ok: false; why: string } {
  const why = refusedPath(path)
  if (why) return { ok: false, why }
  if (!looksText(bytes)) return { ok: true, bytes, redacted: 0 }
  const r = redact(bytes.toString('utf8'))
  return { ok: true, bytes: r.count ? Buffer.from(r.text, 'utf8') : bytes, redacted: r.count }
}
