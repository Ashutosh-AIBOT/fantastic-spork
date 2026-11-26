import { maskSecrets } from '../../../shared/secrets'
import type { CardControlDeps } from '../deps'
import type { CardTool, ToolContext } from '../types'

const agentOf = (ctx: ToolContext): string => ctx.caller.replace(/^mcp:/, '') || 'agent'
const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:|\[?fe80:)/i

/** Only plain public HTTPS: the key never goes to this laptop's own services, a LAN device, or over plain HTTP. */
export function allowedKeyUrl(raw: string): URL {
  let u: URL
  try { u = new URL(raw) } catch { throw new Error('use_key: url is not a valid URL') }
  if (u.protocol !== 'https:') throw new Error('use_key: only https:// URLs')
  if (PRIVATE_HOST.test(u.hostname) || u.username || u.password) throw new Error('use_key: local, private or credentialed hosts are refused')
  return u
}

function card(ctx: ToolContext): NonNullable<ToolContext['card']> {
  if (!ctx.card) throw new Error('not_a_card_session: keys are used by a card session (--card <id>)')
  return ctx.card
}

/** P16: agents use the keys granted to their card. The app makes the request with the key; the value stays in the app. */
export function keyTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'list_keys', title: 'Keys this card may use', tier: 'read', cardPack: true,
      description: 'The keys granted to this card (or inherited from a card above it): name, service, last 4 characters. Never the value.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => (d.keys ? d.keys.listFor(card(ctx).path).map((k) => ({ id: k.id, label: k.label, service: k.service, fingerprint: k.fingerprint, approvedForYou: k.approvedAgents.includes(agentOf(ctx)) })) : [])
    },
    {
      name: 'request_key_access', title: 'Ask to use a key', tier: 'approve', cardPack: true,
      description: 'First use of a key by this agent: waits for the person to approve it in the card (Permissions). After that, use_key works without asking.',
      input: { type: 'object', required: ['keyId', 'purpose'], properties: { keyId: { type: 'string', maxLength: 80 }, purpose: { type: 'string', maxLength: 300 }, cardId: { type: 'string', maxLength: 300, description: 'Filled in automatically.' } } },
      run: async (a, ctx) => {
        if (!d.keys) throw new Error('keys are not available')
        return d.keys.approveAgent(String(a.keyId), agentOf(ctx))
      }
    },
    {
      name: 'use_key', title: 'Use a key', tier: 'act', cardPack: true,
      description: 'Makes one HTTPS request with the key added by the app (header, default "Authorization: Bearer <key>") and returns the reply (masked, first 4000 characters). The key value is not returned, unless the person allowed this agent to receive it and reveal is true.',
      input: { type: 'object', required: ['keyId', 'purpose'], properties: {
        keyId: { type: 'string', maxLength: 80 }, purpose: { type: 'string', maxLength: 300 },
        url: { type: 'string', maxLength: 2000 }, method: { type: 'string', enum: ['GET', 'POST'] }, body: { type: 'string', maxLength: 20000 },
        header: { type: 'string', maxLength: 60, description: 'Header name for the key (default Authorization).' },
        scheme: { type: 'string', enum: ['Bearer', 'Token', 'none'] }, reveal: { type: 'boolean' }
      } },
      run: async (a, ctx) => {
        if (!d.keys) throw new Error('keys are not available')
        const c = card(ctx); const agent = agentOf(ctx)
        const { value, key } = d.keys.useFor(String(a.keyId), c.path, agent, c.id, String(a.purpose))
        if (a.reveal === true) {
          if (!key.revealTo.includes(agent)) throw new Error('reveal_not_allowed: the person has not allowed this agent to receive the key itself; use url instead')
          return { keyId: key.id, value }
        }
        if (typeof a.url !== 'string') throw new Error('use_key: give a url (or reveal: true when allowed)')
        const url = allowedKeyUrl(a.url)
        const header = typeof a.header === 'string' && /^[A-Za-z0-9-]{1,60}$/.test(a.header) ? a.header : 'Authorization'
        const scheme = a.scheme === 'none' ? '' : `${typeof a.scheme === 'string' ? a.scheme : 'Bearer'} `
        const res = await (d.keys.fetch ?? fetch)(url.toString(), { method: a.method === 'POST' ? 'POST' : 'GET', headers: { [header]: `${scheme}${value}`, ...(a.body ? { 'content-type': 'application/json' } : {}) }, body: a.method === 'POST' && typeof a.body === 'string' ? a.body : undefined, redirect: 'error' })
        const text = await res.text()
        return { status: res.status, body: maskSecrets(text.split(value).join('[REDACTED_KEY]')).slice(0, 4000) }
      }
    }
  ]
}
