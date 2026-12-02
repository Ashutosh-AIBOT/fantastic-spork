import type { IncomingMessage, ServerResponse } from 'node:http'
import type { CardControl } from './registry'
import type { ToolContext } from './types'

/** Finds a card by id for a `--card` session: its level and hierarchy path, or null when the app has never seen it. */
export type CardResolver = (cardId: string) => NonNullable<ToolContext['card']> | null | Promise<NonNullable<ToolContext['card']> | null>
const CARD_ID = /^[A-Za-z0-9:._/-]{1,300}$/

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
export function handleCardControlHttp(control: CardControl, req: IncomingMessage, res: ServerResponse, path: string, personId: string, resolveCard?: CardResolver): boolean {
  if (path !== '/api/mcp/tools' && path !== '/api/mcp/call') return false
  // P15: a session launched with --card <id> is scoped to that card; an unknown or malformed card is refused, never widened.
  const cardHeader = req.headers['x-mcp-card'] ? String(req.headers['x-mcp-card']) : null
  const hierHeader = String(req.headers['x-mcp-hierarchy'] ?? '')
  const resolveSessionCard = async (): Promise<ToolContext['card'] | 'invalid'> => {
    if (!cardHeader) return undefined
    const found = CARD_ID.test(cardHeader) ? await resolveCard?.(cardHeader) ?? null : null
    if (!found) { send(res, 404, { error: 'unknown_card: open the card once in the app so its place is known, then retry' }); return 'invalid' }
    const hierarchy = (hierHeader === 'observer' && found.level === 'L7') ? 'observer' : (hierHeader === 'identity' && found.level === 'L8') ? 'identity' : undefined
    return hierarchy ? { ...found, hierarchy } : found
  }
  if (path === '/api/mcp/tools' && req.method === 'GET') {
    void resolveSessionCard()
      .then((card) => { if (card !== 'invalid') send(res, 200, { tools: control.listFor({ card }) }) })
      .catch((e: unknown) => send(res, 500, { error: e instanceof Error ? e.message : String(e) }))
    return true
  }
  if (req.method !== 'POST') { send(res, 405, { error: 'method_not_allowed' }); return true }
  const agentHeader = String(req.headers['x-mcp-agent'] ?? 'agent')
  const caller = `mcp:${AGENT_NAME.test(agentHeader) ? agentHeader : 'agent'}`
  void resolveSessionCard()
    .then(async (card) => {
      if (card === 'invalid') return
      const b = ((await readBody(req)) ?? {}) as { name?: unknown; arguments?: unknown }
      if (typeof b.name !== 'string') { send(res, 400, { error: 'name is required' }); return }
      // A Profile Home session acts for that card's own person, whatever person the launcher named.
      const slug = card?.level === 'L11' ? /^vp-([a-z0-9-]+)-card-profilehome$/.exec(card.id)?.[1] : undefined
      send(res, 200, await control.call(b.name, b.arguments, { personId: slug ? `vp-person-${slug}` : personId, caller, ...(card ? { card } : {}) }))
    })
    .catch((e: unknown) => send(res, 400, { error: e instanceof Error ? e.message : String(e) }))
  return true
}
