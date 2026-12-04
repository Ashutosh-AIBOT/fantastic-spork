import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import {
  cardXomniDir,
  readCardFile,
  readMcpSuggestions,
  saveMcpSuggestions,
  writeCardFile,
  type CardFilesDirs
} from './card-files-store'
import type { EveningIssueEntry, McpSuggestionEntry } from './types'

function issuesJsonPath(cardId: string, dirs?: CardFilesDirs): string {
  return join(cardXomniDir(cardId, dirs), 'evening-issues.json')
}

function renderIssuesMarkdown(entries: EveningIssueEntry[]): string {
  if (entries.length === 0) return '# Evening Log Issues & Improvements\n\nNo issues recorded yet.\n'
  const lines = ['# Evening Log Issues & Improvements', '']
  for (const e of [...entries].reverse()) {
    lines.push(`### [${e.id}] ${e.date} · ${e.severity.toUpperCase()} · status: ${e.status}`)
    lines.push(`- **Issue**: ${e.issue}`)
    lines.push(`- **Root Cause**: ${e.rootCause}`)
    if (e.fixApplied) lines.push(`- **Fix Applied**: ${e.fixApplied}`)
    if (e.fixProposed) lines.push(`- **Fix Proposed**: ${e.fixProposed}`)
    lines.push('')
  }
  return lines.join('\n')
}

/** Lists structured evening log issues & improvements for a card. */
export function listEveningIssues(cardId: string, dirs?: CardFilesDirs): EveningIssueEntry[] {
  const file = issuesJsonPath(cardId, dirs)
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** Records a new evening log issue/improvement into both `evening-issues.json` and `evening-issues.md`. */
export function recordEveningIssue(
  cardId: string,
  input: Omit<EveningIssueEntry, 'id'> & { id?: string },
  dirs?: CardFilesDirs
): EveningIssueEntry {
  const dir = cardXomniDir(cardId, dirs)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const entry: EveningIssueEntry = {
    id: input.id ?? `iss-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    date: input.date,
    severity: input.severity,
    issue: input.issue.trim(),
    rootCause: input.rootCause.trim(),
    ...(input.fixApplied ? { fixApplied: input.fixApplied.trim() } : {}),
    ...(input.fixProposed ? { fixProposed: input.fixProposed.trim() } : {}),
    status: input.status
  }
  const next = [...listEveningIssues(cardId, dirs), entry].slice(-200)
  atomicWriteFileSync(issuesJsonPath(cardId, dirs), JSON.stringify(next, null, 2), { mode: 0o600 })
  writeCardFile(cardId, 'evening-issues.md', renderIssuesMarkdown(next), 'xomni-local', dirs)
  return entry
}

/** Updates an evening issue status (e.g., fixed / dismissed). */
export function updateEveningIssueStatus(
  cardId: string,
  issueId: string,
  status: EveningIssueEntry['status'],
  fixApplied?: string,
  dirs?: CardFilesDirs
): EveningIssueEntry | null {
  const all = listEveningIssues(cardId, dirs)
  const target = all.find((i) => i.id === issueId)
  if (!target) return null
  const updated: EveningIssueEntry = { ...target, status, ...(fixApplied ? { fixApplied } : {}) }
  const next = all.map((i) => (i.id === issueId ? updated : i))
  atomicWriteFileSync(issuesJsonPath(cardId, dirs), JSON.stringify(next, null, 2), { mode: 0o600 })
  writeCardFile(cardId, 'evening-issues.md', renderIssuesMarkdown(next), 'xomni-local', dirs)
  return updated
}

/**
 * Evaluates pending external MCP suggestions in `mcp-suggestions.md`.
 * Xomni adopts only useful/required suggestions into `custom-rules.md` and marks each suggestion adopted/rejected.
 */
export async function reviewMcpSuggestions(
  cardId: string,
  evaluator: (s: McpSuggestionEntry) => Promise<{ adopt: boolean; note?: string }> | { adopt: boolean; note?: string },
  dirs?: CardFilesDirs
): Promise<{ adopted: McpSuggestionEntry[]; rejected: McpSuggestionEntry[] }> {
  const all = readMcpSuggestions(cardId, dirs)
  const adopted: McpSuggestionEntry[] = []
  const rejected: McpSuggestionEntry[] = []
  const next: McpSuggestionEntry[] = []

  for (const s of all) {
    if (s.status !== 'pending') {
      next.push(s)
      continue
    }
    const verdict = await evaluator(s)
    const updated: McpSuggestionEntry = {
      ...s,
      status: verdict.adopt ? 'adopted' : 'rejected',
      ...(verdict.note ? { decisionNote: verdict.note } : {})
    }
    next.push(updated)
    if (verdict.adopt) {
      adopted.push(updated)
      const cur = readCardFile(cardId, 'custom-rules.md', dirs).content
      const line = `- [${new Date().toISOString().slice(0, 10)}] (adopted from ${s.callerAgent}) ${s.rule}`
      writeCardFile(cardId, 'custom-rules.md', `${cur.trimEnd()}\n${line}\n`, 'xomni-local', dirs)
    } else {
      rejected.push(updated)
    }
  }

  saveMcpSuggestions(cardId, next, dirs)
  return { adopted, rejected }
}
