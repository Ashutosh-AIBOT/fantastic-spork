/** The look of formatted answers, the "Show information" button and the page that shows how an answer was made. */
export const AGENT_ANSWER_CSS = `
.pa-ans{display:grid;gap:6px;line-height:1.55;font-size:13.5px}
.pa-ans a{color:var(--pa-accent);text-decoration:none}.pa-ans a:hover{text-decoration:underline}
.pa-p{margin:0}
.pa-grp{margin-top:8px;font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--pa-muted);padding-top:8px;border-top:1px solid var(--pa-line)}
.pa-li{display:flex;gap:8px;color:var(--pa-text)}.pa-li>span:first-child{color:var(--pa-muted)}
.pa-ans a.pa-link{display:grid;gap:2px;padding:9px 12px;border:1px solid var(--pa-line);border-radius:10px;background:rgba(255,255,255,.03);color:var(--pa-text)}
.pa-ans a.pa-link:hover{border-color:var(--pa-accent);text-decoration:none;background:rgba(255,255,255,.06)}
.pa-link-t{font-weight:600;color:var(--pa-text)}.pa-link-d{font-size:12.5px;color:var(--pa-muted)}.pa-link-s{font-size:11.5px;color:var(--pa-accent)}
.pa-info-btn{margin-top:10px;padding:5px 12px;border-radius:8px;border:1px solid var(--pa-line);background:transparent;color:var(--pa-muted);font:inherit;font-size:12px;cursor:pointer}
.pa-info-btn:hover{color:var(--pa-text);border-color:var(--pa-muted)}
.pa-trace{position:fixed;inset:112px 0 0 0;z-index:46;background:var(--pa-bg);overflow:auto}
.pa-node{border:1px solid var(--pa-line);border-radius:12px;background:var(--pa-card);padding:14px 16px;display:grid;gap:10px}
.pa-kids{display:grid;gap:12px;margin-top:12px;margin-left:18px;padding-left:16px;border-left:2px solid var(--pa-line)}
.pa-lvl{display:inline-block;padding:1px 8px;border-radius:6px;font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;background:rgba(255,255,255,.07);color:var(--pa-muted)}
.pa-meta{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--pa-muted)}
.pa-label{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--pa-muted);margin-bottom:3px}
.pa-knows{font-size:12.5px;color:var(--pa-muted);line-height:1.5;white-space:pre-wrap}
.pa-hist{display:grid;gap:2px}
.pa-hist button{display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:var(--pa-text);font:inherit;font-size:12.5px;cursor:pointer}
.pa-hist button:hover{background:rgba(255,255,255,.06)}
.pa-hist small{display:block;color:var(--pa-muted)}
`
