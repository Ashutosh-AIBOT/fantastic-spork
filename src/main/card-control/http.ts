import type { IncomingMessage, ServerResponse } from 'node:http'
import type { CardControl } from './registry'

const MAX_BODY = 1_000_000
const AGENT_NAME = /^[a-z0-9][a-z0-9._-]{0,39}$/i

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BODY) { reject(new Error('body too large')); req.destroy(); return }
      chunks.push(c)
    })
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch { reject(new Error('body is not JSON')) } })
    req.on('error', reject)
  })
}

const send = (res: ServerResponse, status: number, body: unknown): void => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body))
}

/**
 * `GET /api/mcp/tools` and `POST /api/mcp/call` — what the MCP server forwards to. Returns false for other paths.
 * The caller has already checked the token; `personId` is the one the token's MCP server was launched for.
 * There is deliberately no route that approves an action: approval happens only in the card UI.
 */
export function handleCardControlHttp(control: CardControl, req: IncomingMessage, res: ServerResponse, path: string, personId: string): boolean {
  if (path === '/api/mcp/tools' && req.method === 'GET') { send(res, 200, { tools: control.list() }); return true }
  if (path !== '/api/mcp/call') return false
  if (req.method !== 'POST') { send(res, 405, { error: 'method_not_allowed' }); return true }
  const agentHeader = String(req.headers['x-mcp-agent'] ?? 'agent')
  const caller = `mcp:${AGENT_NAME.test(agentHeader) ? agentHeader : 'agent'}`
  void readBody(req)
    .then(async (body) => {
      const b = (body ?? {}) as { name?: unknown; arguments?: unknown }
      if (typeof b.name !== 'string') { send(res, 400, { error: 'name is required' }); return }
      send(res, 200, await control.call(b.name, b.arguments, { personId, caller }))
    })
    .catch((e: unknown) => send(res, 400, { error: e instanceof Error ? e.message : String(e) }))
  return true
}
