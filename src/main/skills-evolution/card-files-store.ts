import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import type { CardXomniFileEntry, CardXomniFileName, FileActor, McpSuggestionEntry } from './types'

export interface CardFilesDirs {
  xomniDir?: string
  guardrailsDir?: string
}

export const CORE_XOMNI_FILES: readonly CardXomniFileName[] = [
  'guardrails.md',
  'inherited-skills.md',
  'evening-issues.md',
  'focus-priorities.json',
  'custom-rules.md'
]

export const ALL_XOMNI_FILES: readonly CardXomniFileName[] = [...CORE_XOMNI_FILES, 'mcp-suggestions.md']

const FILE_META: Record<CardXomniFileName, { readOnlyForMcp: boolean; appendOnlyForMcp: boolean; description: string; defaultContent: string }> = {
  'guardrails.md': {
    readOnlyForMcp: true,
    appendOnlyForMcp: false,
    description: 'Local card guardrails & learned instructions (highest precedence, overrides inherited skills).',
    defaultContent: '# Card Guardrails\n- Stay strictly within card role, scope, and hierarchy.\n- Local Card Rules always override Inherited Parent Skills.\n'
  },
  'inherited-skills.md': {
    readOnlyForMcp: true,
    appendOnlyForMcp: false,
    description: 'Parent-distributed validated skills (lowest precedence; child can override or retire).',
    defaultContent: '# Inherited Parent Skills\n<!-- Lowest precedence: Local guardrails.md and custom-rules.md always win. -->\n'
  },
  'evening-issues.md': {
    readOnlyForMcp: true,
    appendOnlyForMcp: false,
    description: 'Daily evening log check results: issues detected, root causes, and fixes applied/proposed.',
    defaultContent: '# Evening Log Issues & Improvements\n'
  },
  'focus-priorities.json': {
    readOnlyForMcp: true,
    appendOnlyForMcp: false,
    description: 'Rolling focus score priorities and top active objectives for this card.',
    defaultContent: '{\n  "priorities": [],\n  "updatedAt": null\n}\n'
  },
  'custom-rules.md': {
    readOnlyForMcp: true,
    appendOnlyForMcp: false,
    description: 'User-authored custom rules and approved MCP suggestions for this card.',
    defaultContent: '# Custom Card Rules\n'
  },
  'mcp-suggestions.md': {
    readOnlyForMcp: false,
    appendOnlyForMcp: true,
    description: 'External MCP suggestion inbox (append-only for external agents; reviewed by Xomni).',
    defaultContent: '# External MCP Rule Suggestions\n<!-- Append-only inbox for external MCP agents. Xomni reviews and merges only useful rules. -->\n'
  }
}

export const safeCardId = (id: string): string => id.replace(/[^a-z0-9._-]/gi, '_').slice(0, 80) || 'default'
const baseXomniDir = (dirs?: CardFilesDirs): string => dirs?.xomniDir ?? join(homedir(), '.cosmic', 'card-xomni')
const baseGuardrailsDir = (dirs?: CardFilesDirs): string => dirs?.guardrailsDir ?? join(homedir(), '.cosmic', 'card-guardrails')

export function cardXomniDir(cardId: string, dirs?: CardFilesDirs): string {
  return join(baseXomniDir(dirs), safeCardId(cardId))
}

function assertValidFileName(filename: string): asserts filename is CardXomniFileName {
  if (!ALL_XOMNI_FILES.includes(filename as CardXomniFileName)) {
    throw new Error(`Invalid Xomni file "${filename}". Allowed: ${ALL_XOMNI_FILES.join(', ')}`)
  }
}

function resolveFilePath(cardId: string, filename: CardXomniFileName, dirs?: CardFilesDirs): string {
  const dir = cardXomniDir(cardId, dirs)
  return join(dir, filename)
}

function mirrorGuardrailPath(cardId: string, dirs?: CardFilesDirs): string {
  return join(baseGuardrailsDir(dirs), `${safeCardId(cardId)}.md`)
}

/** Lists all 6 Xomni workspace files for a card with MCP access metadata. */
export function listCardFiles(cardId: string, dirs?: CardFilesDirs): CardXomniFileEntry[] {
  return ALL_XOMNI_FILES.map((name) => {
    const filePath = resolveFilePath(cardId, name, dirs)
    const fallbackPath = name === 'guardrails.md' ? mirrorGuardrailPath(cardId, dirs) : null
    const actualPath = existsSync(filePath) ? filePath : fallbackPath && existsSync(fallbackPath) ? fallbackPath : null
    const stat = actualPath ? statSync(actualPath) : null
    const meta = FILE_META[name]
    return {
      name,
      readOnlyForMcp: meta.readOnlyForMcp,
      appendOnlyForMcp: meta.appendOnlyForMcp,
      exists: Boolean(actualPath),
      sizeBytes: stat?.size ?? 0,
      updatedAt: stat ? stat.mtime.toISOString() : null,
      description: meta.description
    }
  })
}

