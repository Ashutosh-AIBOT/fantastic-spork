/** The look of the Profile info and Profile dashboard pages (scoped by the `pa-` prefix). */
export const AGENT_PAGE_CSS = `
.pa-wrap{width:min(1120px,100%);margin:0 auto;display:grid;gap:20px;padding:26px 0 40px;color:#e8eaf6}
.pa-hero{position:relative;overflow:hidden;border-radius:22px;padding:26px 28px;border:1px solid rgba(165,180,252,.22);background:radial-gradient(120% 140% at 0% 0%,rgba(99,102,241,.38),transparent 55%),radial-gradient(90% 120% at 100% 0%,rgba(236,72,153,.22),transparent 60%),linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02))}
.pa-eyebrow{font-size:11.5px;letter-spacing:.22em;text-transform:uppercase;color:#a5b4fc;font-weight:700}
.pa-title{margin:6px 0 4px;font-size:clamp(26px,3.6vw,40px);font-weight:800;letter-spacing:-.02em;line-height:1.1;background:linear-gradient(180deg,#fff,#c7d2fe);-webkit-background-clip:text;background-clip:text;color:transparent}
.pa-sub{margin:0;color:#aab1d6;font-size:14px;max-width:62ch;line-height:1.5}
.pa-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:18px}
.pa-tab{display:inline-flex;gap:8px;align-items:center;padding:9px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:inherit;cursor:pointer;font-weight:600;font-size:13.5px;transition:background .15s,border-color .15s,transform .15s}
.pa-tab:hover{background:rgba(255,255,255,.09);transform:translateY(-1px)}
.pa-tab.on{background:linear-gradient(180deg,#6366f1,#4f46e5);border-color:#818cf8;box-shadow:0 6px 22px rgba(79,70,229,.45)}
.pa-close{margin-left:auto;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#aab1d6;cursor:pointer;font-size:12.5px}
.pa-stats{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.pa-stat{padding:16px 18px;border-radius:16px;border:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015))}
.pa-stat b{display:block;font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.pa-stat small{color:#94a3b8;font-size:12.5px}
.pa-panel{border-radius:18px;padding:20px 22px;border:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.015))}
.pa-panel h3{margin:0 0 4px;font-size:15px;font-weight:700}
.pa-muted{color:#94a3b8;font-size:13px;margin:0 0 14px;line-height:1.5}
.pa-cover{display:flex;height:10px;border-radius:999px;overflow:hidden;background:rgba(255,255,255,.07);margin:6px 0 10px}
.pa-cover i{display:block;height:100%}
.pa-legend{display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;color:#aab1d6}
.pa-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:baseline}
.pa-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}
.pa-card{display:grid;gap:10px;padding:14px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.035);transition:border-color .15s,transform .15s}
.pa-card:hover{border-color:rgba(129,140,248,.55);transform:translateY(-2px)}
.pa-card h4{margin:0;font-size:14.5px;font-weight:700;line-height:1.3}
.pa-card .pa-row{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
.pa-chip{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;border:1px solid transparent}
.pa-chip.card{background:rgba(34,197,94,.14);color:#86efac;border-color:rgba(34,197,94,.35)}
.pa-chip.global{background:rgba(250,204,21,.12);color:#fde68a;border-color:rgba(250,204,21,.32)}
.pa-chip.none{background:rgba(248,113,113,.12);color:#fca5a5;border-color:rgba(248,113,113,.32)}
.pa-chip.tab{background:rgba(56,189,248,.12);color:#7dd3fc;border-color:rgba(56,189,248,.32)}
.pa-btn{padding:6px 13px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:inherit;cursor:pointer;font-size:12.5px;font-weight:600}
.pa-btn:hover{background:rgba(255,255,255,.11)}
.pa-btn.primary{background:#4f46e5;border-color:#6366f1}
.pa-split{display:grid;gap:18px;grid-template-columns:minmax(0,1.7fr) minmax(250px,1fr);align-items:start}
@media (max-width:900px){.pa-split{grid-template-columns:1fr}}
.pa-list{display:grid;gap:6px;max-height:430px;overflow:auto;padding-right:4px}
.pa-pick{display:flex;justify-content:space-between;gap:8px;align-items:center;text-align:left;padding:9px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);color:inherit;cursor:pointer;font-size:13px}
.pa-pick:hover{background:rgba(255,255,255,.08)}
.pa-pick.on{border-color:#818cf8;background:rgba(99,102,241,.22)}
.pa-search{width:100%;padding:9px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.28);color:inherit;margin-bottom:10px;box-sizing:border-box}
.pa-chat{display:flex;flex-direction:column;gap:12px}
.pa-chat-head{display:flex;gap:12px;align-items:center}
.pa-avatar{width:40px;height:40px;border-radius:14px;display:grid;place-items:center;font-size:20px;background:linear-gradient(135deg,#6366f1,#ec4899);flex:none}
.pa-thread{display:flex;flex-direction:column;gap:12px;min-height:200px;max-height:460px;overflow:auto;padding:4px 2px}
.pa-msg{display:flex;gap:10px;align-items:flex-start}
.pa-msg.me{justify-content:flex-end}
.pa-bub{max-width:min(760px,90%);padding:11px 15px;border-radius:16px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}
.pa-msg.me .pa-bub{background:linear-gradient(180deg,#6366f1,#4f46e5);border-bottom-right-radius:5px}
.pa-msg.agent .pa-bub{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);border-bottom-left-radius:5px}
.pa-mini{width:28px;height:28px;border-radius:10px;display:grid;place-items:center;font-size:15px;background:linear-gradient(135deg,#6366f1,#ec4899);flex:none}
.pa-note{font-size:11.5px;color:#94a3b8;margin-top:8px}
.pa-steps summary{cursor:pointer;color:#a5b4fc;font-size:12.5px;margin-top:8px}
.pa-step{font-size:12.5px;color:#cbd5e1;padding:3px 0 3px 10px;border-left:2px solid rgba(165,180,252,.3);margin:4px 0}
.pa-sugg{display:flex;gap:8px;flex-wrap:wrap}
.pa-sugg button{padding:7px 14px;border-radius:999px;border:1px solid rgba(165,180,252,.35);background:rgba(99,102,241,.12);color:#c7d2fe;cursor:pointer;font-size:12.5px}
.pa-sugg button:hover{background:rgba(99,102,241,.28)}
.pa-form{display:flex;gap:10px}
.pa-form input{flex:1;padding:12px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.3);color:inherit;font-size:14px}
.pa-form input:focus{outline:2px solid #6366f1;outline-offset:1px}
.pa-send{padding:0 22px;border-radius:14px;border:0;background:linear-gradient(180deg,#6366f1,#4f46e5);color:#fff;font-weight:700;cursor:pointer}
.pa-send:disabled{opacity:.5;cursor:default}
.pa-dots span{display:inline-block;width:7px;height:7px;margin-right:4px;border-radius:50%;background:#a5b4fc;animation:pa-b 1s infinite ease-in-out}
.pa-dots span:nth-child(2){animation-delay:.15s}.pa-dots span:nth-child(3){animation-delay:.3s}
@keyframes pa-b{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.pa-dots span,.pa-card,.pa-tab{animation:none;transition:none}}
`
