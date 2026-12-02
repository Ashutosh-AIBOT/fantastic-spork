import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const LEGACY_SCRIPT = '/home/creator/Desktop/NewUniverse/Cosmic-Browser/scripts/cosmic-card-mcp.mjs'

/** Where the MCP forwarder script is on this computer (dev checkout or packaged app), any OS. */
export function mcpScriptPath(cands: string[] = [
  join(process.cwd(), 'scripts', 'cosmic-card-mcp.mjs'),
  resolve(__dirname, '..', '..', 'scripts', 'cosmic-card-mcp.mjs'),
  resolve(__dirname, '..', '..', '..', 'scripts', 'cosmic-card-mcp.mjs'),
  join(process.resourcesPath ?? '', 'scripts', 'cosmic-card-mcp.mjs')
], exists: (p: string) => boolean = existsSync): string {
  return cands.find((c) => c && exists(c)) ?? LEGACY_SCRIPT
}

/** A short, config-safe server name for a card (`cosmic-l6-earth`). */
export const mcpServerName = (cardId: string): string => `cosmic-${cardId.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'card'}`

/**
 * P15 "connect an agent to this card": the exact config for Claude Code, Hermes and OpenClaw. Shown on the card's
 * MCP & access page for the person to copy; the app never edits those agents' files by itself. No token inside:
 * the forwarder reads it from its own file.
 */
function buildSnippets(name: string, extraArgs: string[], script: string): { claude: string; agy: string; hermes: string; openclaw: string } {
  const q = (s: string): string => JSON.stringify(s)
  const cliArgs = extraArgs.map(q).join(' ')
  const yamlArgs = extraArgs.map((a) => `      - ${q(a)}`).join('\n')
  return {
    claude: `claude mcp add ${name} -- node ${q(script)} ${cliArgs} --agent claude`,
    agy: `agy mcp add ${name} -- node ${q(script)} ${cliArgs} --agent agy`,
    hermes: `mcp_servers:\n  ${name.replace(/-/g, '_')}:\n    command: node\n    args:\n      - ${q(script)}\n${yamlArgs}\n      - --agent\n      - hermes\n`,
    openclaw: JSON.stringify({ mcpServers: { [name]: { command: 'node', args: [script, ...extraArgs, '--agent', 'openclaw'] } } }, null, 2)
  }
}

export function mcpConnectSnippets(cardId: string, script = mcpScriptPath()): { claude: string; agy: string; hermes: string; openclaw: string } {
  return buildSnippets(mcpServerName(cardId), ['--card', cardId], script)
}

/** Generates connection snippets for a Whole-Hierarchy Controller MCP (Observer L7 or Identity L8). */
export function mcpHierarchySnippets(cardId: string, role: 'observer' | 'identity', script = mcpScriptPath()): { claude: string; agy: string; hermes: string; openclaw: string } {
  const name = role === 'observer' ? 'cosmic-observer-controller' : 'cosmic-identity-controller'
  return buildSnippets(name, ['--card', cardId, '--hierarchy', role], script)
}
