import type { CardTool } from '../types'
import { appendMcpSuggestion, listCardFiles, readCardFile } from '../../skills-evolution/card-files-store'

/**
 * Strict MCP File Access Control for each card's Xomni files (`~/.cosmic/card-xomni/<cardId>/`):
 * - `xomni_files_list` & `xomni_file_read`: external MCP agents can READ all card Xomni files.
 * - Core files (`guardrails.md`, `inherited-skills.md`, `evening-issues.md`, `focus-priorities.json`, `custom-rules.md`)
 *   are strictly READ-ONLY to external MCP callers (no overwrite/delete MCP tool exists).
 * - `xomni_suggest_rule`: external MCP agents can ONLY append structured suggestions to `mcp-suggestions.md`.
 */
export function xomniFilesTools(): CardTool[] {
  return [
    {
      name: 'xomni_files_list',
      title: 'List this card’s Xomni agent files (read-only for MCP)',
      tier: 'read',
      cardPack: true,
      description: 'Lists all Xomni workspace files for this card and their MCP access mode (read-only core vs append-only mcp-suggestions.md).',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => {
        const cardId = ctx.card?.id ?? ctx.personId
        return { cardId, files: listCardFiles(cardId) }
      }
    },
    {
      name: 'xomni_file_read',
      title: 'Read one of this card’s Xomni agent files',
      tier: 'read',
      cardPack: true,
      description: 'Reads any Xomni file of this card (guardrails.md, inherited-skills.md, evening-issues.md, focus-priorities.json, custom-rules.md, mcp-suggestions.md). Core files are strictly read-only to external MCP.',
      input: {
        type: 'object',
        properties: { filename: { type: 'string', description: 'One of guardrails.md, inherited-skills.md, evening-issues.md, focus-priorities.json, custom-rules.md, mcp-suggestions.md' } },
        required: ['filename']
      },
      run: async (a, ctx) => {
        const cardId = ctx.card?.id ?? ctx.personId
        return readCardFile(cardId, String(a.filename ?? ''))
      }
    },
    {
      name: 'xomni_suggest_rule',
      title: 'Suggest a rule/improvement for Xomni review (append-only)',
      tier: 'write',
      cardPack: true,
      description: 'Appends a suggested rule or improvement to mcp-suggestions.md without overwriting or deleting any existing rules. Xomni evaluates suggestions and adopts only what is required and useful.',
      input: {
        type: 'object',
        properties: {
          rule: { type: 'string', description: 'Proposed rule or improvement' },
          rationale: { type: 'string', description: 'Evidence or reason why this helps' }
        },
        required: ['rule']
      },
      run: async (a, ctx) => {
        const cardId = ctx.card?.id ?? ctx.personId
        return appendMcpSuggestion(
          cardId,
          { rule: String(a.rule ?? ''), rationale: typeof a.rationale === 'string' ? a.rationale : undefined },
          ctx.caller || 'external-mcp'
        )
      }
    }
  ]
}
