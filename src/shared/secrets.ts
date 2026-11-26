/** The one list of live-credential shapes: used to mask findings, AI prompts, logs and vault uploads. */
export const SECRET_RULES: ReadonlyArray<[RegExp, string]> = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]'],
  [/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{12,}\b/g, '[REDACTED_GH_TOKEN]'],
  [/\bgithub_pat_[A-Za-z0-9_]{16,}\b/g, '[REDACTED_GH_PAT]'],
  [/\bhf_[A-Za-z0-9]{30,}\b/g, '[REDACTED_HF_TOKEN]'],
  [/\bnvapi-[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_NIM_KEY]'],
  [/\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, '[REDACTED_SLACK_TOKEN]'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/g, '[REDACTED_GOOGLE_KEY]'],
  [/\bAKIA[0-9A-Z]{16,}\b/g, '[REDACTED_AWS_KEY]'],
  [/\bBearer\s+[A-Za-z0-9._-]{12,}/gi, 'Bearer [REDACTED_TOKEN]'],
  [/(api[_-]?key|token|secret|password)\s*[:=]\s*['"]?(?!\[REDACTED)[^\s'"]{8,}['"]?/gi, '$1=[REDACTED]']
]

/** Exact values the person saved as keys (P16): masked wherever they appear, whatever their shape. Filled in main only. */
const KNOWN = new Set<string>()
export function registerKnownSecret(value: string): void { if (value && value.length >= 6) KNOWN.add(value) }
export function forgetKnownSecret(value: string): void { KNOWN.delete(value) }
const maskKnown = (t: string): string => { let out = t; for (const v of KNOWN) if (out.includes(v)) out = out.split(v).join('[REDACTED_KEY]'); return out }

/** Text with every credential replaced by a label saying what was removed. */
export function maskSecrets(text: string): string {
  return SECRET_RULES.reduce((t, [rx, label]) => t.replace(rx, label), maskKnown(text))
}

/** Text with every credential replaced by `with`, and how many were removed. */
export function redactSecrets(text: string, withText = '[REDACTED]'): { text: string; count: number } {
  let count = 0
  for (const v of KNOWN) count += text.split(v).length - 1
  const known = maskKnown(text)
  const out = SECRET_RULES.reduce((t, [rx, label]) => t.replace(rx, (...m: string[]) => { count++; return label.startsWith('$1') ? `${m[1]}=${withText}` : label.startsWith('Bearer') ? `Bearer ${withText}` : withText }), known)
  return { text: out, count }
}
