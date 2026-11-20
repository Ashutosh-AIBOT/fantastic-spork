// Evaluates an expression in the Electron main process through the Node inspector (start the app with --inspect=9229).
// usage: node scripts/e2e/main-eval.mjs "<expression using electron>"
const [, , expr] = process.argv
const list = await (await fetch('http://127.0.0.1:9229/json')).json()
const ws = new WebSocket(list[0].webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
const wrapped = `(() => { const electron = process.mainModule ? process.mainModule.require('electron') : require('electron'); return (${expr}) })()`
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: wrapped, returnByValue: true, awaitPromise: true } }))
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id === 1) { console.log(JSON.stringify(m.result?.result?.value ?? m.result, null, 1)); ws.close() } })
