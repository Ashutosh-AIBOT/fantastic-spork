/** Agent screen 3-column layout: sidebar, conversation with composer at the bottom, sources sidebar. */
export const AGENT_CX_CSS = `
.cx.info-page{display:grid;grid-template-columns:var(--cx-l,268px) minmax(0,1fr) var(--cx-r,340px);overflow:hidden;background:var(--pa-bg);position:fixed}
.cx-left,.cx-right{display:flex;flex-direction:column;min-height:0;overflow:hidden;background:var(--sidebar)}
.cx-left{border-right:1px solid var(--pa-line);padding:14px 10px 10px;position:relative}
.cx-side-in{display:flex;flex-direction:column;min-height:0;min-width:0;flex:1;overflow:hidden}
.cx-right .cx-side-in{overflow-y:auto;overflow-x:hidden}
.cx-toggle{position:absolute;top:10px;right:8px;z-index:2;width:26px;height:26px;border:0;border-radius:7px;background:transparent;color:var(--pa-muted);font-size:18px;line-height:1;cursor:pointer}
.cx-toggle:hover{background:var(--hover);color:var(--pa-text)}
.cx-toggle.right{right:auto;left:8px}
.cx-left.collapsed,.cx-right.collapsed{padding:10px 0;overflow:hidden}
.cx-left.collapsed .cx-side-in,.cx-right.collapsed .cx-side-in{display:none}
.cx-left.collapsed .cx-toggle,.cx-right.collapsed .cx-toggle{left:9px;right:auto}
.cx-grip{position:absolute;top:0;bottom:0;width:9px;z-index:4;cursor:col-resize;background:transparent}
.cx-grip::after{content:"";position:absolute;top:0;bottom:0;left:4px;width:2px;background:transparent;transition:background var(--dur-fast) var(--ease)}
.cx-grip:hover::after,.cx-grip:focus-visible::after{background:var(--pa-accent-solid)}
.cx-grip.left{left:calc(var(--cx-l,268px) - 4px)}
.cx-grip.right{right:calc(var(--cx-r,340px) - 4px)}
.cx-agents li,.cx-pad{min-width:0}
.cx-brief,.cx-full,.cx-refs a{overflow-wrap:anywhere}
.cx-right{border-left:1px solid var(--pa-line);overflow-y:auto;overflow-x:hidden;position:relative}
.cx-brand{display:flex;align-items:center;gap:10px;padding:2px 8px 12px;font-size:18px;font-weight:600;letter-spacing:-.01em}
.cx-brand small{display:block;font-size:11.5px;font-weight:400;color:var(--pa-muted);letter-spacing:0}
.cx-new{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:0;border-radius:8px;background:var(--surface-2);color:var(--pa-text);font:inherit;font-size:14px;cursor:pointer;margin-bottom:6px}
.cx-new:hover{background:var(--hover)}
.cx-search{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid var(--pa-line);background:var(--field);color:var(--pa-text);font:inherit;font-size:13.5px;margin:4px 0 8px}
.cx-search:focus{outline:0;border-color:var(--pa-accent-solid)}
.cx-sec{margin:12px 8px 4px;font-size:12px;color:var(--pa-muted)}
.cx-list{display:grid;gap:1px;overflow-y:auto;overflow-x:hidden;max-height:34%;min-height:0;flex:none}
.cx-item{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:var(--pa-text);font:inherit;font-size:13.5px;text-align:left;cursor:pointer}
.cx-item:hover{background:var(--hover)}
.cx-item.on{background:var(--accent-soft);font-weight:600;color:var(--pa-accent)}
.cx-item small{color:var(--pa-muted);font-size:11.5px;flex:none}
.cx-item span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.cx-recents{display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto}
.cx-grp{margin:10px 10px 4px;font-size:12px;color:var(--pa-muted)}
.cx-chat{display:block;width:100%;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:var(--pa-text);font:inherit;font-size:13.5px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-chat:hover{background:var(--hover)}
.cx-conv{display:flex;align-items:center;gap:2px;border-radius:8px}
.cx-conv.on{background:var(--hover)}.cx-conv.on .cx-chat{font-weight:600}
.cx-conv .cx-chat{flex:1;min-width:0;width:auto}
.cx-conv-act{border:0;background:transparent;color:var(--pa-muted);cursor:pointer;padding:4px 6px;font-size:12px;opacity:0}
.cx-conv:hover .cx-conv-act,.cx-conv-act:focus-visible{opacity:1}
.cx-sum{display:block;font-size:11px;color:var(--pa-muted);font-weight:400;overflow:hidden;text-overflow:ellipsis}
.cx-modes{display:inline-flex;gap:2px;padding:2px;border:1px solid var(--pa-line);border-radius:999px;margin:4px 0}
.cx-mode{border:0;background:transparent;color:var(--pa-muted);font:inherit;font-size:12px;padding:3px 12px;border-radius:999px;cursor:pointer}
.cx-mode.on{background:var(--accent-soft);color:var(--text);font-weight:600;box-shadow:inset 0 -2px 0 var(--accent)}
.cx-quick{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 4px}.cx-quick .cx-mode{border:1px solid var(--pa-line)}
.cx-main{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--pa-bg)}
.cx-head{display:flex;align-items:center;gap:12px;padding:0 20px;min-height:52px;border-bottom:1px solid var(--pa-line);flex:none}
.cx-title{flex:1;min-width:0;font-size:14.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-title small{color:var(--pa-muted);font-weight:400;margin-left:8px}
.cx-actions{display:flex;gap:10px;align-items:center}
.cx-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 24px 14px}
.cx-body .pa-chat{height:100%;min-height:0}
.cx-pad{padding:18px 18px 28px}
.cx-h{margin:0 0 4px;font-size:13px;font-weight:600}
.cx-agents{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.cx-agents summary{display:flex;align-items:center;gap:8px;cursor:pointer;list-style:none;font-size:13.5px}
.cx-agents summary::-webkit-details-marker{display:none}
.cx-an{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.cx-brief{margin:3px 0 0 16px;font-size:12.5px;color:var(--pa-muted);line-height:1.45}
.cx-full{margin:6px 0 4px 16px;padding:10px 12px;border:1px solid var(--pa-line);border-radius:10px;font-size:12.5px}
.cx-refs{display:grid;gap:6px}
.cx-refs a{display:grid;grid-template-columns:22px 1fr;column-gap:8px;padding:8px 10px;border:1px solid var(--pa-line);border-radius:10px;color:var(--pa-text);text-decoration:none}
.cx-refs a:hover{border-color:var(--pa-accent-solid)}
.cx-ref-n{grid-row:1/3;align-self:start;font-size:11.5px;color:var(--pa-muted);padding-top:2px}
.cx-ref-t{font-size:13px;font-weight:600;line-height:1.35}
.cx-ref-s{font-size:11.5px;color:var(--pa-muted)}
.cx-only-narrow{display:none}
@media (max-width:1180px){
  .cx.info-page{grid-template-columns:var(--cx-l,268px) minmax(0,1fr)}
  .cx-grip.right,.cx-right .cx-toggle{display:none}
  .cx-right.collapsed .cx-side-in{display:flex}
  .cx-right.collapsed{padding:0}
  .cx-right{position:absolute;top:0;right:0;bottom:0;width:min(340px,92vw);transform:translateX(100%);transition:transform var(--dur) var(--ease);z-index:var(--z-drawer);box-shadow:var(--shadow-lg)}
  .cx-right.open{transform:none}
  .cx-only-narrow{display:inline-flex}
}
@media (max-width:820px){.cx.info-page{grid-template-columns:minmax(0,1fr)}.cx-left,.cx-grip.left{display:none}}
@media (prefers-reduced-motion:reduce){.cx-right{transition:none}}
`
