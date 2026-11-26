import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const LEGACY_SCRIPT = '/home/creator/Desktop/Orbit-Dashboards/Cosmic-Browser/scripts/cosmic-card-mcp.mjs'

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
export function mcpConnectSnippets(cardId: string, script = mcpScriptPath()): { claude: string; hermes: string; openclaw: string } {
  const name = mcpServerName(cardId)
  const q = (s: string): string => JSON.stringify(s)
  return {
    claude: `claude mcp add ${name} -- node ${q(script)} --card ${q(cardId)} --agent claude`,
    hermes: `mcp_servers:\n  ${name.replace(/-/g, '_')}:\n    command: node\n    args:\n      - ${q(script)}\n      - --card\n      - ${q(cardId)}\n      - --agent\n      - hermes\n`,
    openclaw: JSON.stringify({ mcpServers: { [name]: { command: 'node', args: [script, '--card', cardId, '--agent', 'openclaw'] } } }, null, 2)
  }
}