/** Reads a card's Xomni file (readable by UI, local Xomni, and external MCP). */
export function readCardFile(cardId: string, filename: string, dirs?: CardFilesDirs): { cardId: string; filename: CardXomniFileName; content: string; readOnlyForMcp: boolean; appendOnlyForMcp: boolean } {
  assertValidFileName(filename)
  const filePath = resolveFilePath(cardId, filename, dirs)
  let content: string | null = null
  if (existsSync(filePath)) {
    content = readFileSync(filePath, 'utf8')
  } else if (filename === 'guardrails.md') {
    const legacy = mirrorGuardrailPath(cardId, dirs)
    if (existsSync(legacy)) content = readFileSync(legacy, 'utf8')
  }
  const meta = FILE_META[filename]
  return {
    cardId,
    filename,
    content: content ?? meta.defaultContent,
    readOnlyForMcp: meta.readOnlyForMcp,
    appendOnlyForMcp: meta.appendOnlyForMcp
  }
}

/** Writes a card's Xomni file. External MCP callers are strictly blocked (403 read_only_for_mcp). */
export function writeCardFile(cardId: string, filename: string, content: string, actor: FileActor, dirs?: CardFilesDirs): { cardId: string; filename: CardXomniFileName; bytes: number; updatedAt: string } {
  assertValidFileName(filename)
  if (actor === 'external-mcp') {
    throw new Error(`403 read_only_for_mcp: External MCP agents cannot overwrite or delete ${filename}. Use xomni_suggest_rule to append to mcp-suggestions.md.`)
  }
  const dir = cardXomniDir(cardId, dirs)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const filePath = resolveFilePath(cardId, filename, dirs)
  atomicWriteFileSync(filePath, content, { mode: 0o600 })
  if (filename === 'guardrails.md') {
    const gDir = baseGuardrailsDir(dirs)
    mkdirSync(gDir, { recursive: true, mode: 0o700 })
    atomicWriteFileSync(mirrorGuardrailPath(cardId, dirs), content, { mode: 0o600 })
  }
  return { cardId, filename, bytes: Buffer.byteLength(content, 'utf8'), updatedAt: new Date().toISOString() }
}

/** Appends a structured suggestion to mcp-suggestions.md without modifying or removing existing rules. */
export function appendMcpSuggestion(
  cardId: string,
  suggestion: { rule: string; rationale?: string },
  callerAgent: string,
  dirs?: CardFilesDirs
): McpSuggestionEntry {
  const rule = suggestion.rule.trim()
  if (!rule) throw new Error('Suggestion rule cannot be empty.')
  const dir = cardXomniDir(cardId, dirs)
  mkdirSync(dir, { recursive: true, mode: 0o700 })

  const entry: McpSuggestionEntry = {
    id: `sug-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    callerAgent: callerAgent.trim() || 'external-mcp',
    at: new Date().toISOString(),
    rule: rule.slice(0, 1200),
    ...(suggestion.rationale?.trim() ? { rationale: suggestion.rationale.trim().slice(0, 600) } : {}),
    status: 'pending'
  }

  const current = readCardFile(cardId, 'mcp-suggestions.md', dirs).content
  const block = [
    `\n### [${entry.id}] ${entry.at} · by \`${entry.callerAgent}\` (status: pending)`,
    `- **Suggested rule**: ${entry.rule}`,
    ...(entry.rationale ? [`- **Rationale**: ${entry.rationale}`] : []),
    ''
  ].join('\n')
  atomicWriteFileSync(resolveFilePath(cardId, 'mcp-suggestions.md', dirs), `${current.trimEnd()}\n${block}`, { mode: 0o600 })

  const jsonPath = join(dir, 'mcp-suggestions.json')
  const existing = readMcpSuggestions(cardId, dirs)
  existing.push(entry)
  atomicWriteFileSync(jsonPath, JSON.stringify(existing.slice(-200), null, 2), { mode: 0o600 })
  return entry
}

export function readMcpSuggestions(cardId: string, dirs?: CardFilesDirs): McpSuggestionEntry[] {
  const jsonPath = join(cardXomniDir(cardId, dirs), 'mcp-suggestions.json')
  if (!existsSync(jsonPath)) return []
  try {
    const parsed = JSON.parse(readFileSync(jsonPath, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveMcpSuggestions(cardId: string, entries: McpSuggestionEntry[], dirs?: CardFilesDirs): void {
  const dir = cardXomniDir(cardId, dirs)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  atomicWriteFileSync(join(dir, 'mcp-suggestions.json'), JSON.stringify(entries.slice(-200), null, 2), { mode: 0o600 })
}
