import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { NimProviderFn } from '../xomni-voice/groq-voice'
import type { XomniVoiceStore } from '../xomni-voice/store'
import { runStreamingVoiceTurn } from '../xomni-voice/stream-turn'
import { buildVoiceCardContext } from '../xomni-voice/voice-context'
import { WEB_COMPANION_HTML } from './html'
import type { StoredWebConv, WebCompanionStore } from './store'

export interface WebCompanionDeps {
  store: WebCompanionStore
  voiceStore: XomniVoiceStore
  userData: string
  nimProvider?: NimProviderFn
  onSyncToElectron?: (key: string, convs: StoredWebConv[]) => void
}

const sseClients = new Set<ServerResponse>()
let activeServer: Server | null = null
let activePort = 0

export function broadcastWebCompanionEvent(key: string): void {
  const payload = `data: ${JSON.stringify({ key, ts: Date.now() })}\n\n`
  for (const res of sseClients) {
    try { res.write(payload) } catch { sseClients.delete(res) }
  }
}

const readJson = (req: IncomingMessage): Promise<Record<string, unknown>> =>
  new Promise((resolve) => {
    let body = ''
    req.on('data', (c) => { body += c })
    req.on('end', () => { try { resolve(JSON.parse(body || '{}') as Record<string, unknown>) } catch { resolve({}) } })
  })

const sendJson = (res: ServerResponse, status: number, data: unknown): void => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(data))
}

