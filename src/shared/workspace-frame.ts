import type { WorkItem } from './workspace'

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** A small, safe Markdown: headings, bullets, bold, paragraphs. Everything is escaped first; there are no links or images. */
export function mdToHtml(md: string): string {
  const out: string[] = []; let list = false
  const bold = (t: string): string => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  for (const raw of esc(md).split('\n')) {
    const line = raw.trimEnd()
    const li = /^\s*[-*]\s+(.*)$/.exec(line)
    if (li) { if (!list) { out.push('<ul>'); list = true } out.push(`<li>${bold(li[1]!)}</li>`); continue }
    if (list) { out.push('</ul>'); list = false }
    const h = /^(#{1,3})\s+(.*)$/.exec(line)
    if (h) out.push(`<h${h[1]!.length}>${bold(h[2]!)}</h${h[1]!.length}>`)
    else if (line) out.push(`<p>${bold(line)}</p>`)
  }
  if (list) out.push('</ul>')
  return out.join('\n')
}

/**
 * Runs inside the sandboxed frame (no network, no storage, no parent access). It asks the app for named values by postMessage
 * and fills `[data-bind="key"]` elements; `cosmic.get(key)` gives a promise for custom pages.
 */
const BRIDGE = `
const pending = new Map(); let n = 0
const cosmic = { get: (key) => new Promise((res) => { const id = ++n; pending.set(id, res); parent.postMessage({ cosmic: 'get', id, key }, '*') }) }
window.cosmic = cosmic
addEventListener('message', (e) => { const m = e.data; if (m && m.cosmic === 'value' && pending.has(m.id)) { pending.get(m.id)(m.value); pending.delete(m.id) } })
const show = (v) => Array.isArray(v) ? v.map((x) => typeof x === 'object' && x ? [x.title, x.org, x.status, x.score].filter((y) => y !== undefined && y !== null && y !== '').join(' · ') : String(x)).join('\\n') : v === null || v === undefined ? '' : String(v)
const fill = () => document.querySelectorAll('[data-bind]').forEach((el) => cosmic.get(el.getAttribute('data-bind')).then((v) => { el.textContent = show(v); if (Array.isArray(v)) el.style.whiteSpace = 'pre-line' }))
addEventListener('DOMContentLoaded', fill); setInterval(fill, 60000)
`
export const FRAME_CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'"
const BASE_CSS = ':root{color-scheme:light dark}body{font:14px/1.5 system-ui,sans-serif;margin:16px;color:CanvasText;background:Canvas}h1,h2,h3{margin:.6em 0 .3em}a{color:inherit}'

/** The full page the frame shows. Markdown becomes safe HTML; HTML is the agent's own, run in the sandbox under the CSP; JSON is shown as text. */
export function frameDoc(item: Pick<WorkItem, 'format' | 'body' | 'title'>): string {
  const body = item.format === 'md' ? mdToHtml(item.body) : item.format === 'json' ? `<pre>${esc(JSON.stringify(JSON.parse(item.body || 'null'), null, 2))}</pre>` : item.body
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}"><title>${esc(item.title)}</title><style>${BASE_CSS}</style></head><body>${body}<script>${BRIDGE}</script></body></html>`
}
