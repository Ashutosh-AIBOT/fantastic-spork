/** The look of the agent screens: uses the design system tokens for flat surfaces, thin borders, and single clay accent. Scoped by `pa-`. */
export const AGENT_PAGE_CSS = `
.pa-root{--pa-bg:var(--bg);--pa-card:var(--surface-1);--pa-line:var(--border);--pa-text:var(--text);--pa-muted:var(--text-muted);--pa-accent:var(--accent-text);--pa-accent-solid:var(--accent);--pa-accent-label:var(--accent-label);--pa-ok:var(--success);--pa-warn:var(--warning);--pa-bad:var(--danger);color:var(--pa-text)}
.pa-page{width:min(1180px,100%);margin:0 auto;padding:22px 28px 40px;display:grid;gap:18px;box-sizing:border-box}
.pa-top{display:flex;align-items:flex-start;gap:16px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--pa-line)}
.pa-top h2{margin:2px 0 0;font-family:var(--font-title);font-size:22px;font-weight:600;letter-spacing:-.005em}
.pa-crumb{font-size:12px;color:var(--pa-muted)}
.pa-top .pa-grow{flex:1;min-width:220px}
.pa-switch{display:inline-flex;padding:3px;border-radius:10px;background:var(--pa-card);border:1px solid var(--pa-line)}
.pa-switch button{padding:7px 16px;border:0;border-radius:7px;background:transparent;color:var(--pa-muted);font:inherit;font-size:13px;font-weight:500;cursor:pointer}
.pa-switch button:hover{color:var(--pa-text)}
.pa-switch button.on{background:var(--pa-accent-solid);color:var(--pa-accent-label);font-weight:600}
.pa-x{padding:7px 12px;border-radius:8px;border:1px solid var(--pa-line);background:transparent;color:var(--pa-muted);font:inherit;font-size:12.5px;cursor:pointer}
.pa-x:hover{color:var(--pa-text);border-color:var(--pa-muted)}
.pa-layout{display:grid;grid-template-columns:260px minmax(0,1fr);gap:18px;align-items:start}
@media (max-width:900px){.pa-layout{grid-template-columns:1fr}}
.pa-side{display:grid;gap:4px;position:sticky;top:0}
.pa-side h3,.pa-sec h3{margin:0 0 8px;font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--pa-muted)}
.pa-nav{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;padding:9px 12px;border:0;border-radius:8px;background:transparent;color:var(--pa-text);font:inherit;font-size:13.5px;text-align:left;cursor:pointer}
.pa-nav:hover{background:var(--pa-card)}
.pa-nav.on{background:var(--pa-card);box-shadow:inset 3px 0 0 var(--pa-accent-solid);font-weight:600}
.pa-nav small{color:var(--pa-muted);font-size:12px}
.pa-main{display:grid;gap:16px;min-width:0}
.pa-box{background:var(--pa-card);border:1px solid var(--pa-line);border-radius:12px;padding:18px 20px}
.pa-box h3{margin:0 0 6px;font-size:15px;font-weight:600}
.pa-sub{margin:0 0 14px;color:var(--pa-muted);font-size:13px;line-height:1.55}
.pa-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1px;background:var(--pa-line);border:1px solid var(--pa-line);border-radius:12px;overflow:hidden}
.pa-fact{background:var(--pa-card);padding:14px 16px}
.pa-fact b{display:block;font-size:22px;font-weight:600;line-height:1.2}
.pa-fact small{color:var(--pa-muted);font-size:12px}
.pa-table{width:100%;border-collapse:collapse;font-size:13.5px}
.pa-table th{text-align:left;font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--pa-muted);padding:0 12px 8px}
.pa-table td{padding:11px 12px;border-top:1px solid var(--pa-line);vertical-align:middle}
.pa-table tr:hover td{background:var(--hover)}
.pa-chip{display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:500;border:1px solid var(--pa-line);color:var(--pa-muted)}
.pa-chip::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.pa-chip.card,.pa-chip.tab{color:var(--pa-ok)}.pa-chip.global{color:var(--pa-warn)}.pa-chip.none{color:var(--pa-bad)}
.pa-btn{padding:6px 12px;border-radius:8px;border:1px solid var(--pa-line);background:transparent;color:var(--pa-text);font:inherit;font-size:12.5px;cursor:pointer}
.pa-btn:hover{border-color:var(--pa-muted)}
.pa-btn.primary{background:var(--pa-accent-solid);border-color:var(--pa-accent-solid);color:var(--pa-accent-label);font-weight:600}
.pa-btn:disabled{opacity:.5;cursor:default}
.pa-sites{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
.pa-sites li{padding:3px 10px;border-radius:6px;background:var(--surface-2);font-size:12.5px;color:var(--pa-text)}
.pa-search{width:100%;padding:8px 11px;border-radius:8px;border:1px solid var(--pa-line);background:var(--field);color:var(--pa-text);font:inherit;font-size:13px;box-sizing:border-box;margin-bottom:8px}
.pa-search:focus,.pa-form input:focus{outline:2px solid var(--pa-accent-solid);outline-offset:0}
.pa-dash{display:grid;grid-template-columns:260px minmax(0,1fr) 300px;gap:18px;align-items:start}
@media (max-width:1100px){.pa-dash{grid-template-columns:260px minmax(0,1fr)}.pa-dash .pa-act{grid-column:1/-1}}
@media (max-width:800px){.pa-dash{grid-template-columns:1fr}}
.pa-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:var(--pa-muted)}
.pa-dot.card,.pa-dot.tab{background:var(--pa-ok)}.pa-dot.global{background:var(--pa-warn)}.pa-dot.none{background:var(--pa-bad)}.pa-dot.busy{background:var(--pa-accent-solid)}
.pa-chat{display:flex;flex-direction:column;min-width:0;min-height:min(70vh,640px);height:100%}
.pa-chat-head{display:flex;gap:10px;align-items:center;padding-bottom:12px;border-bottom:1px solid var(--pa-line);font-size:14px}
.pa-mark{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;flex:none;font-size:12px;font-weight:700;background:var(--pa-accent-solid);color:var(--pa-accent-label)}
.pa-mark.big{width:44px;height:44px;font-size:19px}
.pa-hello{margin:auto;width:min(680px,100%);display:grid;justify-items:center;gap:10px;text-align:center;padding:24px 4px}
.pa-hello h3{margin:6px 0 0;font-family:var(--font-title);font-size:24px;font-weight:600;letter-spacing:-.01em}
.pa-hello p{margin:0 0 8px;color:var(--pa-muted);font-size:14px;line-height:1.55;max-width:56ch}
.pa-hello .pa-composer{width:100%;margin-top:6px}
.pa-thread{flex:1;min-height:0;display:flex;flex-direction:column;gap:22px;overflow-y:auto;overflow-x:hidden;padding:20px max(20px,calc((100% - 760px) / 2)) 12px;width:100%;margin:0;box-sizing:border-box}
.pa-row{display:flex;gap:12px;align-items:flex-start}
.pa-row.me{justify-content:flex-end}
.pa-row.me .pa-bub{max-width:80%;padding:10px 16px;border-radius:18px;background:var(--surface-2);line-height:1.55;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}
.pa-reply{flex:1;min-width:0;font-size:14px}
.pa-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
.pa-actions .pa-info-btn{margin-top:0}
.pa-note{font-size:11.5px;color:var(--pa-muted)}
.pa-dock{width:min(760px,100%);margin:0 auto;padding-top:8px;box-sizing:border-box}
.pa-composer{display:flex;align-items:flex-end;gap:8px;padding:10px 10px 10px 16px;border:1px solid var(--pa-line);border-radius:22px;background:var(--field);box-shadow:var(--shadow-sm);transition:border-color var(--dur-fast) var(--ease)}
.pa-composer:focus-within{border-color:var(--pa-accent-solid)}
.pa-composer textarea{flex:1;resize:none;border:0;outline:0;background:transparent;color:var(--pa-text);font:inherit;font-size:14.5px;line-height:1.5;padding:6px 0;max-height:180px}
.pa-send{width:34px;height:34px;border-radius:50%;border:0;background:var(--pa-accent-solid);color:var(--pa-accent-label);display:grid;place-items:center;cursor:pointer;flex:none}
.pa-send:disabled{opacity:.35;cursor:default}
.pa-sugg{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px}
.pa-sugg button{padding:7px 14px;border-radius:999px;border:1px solid var(--pa-line);background:transparent;color:var(--pa-muted);cursor:pointer;font:inherit;font-size:13px}
.pa-sugg button:hover{border-color:var(--pa-muted);color:var(--pa-text)}
.pa-dots span{display:inline-block;width:6px;height:6px;margin-right:4px;border-radius:50%;background:var(--pa-muted);animation:pa-b 1s infinite ease-in-out}
.pa-dots span:nth-child(2){animation-delay:.15s}.pa-dots span:nth-child(3){animation-delay:.3s}
@keyframes pa-b{0%,80%,100%{opacity:.3}40%{opacity:1}}
@media (prefers-reduced-motion:reduce){.pa-dots span{animation:none}}
.pa-box.pa-chatbox{padding:18px 20px;display:flex;flex-direction:column;height:max(520px,calc(100vh - 340px))}
.pa-act-item{padding:10px 0;border-top:1px solid var(--pa-line);font-size:13px}
.pa-act-item:first-of-type{border-top:0}
.pa-act-item small{display:block;color:var(--pa-muted);margin-top:2px;line-height:1.45}
.pa-empty{color:var(--pa-muted);font-size:13px;margin:0}
`