function upsertConv(
  store: WebCompanionStore,
  key: string,
  convId: string | undefined,
  mode: 'normal' | 'goals' | 'system',
  newMsgs: Array<{ mine: boolean; text: string; ai?: string }>
): { conv: StoredWebConv; all: StoredWebConv[] } {
  const all = store.readCardConvs(key)
  const now = Date.now()
  let conv = convId ? all.find((c) => c.id === convId) : undefined
  if (!conv) {
    const id = `c${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const firstUser = newMsgs.find((m) => m.mine)?.text ?? 'New chat'
    conv = { id, mode, title: firstUser.slice(0, 48) || 'New chat', createdAt: now, updatedAt: now, msgs: [] }
    all.unshift(conv)
  }
  let nextId = (conv.msgs.at(-1)?.id ?? 0) + 1
  for (const m of newMsgs) conv.msgs.push({ id: nextId++, mine: m.mine, text: m.text, ...(m.ai ? { ai: m.ai } : {}) })
  if (!conv.renamed && conv.msgs.some((m) => m.mine)) {
    const first = conv.msgs.find((m) => m.mine)?.text.replace(/\s+/g, ' ').trim() ?? 'New chat'
    conv.title = first.length > 48 ? `${first.slice(0, 47)}…` : first
  }
  conv.updatedAt = now
  const sorted = all.sort((a, b) => b.updatedAt - a.updatedAt)
  store.saveCardConvs(key, sorted)
  return { conv, all: sorted }
}

async function generateTextReply(
  deps: WebCompanionDeps,
  cardId: string | undefined,
  cardLabel: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  text: string
): Promise<string> {
  const ctx = await buildVoiceCardContext(deps.userData, cardId, text).catch(() => '')
  const sys = `You are Xomni inside Cosmic Browser (${cardLabel}). Answer clearly and concisely.${ctx ? `\n\n${ctx}` : ''}`
  const msgs: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: sys },
    ...history.slice(-8),
    { role: 'user', content: text }
  ]
  const provider = deps.nimProvider ? await deps.nimProvider() : null
  if (provider) {
    const out = await provider.chat(msgs, { maxTokens: 700, temperature: 0.35 })
    if (out.content?.trim()) return out.content.trim()
  }
  const groqKey = deps.voiceStore.readRaw().groqApiKey
  if (groqKey) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama-3.1-8b-instant', messages: msgs, max_tokens: 500, temperature: 0.35 })
    })
    if (r.ok) {
      const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> }
      const content = data.choices?.[0]?.message?.content?.trim()
      if (content) return content
    }
  }
  return 'No AI provider is ready right now.'
}

export function createWebCompanionServer(deps: WebCompanionDeps): Server {
  return createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0]
    if (req.method === 'GET' && path === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(WEB_COMPANION_HTML)
      return
    }
    if (req.method === 'GET' && path === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
      res.write(':\n\n')
      sseClients.add(res)
      req.on('close', () => sseClients.delete(res))
      return
    }
    if (req.method === 'GET' && path === '/api/state') {
      const allowedCards = deps.store.listAllowedCards()
      const convsByKey: Record<string, StoredWebConv[]> = {}
      for (const c of allowedCards) convsByKey[c.key] = deps.store.readCardConvs(c.key)
      sendJson(res, 200, { port: deps.store.getPort(), allowedCards, convsByKey })
      return
    }
    if (req.method === 'POST' && path === '/api/chat/new') {
      void readJson(req).then((body) => {
        const key = String(body.key ?? '')
        if (!deps.store.isAllowed(key)) { sendJson(res, 403, { error: 'Card not allowed in web companion' }); return }
        const mode = body.mode === 'goals' || body.mode === 'system' ? body.mode : 'normal'
        const { conv, all } = upsertConv(deps.store, key, undefined, mode, [])
        deps.onSyncToElectron?.(key, all)
        broadcastWebCompanionEvent(key)
        sendJson(res, 200, { conv })
      })
      return
    }
    if (req.method === 'POST' && path === '/api/chat/send') {
      void readJson(req).then(async (body) => {
        const key = String(body.key ?? '')
        const card = deps.store.listAllowedCards().find((c) => c.key === key)
        if (!card) { sendJson(res, 403, { error: 'Card not allowed in web companion' }); return }
        const text = String(body.text ?? '').trim()
        if (!text) { sendJson(res, 400, { error: 'Empty message' }); return }
        const mode = body.mode === 'goals' || body.mode === 'system' ? body.mode : 'normal'
        const existing = deps.store.readCardConvs(key).find((c) => c.id === String(body.convId ?? ''))
        const hist = (existing?.msgs ?? []).slice(-6).map((m) => ({ role: m.mine ? 'user' as const : 'assistant' as const, content: m.text }))
        const reply = await generateTextReply(deps, card.cardId, card.label, hist, text)
        const { conv, all } = upsertConv(deps.store, key, existing?.id, mode, [
          { mine: true, text },
          { mine: false, text: reply, ai: 'xomni' }
        ])
        deps.onSyncToElectron?.(key, all)
        broadcastWebCompanionEvent(key)
        sendJson(res, 200, { conv, reply })
      }).catch((e) => sendJson(res, 500, { error: e instanceof Error ? e.message : String(e) }))
      return
    }
    if (req.method === 'POST' && path === '/api/chat/voice') {
      void readJson(req).then(async (body) => {
        const key = String(body.key ?? '')
        const card = deps.store.listAllowedCards().find((c) => c.key === key)
        if (!card) { sendJson(res, 403, { error: 'Card not allowed in web companion' }); return }
        const audioBase64 = String(body.audioBase64 ?? '')
        const voice = typeof body.voice === 'string' ? body.voice : undefined
        const mode = body.mode === 'goals' || body.mode === 'system' ? body.mode : 'normal'
        const existing = deps.store.readCardConvs(key).find((c) => c.id === String(body.convId ?? ''))
        const hist = (existing?.msgs ?? []).slice(-6).map((m) => ({ role: m.mine ? 'user' as const : 'assistant' as const, content: m.text }))
        const audioChunks: Array<{ audioBase64: string; audioMime: string }> = []
        const result = await runStreamingVoiceTurn(
          deps.voiceStore,
          { audioBase64, mimeType: 'audio/wav', cardId: card.cardId, cardLabel: card.label, voice, history: hist },
          (ev) => { if (ev.type === 'audio' && ev.audioBase64 && ev.audioMime) audioChunks.push({ audioBase64: ev.audioBase64, audioMime: ev.audioMime }) },
          deps.nimProvider,
          undefined,
          deps.userData
        )
        const { conv, all } = upsertConv(deps.store, key, existing?.id, mode, [
          { mine: true, text: `🎙️ ${result.transcript}` },
          { mine: false, text: result.reply, ai: 'xomni' }
        ])
        deps.onSyncToElectron?.(key, all)
        broadcastWebCompanionEvent(key)
        sendJson(res, 200, { conv, transcript: result.transcript, reply: result.reply, audioChunks })
      }).catch((e) => sendJson(res, 500, { error: e instanceof Error ? e.message : String(e) }))
      return
    }
    sendJson(res, 404, { error: 'not_found' })
  })
}

export function startWebCompanionServer(deps: WebCompanionDeps): { port: number; url: string; running: boolean } {
  const port = deps.store.getPort()
  if (activeServer && activePort === port) return { port, url: `http://127.0.0.1:${port}`, running: true }
  if (activeServer) { try { activeServer.close() } catch { /* ignore */ } activeServer = null }
  activeServer = createWebCompanionServer(deps)
  activePort = port
  activeServer.on('error', () => { activeServer = null; activePort = 0 })
  activeServer.listen(port, '127.0.0.1')
  return { port, url: `http://127.0.0.1:${port}`, running: true }
}

export function getWebCompanionRuntime(): { port: number; url: string; running: boolean } {
  return { port: activePort || 47322, url: `http://127.0.0.1:${activePort || 47322}`, running: Boolean(activeServer) }
}
