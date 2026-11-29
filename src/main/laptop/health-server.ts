import { stageKey } from '../../shared/profile-schema'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { ASHUTOSH_ID } from '../../voidsplan'
import type { IncomingMessage as Req, ServerResponse } from 'node:http'
import { log } from '../logging'
import { checkCardToken } from './mcp-card-tokens'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { getPersonBrief, getPersonDataStore } from '../people'
import { analyzeLaptopWithNim } from './ai-analyze'
import { readLaptopHealth, readLaptopSecurity } from './platform'
import { cleanSafeCaches, readStorageAnalysis } from './storage'

export const HEALTH_PORT = 47321
const readJson = (req: IncomingMessage): Promise<Record<string, unknown>> => new Promise((resolve) => {
  let b = ''; req.on('data', (c) => { b += c }); req.on('end', () => { try { resolve(JSON.parse(b)) } catch { resolve({}) } })
})
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>System health</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:dark}body{margin:0;background:#17181d;color:#e8eaed;font:14px/1.5 system-ui,sans-serif;padding:24px;display:grid;gap:14px;max-width:980px;margin-inline:auto}
h1{margin:0;font-size:26px}small,.m{color:#8b8fa8}section{background:#202228;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:16px;display:grid;gap:8px}
.bar{height:8px;border-radius:99px;background:rgba(255,255,255,.08)}.bar i{display:block;height:100%;border-radius:99px}.row{display:flex;justify-content:space-between;gap:12px}
.bad{color:#fca5a5}.warn{color:#fde68a}.ok{color:#86efac}.chips span{display:inline-block;margin:2px 6px 2px 0;padding:2px 9px;border-radius:99px;background:rgba(148,163,184,.14)}.chips .f{background:rgba(34,197,94,.16);color:#86efac}</style></head>
<body><h1>🩺 System health</h1><small id="sub">Reading this laptop…</small><div id="app"></div>
<script>
const gb=b=>(b/1e9).toFixed(1)+' GB', tone=p=>p>=90?'#f87171':p>=75?'#fbbf24':'#34d399', esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const bar=(l,p,d)=>'<div><div class="row"><span>'+esc(l)+'</span><span class="m">'+esc(d)+'</span></div><div class="bar"><i style="width:'+Math.min(100,Math.max(0,p))+'%;background:'+tone(p)+'"></i></div></div>'
async function tick(){try{const h=await (await fetch('/health.json',{cache:'no-store'})).json();const mem=h.memTotal?Math.round(h.memUsed/h.memTotal*100):0
document.getElementById('sub').textContent=h.host+' · up '+Math.floor(h.uptimeSec/3600)+' h · load '+h.load.map(x=>x.toFixed(2)).join(' / ')+' on '+h.cores+' cores · updates every 3 s'
document.getElementById('app').innerHTML='<section>'+h.notes.map(n=>'<div class="'+n.level+'">'+(n.level==='ok'?'✓':n.level==='bad'?'✗':'!')+' '+esc(n.text)+'</div>').join('')+'</section>'
+'<section>'+bar('CPU',h.cpuPct??0,h.cpuPct==null?'measuring':h.cpuPct+'%')+bar('Memory',mem,gb(h.memUsed)+' of '+gb(h.memTotal))+(h.swapTotal?bar('Swap',Math.round(h.swapUsed/h.swapTotal*100),gb(h.swapUsed)+' of '+gb(h.swapTotal)):'')
+h.disks.map(d=>bar('Disk '+d.mount,d.pct,gb(d.used)+' of '+gb(d.size))).join('')+(h.gpu?bar('GPU '+h.gpu.name,h.gpu.util,h.gpu.util+'% · '+h.gpu.temp+'°C'):'')+(h.battery?bar('Battery',100-h.battery.pct,h.battery.pct+'% · '+h.battery.status):'')+'</section>'
+(h.temps.length?'<section class="chips">'+h.temps.map(t=>'<span style="color:'+tone(t.c)+'">'+esc(t.label)+' <b>'+t.c+'°C</b></span>').join('')+'</section>':'')
+'<section><b>Busiest programs</b>'+h.top.map(p=>'<div class="row"><span>'+esc(p.name)+'</span><span class="m">'+p.cpu+'% CPU · '+p.mem+'% memory</span></div>').join('')+'</section>'
+(h.failed.length||h.containers.length?'<section><b>Services and containers</b>'+h.failed.map(u=>'<div class="warn">! '+esc(u.unit)+' failed ('+u.scope+')</div>').join('')+h.containers.map(c=>'<div>'+esc(c.name)+' <span class="m">'+esc(c.status)+'</span></div>').join('')+'</section>':'')
+(h.ports.length?'<section><b>Programs listening on this laptop</b><div class="m">'+h.ports.map(p=>p.port+' '+esc(p.process)).join(' · ')+'</div></section>':'')
+'<section class="chips"><b>Linux tools used</b><div>'+h.tools.map(t=>'<span class="'+(t.found?'f':'')+'" title="'+esc(t.use)+'">'+(t.found?'✓':'–')+' '+esc(t.name)+'</span>').join('')+'</div></section>'
}catch(e){document.getElementById('sub').textContent='Could not read this laptop: '+e}}
tick();setInterval(tick,3000)
</script></body></html>`

let server: Server | null = null
let mcpToken = process.env.COSMIC_MCP_TOKEN || ''

/** The token MCP clients must send (made once, saved to ~/.cosmic-mcp.token with mode 600). */
export function ensureMcpToken(): string {
  if (!mcpToken) {
    mcpToken = randomBytes(32).toString('hex')
    try { atomicWriteFileSync(join(homedir(), '.cosmic-mcp.token'), mcpToken, { mode: 0o600 }) } catch { /* best-effort */ }
  }
  return mcpToken
}

function checkMcpAuth(req: IncomingMessage, target: string): { ok: true } | { ok: false; status: number; error: string } {
  const token = String(req.headers['x-mcp-token'] ?? '')
  const card = req.headers['x-mcp-card'] ? String(req.headers['x-mcp-card']) : null
  const mainOk = Boolean(mcpToken) && token.length === mcpToken.length && timingSafeEqual(Buffer.from(token), Buffer.from(mcpToken))
  // P15: a card's own token opens only that card's session (the main token opens any).
  if (!mainOk && !(card && target === '__card__' && checkCardToken(card, token))) return { ok: false, status: 401, error: 'unauthorized' }
  if (card && target === '__card__') return { ok: true } // scoped by the card (card-control checks every call against it)
  const scopedPerson = req.headers['x-mcp-person'] ? String(req.headers['x-mcp-person']) : null
  const scopeKind = req.headers['x-mcp-scope'] ? String(req.headers['x-mcp-scope']) : null
  if (scopedPerson && (scopeKind === 'profile' || scopeKind === 'card') && target !== scopedPerson) {
    return { ok: false, status: 403, error: 'scope_forbidden' }
  }
  return { ok: true }
}

/** Serves `/api/mcp/*` for an already-authenticated caller scoped to `personId`; returns false when the path is not its own. */
export type McpRoute = (req: Req, res: ServerResponse, path: string, personId: string) => boolean

/** The System health and card API page, served to this laptop only (127.0.0.1:47321). With `mcpRoute`, also the card-control API the MCP server forwards to. */
export function startHealthServer(mcpRoute?: McpRoute): void {
  if (server) return
  ensureMcpToken()
  server = createHealthServer(mcpRoute)
  server.on('error', (e) => { log.warn('health page could not start', { error: String(e) }); server = null })
  server.listen(HEALTH_PORT, '127.0.0.1')
}

/** The server itself, not yet listening (tests listen on a free port). Requests that need it check the MCP token. */
export function createHealthServer(mcpRoute?: McpRoute): Server {
  return createServer((req, res) => {
    const rawUrl = req.url ?? '/'
    const path = rawUrl.split('?')[0]
    const query = new URLSearchParams(rawUrl.includes('?') ? rawUrl.slice(rawUrl.indexOf('?') + 1) : '')
    const queryPerson = query.get('personId')
    if (path.startsWith('/api/mcp/')) {
      const person = String(req.headers['x-mcp-person'] ?? ASHUTOSH_ID)
      const auth = req.headers['x-mcp-card'] ? checkMcpAuth(req, '__card__') : checkMcpAuth(req, person)
      if (!auth.ok) { res.writeHead(auth.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: auth.error })); return }
      if (mcpRoute?.(req, res, path, person)) return
      res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"not_found"}'); return
    }
    if (req.method === 'POST') {
      void (async () => {
        const body = await readJson(req); const store = getPersonDataStore()
        const target = String(body.personId ?? queryPerson ?? ASHUTOSH_ID)
        if (path.startsWith('/api/profile/') || path === '/api/laptop/cleanup' || path === '/api/laptop/analyze') {
          const auth = checkMcpAuth(req, target)
          if (!auth.ok) { res.writeHead(auth.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: auth.error })); return }
        }
        if (path === '/api/profile/checkin' && store) {
          await store.addEntry(target, { kind: 'checkin', data: { note: String(body.note ?? 'Daily check-in via Agent') } })
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}'); return
        }
        if (path === '/api/profile/stage' && store && typeof body.stage === 'number') {
          if (body.target !== undefined) await store.setValue(target, stageKey(Number(body.stage), 'Target'), String(body.target))
          if (body.done !== undefined) await store.setValue(target, stageKey(Number(body.stage), 'Status'), body.done ? 'Done' : 'On track')
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}'); return
        }
        if (path === '/api/profile/target' && store) {
          await store.addEntry(target, { kind: 'target', data: { title: String(body.title ?? ''), deadline: String(body.deadline ?? '') } })
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}'); return
        }
        if (path === '/api/profile/try' && store) {
          await store.addEntry(target, { kind: 'try', data: { title: String(body.title ?? ''), result: String(body.result ?? '') } })
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}'); return
        }
        if (path === '/api/profile/chat' && store && body.message) {
          await store.addEntry(target, { kind: 'checkin', data: { note: `[Chat: ${body.sender ?? 'agent'}] ${body.message}` } })
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}'); return
        }
        if (path === '/api/laptop/cleanup') {
          const targets = Array.isArray(body.targets) ? body.targets.map(String) : undefined
          const out = await cleanSafeCaches(targets)
          res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out)); return
        }
        if (path === '/api/laptop/analyze') {
          const kind = body.kind === 'security' ? 'security' : 'storage'
          const data = kind === 'storage' ? await readStorageAnalysis() : await readLaptopSecurity()
          const analysis = await analyzeLaptopWithNim(kind, data)
          res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ analysis })); return
        }
        res.writeHead(404).end('{"error":"not_found"}')
      })().catch((err) => { res.writeHead(500).end(JSON.stringify({ error: String(err) })) }); return
    }
    if (req.method !== 'GET') { res.writeHead(405).end(); return }
    const target = queryPerson ?? ASHUTOSH_ID
    if (path === '/health.json') { void readLaptopHealth().then((h) => { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(h)) }).catch(() => { res.writeHead(500).end('{}') }); return }
    if (path === '/api/laptop/storage.json') { void readStorageAnalysis(query.get('force') === '1').then((s) => { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(s)) }).catch(() => { res.writeHead(500).end('{}') }); return }
    if (path === '/api/laptop/security.json') { void readLaptopSecurity().then((s) => { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(s)) }).catch(() => { res.writeHead(500).end('{}') }); return }
    if (path.startsWith('/api/profile/') || path === '/profile/context' || path === '/profile.json') {
      const auth = checkMcpAuth(req, target)
      if (!auth.ok) { res.writeHead(auth.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: auth.error })); return }
    }
    if (path === '/api/profile/context' || path === '/profile/context') { void getPersonBrief(target).then((ctx) => { res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'no-store' }).end(ctx) }).catch(() => { res.writeHead(500).end('') }); return }
    if (path === '/api/profile/data' || path === '/profile.json') { void (async () => { const data = await getPersonDataStore()?.get(target); res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(data ?? {})) })().catch(() => { res.writeHead(500).end('{}') }); return }
    if (path === '/api/profile/chats') { void (async () => { const store = getPersonDataStore(); const data = store ? await store.get(target) : null; const chats = (data?.entries ?? []).filter((e) => e.kind === 'checkin').slice(-20); res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(chats)) })().catch(() => { res.writeHead(500).end('[]') }); return }
    if (path === '/' || path === '/health') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(PAGE); return }
    res.writeHead(404).end()
  })
}
