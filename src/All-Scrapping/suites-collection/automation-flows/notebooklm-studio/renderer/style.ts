/** The look of the NotebookLM Studio: the app's own dark neutrals and one accent, flat surfaces, thin borders. Scoped by `nl-`. */
export const NL_CSS = `
.nl{--nl-bg:var(--i-bg,#202124);--nl-card:var(--i-card,#292a2d);--nl-line:var(--i-line,rgba(255,255,255,.10));--nl-text:var(--i-text,#e8eaed);--nl-muted:var(--i-muted,#9aa0a6);--nl-accent:var(--i-accent,#f28b50);--nl-ok:#81c995;--nl-warn:#fdd663;display:grid;grid-template-columns:250px minmax(0,1fr);height:100%;min-height:0;background:var(--nl-bg);color:var(--nl-text);font-size:13.5px}
.nl *{box-sizing:border-box}
.nl-side{border-right:1px solid var(--nl-line);padding:14px 10px;display:flex;flex-direction:column;gap:6px;overflow:auto;min-height:0}
.nl-brand{display:flex;gap:10px;align-items:center;padding:2px 8px 10px;font-size:16px;font-weight:600}
.nl-brand small{display:block;font-weight:400;color:var(--nl-muted);font-size:11.5px}
.nl-nb{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.nl-nb:hover{background:rgba(255,255,255,.06)}.nl-nb.on{background:rgba(255,255,255,.1);font-weight:600}
.nl-nb small{color:var(--nl-muted)}
.nl-main{display:flex;flex-direction:column;min-width:0;min-height:0}
.nl-head{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 22px;border-bottom:1px solid var(--nl-line)}
.nl-head h2{margin:0;font-size:17px;font-weight:600}
.nl-head .grow{flex:1;min-width:200px}
.nl-tabs{display:flex;gap:2px;padding:0 18px;border-bottom:1px solid var(--nl-line)}
.nl-tab{padding:10px 14px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--nl-muted);font:inherit;cursor:pointer}
.nl-tab:hover{color:var(--nl-text)}.nl-tab.on{color:var(--nl-text);border-bottom-color:var(--nl-accent);font-weight:600}
.nl-body{flex:1;min-height:0;overflow:auto;padding:18px 22px 40px;display:grid;gap:16px;align-content:start}
.nl-box{background:var(--nl-card);border:1px solid var(--nl-line);border-radius:12px;padding:16px 18px}
.nl-box h3{margin:0 0 4px;font-size:14px;font-weight:600}
.nl-sub{margin:0 0 12px;color:var(--nl-muted);line-height:1.5}
.nl-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.nl-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.nl input,.nl textarea,.nl select{width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--nl-line);background:var(--nl-bg);color:var(--nl-text);font:inherit}
.nl textarea{resize:vertical;min-height:64px;line-height:1.5}
.nl input:focus,.nl textarea:focus,.nl select:focus{outline:2px solid var(--nl-accent);outline-offset:0}
.nl label{display:grid;gap:4px;color:var(--nl-muted);font-size:12px}
.nl-btn{padding:7px 13px;border-radius:8px;border:1px solid var(--nl-line);background:transparent;color:var(--nl-text);font:inherit;font-size:12.5px;cursor:pointer;width:auto}
.nl-btn:hover{border-color:var(--nl-muted)}.nl-btn.primary{background:var(--nl-accent);border-color:var(--nl-accent);color:#1b1b1b;font-weight:600}.nl-btn:disabled{opacity:.45;cursor:default}
.nl-pick{display:grid;gap:4px;padding:12px 14px;border:1px solid var(--nl-line);border-radius:12px;background:var(--nl-card);color:inherit;font:inherit;text-align:left;cursor:pointer}
.nl-pick:hover,.nl-pick.on{border-color:var(--nl-accent)}.nl-pick b{font-size:14px}.nl-pick span{color:var(--nl-muted);font-size:12.5px;line-height:1.45}
.nl-chip{display:inline-block;padding:1px 9px;border-radius:999px;border:1px solid var(--nl-line);font-size:11.5px;color:var(--nl-muted)}
.nl-chip.planned{color:var(--nl-muted)}.nl-chip.prepared{color:var(--nl-warn)}.nl-chip.generated{color:var(--nl-ok)}.nl-chip.published{color:var(--nl-accent)}
.nl-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.nl-item{display:grid;gap:8px;padding:12px 14px;border:1px solid var(--nl-line);border-radius:10px}
.nl-code{margin:0;padding:10px 12px;border-radius:8px;background:var(--nl-bg);border:1px solid var(--nl-line);white-space:pre-wrap;overflow-wrap:anywhere;font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.nl-steps{margin:0;padding-left:18px;display:grid;gap:6px;color:var(--nl-text)}
.nl-bar{display:flex;height:8px;border-radius:99px;overflow:hidden;background:rgba(255,255,255,.07)}.nl-bar i{display:block}
.nl-empty{color:var(--nl-muted);margin:0}
@media (max-width:820px){.nl{grid-template-columns:1fr}.nl-side{border-right:0;border-bottom:1px solid var(--nl-line);max-height:190px}}
`
