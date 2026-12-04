import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { appendMcpSuggestion, readCardFile, writeCardFile } from '../../../src/main/skills-evolution/card-files-store'
import { listEveningIssues, recordEveningIssue, reviewMcpSuggestions } from '../../../src/main/skills-evolution/evening-issues'
import { recordFocusDay } from '../../../src/main/skills-evolution/focus-tracker'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('Xomni Card Files MCP isolation, evening issues, and focus tracker', () => {
  it('blocks external MCP writes to core files while allowing append-only mcp-suggestions.md', async () => {
    const root = mkdtempSync(join(tmpdir(), 'xomni-files-'))
    temps.push(root)
    const dirs = { xomniDir: join(root, 'xomni'), guardrailsDir: join(root, 'guardrails') }

    expect(() => writeCardFile('card-1', 'guardrails.md', 'overwrite', 'external-mcp', dirs)).toThrow(/403 read_only_for_mcp/)
    const sug = appendMcpSuggestion('card-1', { rule: 'Prefer cached RAG before opening Playwright.', rationale: 'Saves latency' }, 'claude-mcp', dirs)
    expect(sug.status).toBe('pending')

    const reviewed = await reviewMcpSuggestions('card-1', () => ({ adopt: true, note: 'Useful' }), dirs)
    expect(reviewed.adopted).toHaveLength(1)
    expect(readCardFile('card-1', 'custom-rules.md', dirs).content).toContain('Prefer cached RAG before opening Playwright.')

    recordEveningIssue('card-1', { date: '2026-12-02', severity: 'medium', issue: 'Missing playwright dep', rootCause: 'Not in package.json', fixApplied: 'Installed playwright', status: 'fixed' }, dirs)
    expect(listEveningIssues('card-1', dirs)).toHaveLength(1)

    const focus = recordFocusDay('card-1', { date: '2026-12-02', focusScore: 84, completedTasks: 5, totalTasks: 6, blockers: 1 }, ['Finish MCP parity'], { ...dirs, focusDir: join(root, 'focus') })
    expect(focus.latestScore).toBe(84)
    expect(focus.priorities).toEqual(['Finish MCP parity'])
  })
})
