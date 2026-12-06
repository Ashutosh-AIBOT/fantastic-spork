import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const LEGACY_MCP_SCRIPT = '/home/creator/Desktop/NewUniverse/agency-engine/packages/mcp/dist/index.js'

export const AGENCY_ENGINE_SERVER_KEY = 'agency-engine'

/** Where agency-engine's built MCP entrypoint is on this computer (sibling checkout, dev or packaged). */
export function agencyEngineMcpPath(cands: string[] = [
  resolve(process.cwd(), '..', 'agency-engine', 'packages', 'mcp', 'dist', 'index.js'),
  resolve(__dirname, '..', '..', '..', '..', 'agency-engine', 'packages', 'mcp', 'dist', 'index.js'),
  resolve(__dirname, '..', '..', '..', '..', '..', 'agency-engine', 'packages', 'mcp', 'dist', 'index.js')
], exists: (p: string) => boolean = existsSync): string {
  return cands.find((c) => c && exists(c)) ?? LEGACY_MCP_SCRIPT
}

/** agency-engine-core's HTTP server entrypoint lives next to the MCP package, under `../core/dist/server.js`. */
export function agencyEngineServerPath(mcpPath = agencyEngineMcpPath()): string {
  return join(dirname(dirname(dirname(mcpPath))), 'core', 'dist', 'server.js')
}

/**
 * P15-style "connect an agent" snippets for agency-engine (global — one tracker for every project, no
 * card/person scoping, unlike cosmic-card's per-card connect snippets in `mcp-connect.ts`).
 */
export function agencyEngineConnectSnippets(script = agencyEngineMcpPath()): { claude: string; agy: string; hermes: string; openclaw: string } {
  const q = (s: string): string => JSON.stringify(s)
  return {
    claude: `claude mcp add ${AGENCY_ENGINE_SERVER_KEY} -- node ${q(script)}`,
    agy: `agy mcp add ${AGENCY_ENGINE_SERVER_KEY} -- node ${q(script)}`,
    hermes: `mcp_servers:\n  ${AGENCY_ENGINE_SERVER_KEY.replace(/-/g, '_')}:\n    command: node\n    args:\n      - ${q(script)}\n`,
    openclaw: JSON.stringify({ mcpServers: { [AGENCY_ENGINE_SERVER_KEY]: { command: 'node', args: [script] } } }, null, 2)
  }
}
