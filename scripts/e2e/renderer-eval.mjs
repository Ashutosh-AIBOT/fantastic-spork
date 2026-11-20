// Evaluates JS in the app screen through the Chromium debug port (start the app with --remote-debugging-port=9333). usage: node scripts/e2e/renderer-eval.mjs <urlPart> "<js>|@file" [shot.png]
import { writeFileSync, readFileSync } from 'node:fs'
const [, , part, exprArg, shot] = process.argv
const list = await (await fetch('http://127.0.0.1:9333/json')).json()
const t = list.find((x) => x.url.includes(part)) ?? list[0]
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const expr = exprArg.startsWith('@') ? readFileSync(exprArg.slice(1), 'utf8') : exprArg
const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
console.log(JSON.stringify(r.result?.result?.value ?? r.result, null, 1)?.slice(0, 4000))
if (shot) { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot, Buffer.from(s.result.data, 'base64')) }
ws.close()
