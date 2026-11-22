/** Sidebar sections that minimise, agent codes, and the quiet tool-call line in the chat. */
export const AGENT_TOOLS_CSS = `
.cx-panel{border-bottom:1px solid var(--pa-line);padding:4px 0 10px;margin-bottom:6px}
.cx-panel:last-child{border-bottom:0}
.cx-panel-h{display:flex;align-items:center;gap:8px;width:100%;padding:8px 2px;border:0;background:transparent;color:var(--pa-text);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:left}
.cx-panel-h:hover .cx-panel-t{color:var(--pa-accent)}
.cx-panel-h small{margin-left:auto;color:var(--pa-muted);font-weight:400}
.cx-panel-b{padding:2px 0 4px}
.cx-chev{display:inline-block;width:12px;color:var(--pa-muted);font-size:11px}
.pa-code{display:inline-block;padding:0 6px;margin-right:6px;border-radius:5px;border:1px solid var(--pa-line);font:600 11px/18px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--pa-accent);background:rgba(255,255,255,.04);flex:none}
.cx-calls{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cx-calls li{display:grid;gap:2px}
.cx-calls code{font:12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--pa-text);overflow-wrap:anywhere}
.cx-calls small{color:var(--pa-muted);font-size:11.5px}
.pa-tools{margin:0 0 8px;font-size:12.5px}
.pa-tools summary{display:inline-flex;align-items:center;gap:6px;cursor:pointer;list-style:none;color:var(--pa-muted);padding:3px 8px 3px 4px;border-radius:7px}
.pa-tools summary::-webkit-details-marker{display:none}
.pa-tools summary:hover{background:rgba(255,255,255,.06);color:var(--pa-text)}
.pa-tools[open] .cx-chev{transform:rotate(90deg)}
.pa-tools ul{list-style:none;margin:6px 0 4px 6px;padding:0 0 0 12px;border-left:2px solid var(--pa-line);display:grid;gap:6px;color:var(--pa-muted)}
.pa-tools li b{color:var(--pa-text);font-weight:600}.pa-tools li.bad{color:var(--pa-bad)}
.pa-tools .pa-t{font-size:12px;margin-left:6px}
.pa-tools ul ul{margin:4px 0 2px 8px}
.pa-tools li details>summary{display:flex;align-items:baseline;gap:6px;padding:2px 4px;border-radius:6px;flex-wrap:wrap}
.pa-tools li details[open]>summary .cx-chev{transform:rotate(90deg)}
.pa-call-body{margin:4px 0 8px 18px;padding:8px 12px;border:1px solid var(--pa-line);border-radius:10px;color:var(--pa-text)}
.pa-call-q{margin-bottom:6px;font-size:12px;color:var(--pa-muted)}
.pa-tools-bar{margin:6px 0 0 6px}
`
