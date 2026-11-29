import { readFileSync } from 'node:fs'
import { posix } from 'node:path'

/** Where the agent may and may not write (the rules file `agent-lane.policy.json`, itself protected). Deny always wins. */
export interface LanePolicy { version: number; allow: string[]; deny: string[]; protectedFiles: string[]; limits: { maxFiles: number; maxChangedLines: number } }

export function loadPolicy(file: string): LanePolicy {
  const p = JSON.parse(readFileSync(file, 'utf8')) as Partial<LanePolicy>
  const strs = (v: unknown): string[] => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? (v as string[]) : [])
  if (p.version !== 1 || !strs(p.allow).length) throw new Error('agent-lane policy is missing or invalid')
  return { version: 1, allow: strs(p.allow), deny: strs(p.deny), protectedFiles: strs(p.protectedFiles), limits: { maxFiles: Math.max(1, Number(p.limits?.maxFiles) || 8), maxChangedLines: Math.max(1, Number(p.limits?.maxChangedLines) || 400) } }
}

/** `**` = any depth, `*` = within one folder level, everything else literal. */
export function globToRegExp(glob: string): RegExp {
  const esc = (s: string): string => s.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  const body = glob.split('**').map((part) => esc(part).replace(/\*/g, '[^/]*')).join('.*')
  return new RegExp(`^${body}$`)
}

export type PathVerdict = { ok: true; path: string } | { ok: false; reason: string }

/** One changed path (as git reports it): inside the repo, not denied, and matching an allow rule. */
export function checkPath(raw: string, policy: LanePolicy): PathVerdict {
  if (!raw || raw.includes('\0') || raw.includes('\\')) return { ok: false, reason: `bad path "${raw}"` }
  if (raw.startsWith('/') || /^[a-zA-Z]:/.test(raw)) return { ok: false, reason: `absolute path "${raw}"` }
  const p = posix.normalize(raw)
  if (p === '..' || p.startsWith('../') || p.split('/').includes('..')) return { ok: false, reason: `path leaves the repo: ${raw}` }
  if (policy.deny.some((g) => globToRegExp(g).test(p))) return { ok: false, reason: `${p} is protected (denied by policy)` }
  if (!policy.allow.some((g) => globToRegExp(g).test(p))) return { ok: false, reason: `${p} is outside the allowed areas` }
  return { ok: true, path: p }
}
