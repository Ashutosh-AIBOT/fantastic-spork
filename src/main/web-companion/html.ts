export const WEB_COMPANION_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cosmic · Web Companion</title>
<style>
  :root{--bg:#1f1e1d;--rail:#181716;--panel:#262624;--panel2:#30302e;--border:rgba(255,255,255,.09);--text:#faf9f5;--muted:#a3a199;--accent:#d97757;--green:#8fb06a}
  *{box-sizing:border-box}
  body{margin:0;height:100vh;background:var(--bg);color:var(--text);font:14px/1.5 system-ui,-apple-system,sans-serif;display:flex;overflow:hidden}
  .rail{width:215px;border-right:1px solid var(--border);background:var(--rail);display:flex;flex-direction:column;padding:12px 8px;gap:6px;flex-shrink:0;position:relative}
  .rail h2{margin:4px 8px 8px;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
  .card-btn{width:100%;text-align:left;padding:9px 10px;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--text);cursor:pointer;font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card-btn:hover{background:rgba(255,255,255,.04)}
  .card-btn.on{background:rgba(217,119,87,.16);border-color:rgba(217,119,87,.5);color:#fff}
  .sess{width:250px;border-right:1px solid var(--border);background:var(--rail);display:flex;flex-direction:column;padding:12px 10px;gap:10px;flex-shrink:0;position:relative}
  .grip{position:absolute;top:0;right:-3px;bottom:0;width:6px;cursor:col-resize;z-index:10}
  .grip:hover{background:rgba(217,119,87,.45)}
  .modes{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--panel);padding:4px;border-radius:10px;border:1px solid var(--border)}
  .mode-btn{border:none;border-radius:7px;padding:6px 4px;background:transparent;color:var(--muted);font-size:12px;font-weight:600;cursor:pointer}
  .mode-btn.on{background:rgba(217,119,87,.18);color:var(--accent)}
  .new-btn{width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--border);background:var(--panel);color:var(--text);font-size:13px;font-weight:600;cursor:pointer}
  .new-btn:hover{border-color:rgba(217,119,87,.5);background:var(--panel2)}
  .conv-list{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:4px}
  .conv-btn{width:100%;text-align:left;padding:8px 10px;border-radius:8px;border:none;background:transparent;color:var(--muted);font-size:12.5px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .conv-btn:hover{background:rgba(255,255,255,.04);color:var(--text)}
  .conv-btn.on{background:var(--panel2);color:#fff}
  .main{flex:1;display:flex;flex-direction:column;min-width:0;background:var(--bg)}
  .hdr{height:52px;border-bottom:1px solid var(--border);padding:0 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--bg)}
  .hdr-title{font-weight:600;font-size:14px;display:flex;align-items:center;gap:8px}
  .badge{font-size:11px;padding:2px 9px;border-radius:999px;background:rgba(217,119,87,.16);color:var(--accent);border:1px solid rgba(217,119,87,.3)}
  .voice-sel{background:var(--panel);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:12px}
  .thread{flex:1;overflow-y:auto;padding:20px 24px;display:flex;flex-direction:column;gap:12px}
  .msg{max-width:74%;padding:10px 14px;border-radius:14px;white-space:pre-wrap;word-break:break-word;font-size:13.5px}
  .msg.mine{align-self:flex-end;background:var(--panel2);color:var(--text);border:1px solid var(--border);border-bottom-right-radius:4px}
  .msg.ai{align-self:flex-start;background:var(--panel);border:1px solid var(--border);border-bottom-left-radius:4px}
  .empty{margin:auto;text-align:center;color:var(--muted);max-width:380px;font-size:13px}
  .comp{padding:12px 20px 16px;border-top:1px solid var(--border);display:flex;gap:8px;align-items:flex-end;background:var(--bg)}
  .comp textarea{flex:1;min-height:42px;max-height:130px;resize:none;border-radius:12px;border:1px solid var(--border);background:var(--panel);color:var(--text);padding:10px 12px;font:inherit;outline:none}
  .comp textarea:focus{border-color:rgba(217,119,87,.55)}
  .btn{height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--border);background:var(--panel);color:var(--text);font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap}
  .btn.live{background:#16a34a;border-color:transparent;color:#fff}
  .btn.send{background:var(--accent);border-color:transparent;color:#fff}
  .btn:disabled{opacity:.5;cursor:wait}
</style>
</head>
<body>
  <aside id="rail" class="rail"><h2>Allowed Cards</h2><div id="cards"></div><div id="gripRail" class="grip" title="Drag to resize"></div></aside>
  <aside id="sess" class="sess">
    <div id="gripSess" class="grip" title="Drag to resize"></div>
    <div class="modes">
      <button class="mode-btn on" data-mode="normal">Chat</button>
      <button class="mode-btn" data-mode="goals">Goals</button>
      <button class="mode-btn" data-mode="system">System</button>
    </div>
    <button id="newBtn" class="new-btn">+ New chat</button>
    <div id="convs" class="conv-list"></div>
  </aside>
  <main class="main">
    <header class="hdr">
      <div class="hdr-title"><span id="activeTitle">Cosmic Web Chat</span><span id="modeBadge" class="badge">Chat</span><span id="liveStatus" class="badge" style="display:none"></span></div>
      <select id="voiceSel" class="voice-sel" title="Voice">
        <option value="en-US-AvaMultilingualNeural">👩 Ava (Warm Girl)</option>
        <option value="en-US-EmmaMultilingualNeural">👩 Emma (Cheerful Girl)</option>
        <option value="en-IN-NeerjaExpressiveNeural">👩 Neerja (Indian Girl)</option>
        <option value="hi-IN-SwaraNeural">👩 Swara (Hindi Girl)</option>
        <option value="en-GB-SoniaNeural">👩 Sonia (Soft Girl)</option>
      </select>
    </header>
    <div id="thread" class="thread"></div>
    <form id="form" class="comp">
      <textarea id="input" rows="1" placeholder="Message or click Live to talk…"></textarea>
      <button id="liveBtn" type="button" class="btn">🎙 Live</button>
      <button id="sendBtn" type="submit" class="btn send">Send</button>
    </form>
  </main>
<script>
const S={cards:[],convsByKey:{},cardKey:'',mode:'normal',convId:'',busy:false,live:false,ctx:null,stream:null,proc:null,aiBusy:false,abortCtrl:null,activeAudio:null};
const $=id=>document.getElementById(id);
const modeLabel=m=>m==='goals'?'Goals':m==='system'?'System':'Chat';
const activeCard=()=>S.cards.find(c=>c.key===S.cardKey)||null;
const activeConvs=()=>(S.convsByKey[S.cardKey]||[]).filter(c=>(c.mode||'normal')===S.mode).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
const dayLabel=t=>{const d=new Date(t||0),n=new Date(),diff=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/86400000);return diff<=0?'Today':diff===1?'Yesterday':'Earlier'};
function render(){
  const ce=$('cards'); ce.innerHTML='';
  if(!S.cards.length){ce.innerHTML='<div style="padding:8px;color:#a3a199;font-size:12px">No cards allowed yet. Click "Allow in Localhost" inside Cosmic Browser.</div>'}
  S.cards.forEach(c=>{const b=document.createElement('button');b.className='card-btn'+(c.key===S.cardKey?' on':'');b.textContent=c.label;b.onclick=()=>{S.cardKey=c.key;S.convId='';render()};ce.appendChild(b)});
  document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('on',b.dataset.mode===S.mode));
  $('modeBadge').textContent=modeLabel(S.mode);
  const c=activeCard(); $('activeTitle').textContent=c?c.label:'Cosmic Web Chat';
  const list=activeConvs(); if(!S.convId||!list.some(x=>x.id===S.convId)) S.convId=list[0]?.id||'';
  const le=$('convs'); le.innerHTML='';
  ['Today','Yesterday','Earlier'].forEach(grp=>{
    const items=list.filter(cv=>dayLabel(cv.updatedAt)===grp); if(!items.length)return;
    const h=document.createElement('div');h.style.cssText='font-size:10.5px;color:#a3a199;padding:6px 8px 2px;text-transform:uppercase;letter-spacing:.05em';h.textContent=grp;le.appendChild(h);
    items.forEach(cv=>{const b=document.createElement('button');b.className='conv-btn'+(cv.id===S.convId?' on':'');b.textContent=cv.title||'New chat';b.onclick=()=>{S.convId=cv.id;render()};le.appendChild(b)});
  });
  const te=$('thread'); te.innerHTML='';
  const conv=list.find(x=>x.id===S.convId);
  if(!c){te.innerHTML='<div class="empty">Allow a card inside Cosmic Browser to start chatting or talking here.</div>';return}
  if(!conv||!conv.msgs?.length){te.innerHTML='<div class="empty">Start a '+modeLabel(S.mode)+' conversation with '+c.label+'.</div>';return}
  conv.msgs.forEach(m=>{const d=document.createElement('div');d.className='msg '+(m.mine?'mine':'ai');d.textContent=m.text;te.appendChild(d)});
  te.scrollTop=te.scrollHeight;
}
async function loadState(){const r=await fetch('/api/state',{cache:'no-store'}).then(x=>x.json());S.cards=r.allowedCards||[];S.convsByKey=r.convsByKey||{};if(!S.cardKey||!S.cards.some(c=>c.key===S.cardKey))S.cardKey=S.cards[0]?.key||'';render()}
document.querySelectorAll('.mode-btn').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mode;S.convId='';render()});
$('newBtn').onclick=async()=>{if(!S.cardKey)return;const r=await fetch('/api/chat/new',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:S.cardKey,mode:S.mode})}).then(x=>x.json());if(r.conv){S.convId=r.conv.id;await loadState()}};
$('form').onsubmit=async e=>{e.preventDefault();const t=$('input').value.trim();if(!t||!S.cardKey||S.busy)return;$('input').value='';S.busy=true;$('sendBtn').disabled=true;
try{const r=await fetch('/api/chat/send',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:S.cardKey,convId:S.convId,mode:S.mode,text:t})}).then(x=>x.json());if(r.conv)S.convId=r.conv.id;await loadState()}finally{S.busy=false;$('sendBtn').disabled=false}};
$('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('form').requestSubmit()}};
function encWav(chunks,rate){let tot=0;chunks.forEach(c=>tot+=c.length);const ratio=rate/16000,len=Math.max(1,Math.floor(tot/ratio)),pcm=new Int16Array(len);let pos=0,ci=0;const get=i=>{while(ci<chunks.length&&pos+chunks[ci].length<=i){pos+=chunks[ci].length;ci++}return ci>=chunks.length?0:chunks[ci][i-pos]||0};for(let i=0;i<len;i++){const s=Math.max(-1,Math.min(1,get(Math.floor(i*ratio))));pcm[i]=s<0?s*0x8000:s*0x7fff}const b=new ArrayBuffer(44+pcm.byteLength),v=new DataView(b),ws=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');v.setUint32(4,36+pcm.byteLength,true);ws(8,'WAVE');ws(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,pcm.byteLength,true);new Uint8Array(b,44).set(new Uint8Array(pcm.buffer));let bin='';const u=new Uint8Array(b);for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);return btoa(bin)}
const setLiveBadge=t=>{const el=$('liveStatus');if(!t){el.style.display='none';el.textContent=''}else{el.style.display='inline-block';el.textContent=t}};
async function playChunks(list){if(!list?.length||!S.live)return;S.aiBusy=true;setLiveBadge('🔊 Speaking…');try{for(const c of list){if(!S.live)break;await new Promise(res=>{const a=new Audio('data:'+c.audioMime+';base64,'+c.audioBase64);S.activeAudio=a;const fin=()=>{if(S.activeAudio===a)S.activeAudio=null;res()};a.onended=fin;a.onerror=fin;a.play().catch(fin)})}}finally{S.activeAudio=null;S.aiBusy=false;setLiveBadge(S.live?'● Ready':'')}}
async function sendVoice(b64){if(!S.cardKey||!S.live)return;S.aiBusy=true;setLiveBadge('✨ Thinking…');const te=$('thread');const u=document.createElement('div');u.className='msg mine';u.textContent='🎙️ …';const ai=document.createElement('div');ai.className='msg ai';ai.textContent='✨ …';te.appendChild(u);te.appendChild(ai);te.scrollTop=te.scrollHeight;S.abortCtrl?.abort();const ac=new AbortController();S.abortCtrl=ac;try{const r=await fetch('/api/chat/voice',{method:'POST',signal:ac.signal,headers:{'content-type':'application/json'},body:JSON.stringify({key:S.cardKey,convId:S.convId,mode:S.mode,audioBase64:b64,voice:$('voiceSel').value})}).then(x=>x.json());if(!S.live)return;if(r.conv)S.convId=r.conv.id;await loadState();await playChunks(r.audioChunks)}catch(e){if(e?.name!=='AbortError')console.error(e)}finally{if(S.abortCtrl===ac)S.abortCtrl=null;S.aiBusy=false;if(!S.activeAudio)setLiveBadge(S.live?'● Ready':'')}}
function stopLive(){S.live=false;S.aiBusy=false;setLiveBadge('');$('liveBtn').classList.remove('live');$('liveBtn').textContent='🎙 Live';try{S.abortCtrl?.abort()}catch{}S.abortCtrl=null;try{S.activeAudio?.pause()}catch{}S.activeAudio=null;if(S.proc){S.proc.onaudioprocess=null;try{S.proc.disconnect()}catch{}}try{S.stream?.getTracks().forEach(t=>t.stop())}catch{}try{S.ctx?.close().catch(()=>{})}catch{}S.proc=S.stream=S.ctx=null}
function wireGrip(gripId,boxId,key,min,max){const g=$(gripId),b=$(boxId);try{const w=Number(localStorage.getItem(key));if(w>=min&&w<=max)b.style.width=w+'px'}catch{}g.onpointerdown=e=>{e.preventDefault();const sx=e.clientX,sw=b.getBoundingClientRect().width;document.body.style.cursor='col-resize';const mv=ev=>{const nw=Math.min(max,Math.max(min,sw+ev.clientX-sx));b.style.width=nw+'px';try{localStorage.setItem(key,String(Math.round(nw)))}catch{}};const up=()=>{document.body.style.cursor='';window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up)};window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)}}
wireGrip('gripRail','rail','wc:railW',150,360);wireGrip('gripSess','sess','wc:sessW',180,420);
$('liveBtn').onclick=async()=>{if(S.live){stopLive();return}if(!S.cardKey)return;try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});const ctx=new(window.AudioContext||window.webkitAudioContext)();const src=ctx.createMediaStreamSource(st);const pr=ctx.createScriptProcessor(2048,1,1);let pre=[],cap=[],sAt=0,last=0;pr.onaudioprocess=e=>{if(S.aiBusy){sAt=0;cap=[];return}const d=e.inputBuffer.getChannelData(0),cp=new Float32Array(d);let sum=0;for(let i=0;i<cp.length;i++)sum+=cp[i]*cp[i];const rms=Math.sqrt(sum/cp.length),now=Date.now();if(rms>0.018){if(!sAt){sAt=now;cap=[...pre];setLiveBadge('🎙️ Hearing you…')}cap.push(cp);last=now}else if(sAt){cap.push(cp);if(now-last>750){if(now-sAt>280){const b64=encWav(cap,ctx.sampleRate);void sendVoice(b64)}else{setLiveBadge(S.live?'● Ready':'')}sAt=0;cap=[]}}else{pre.push(cp);if(pre.length>6)pre.shift()}};src.connect(pr);pr.connect(ctx.destination);S.stream=st;S.ctx=ctx;S.proc=pr;S.live=true;setLiveBadge('● Ready');$('liveBtn').classList.add('live');$('liveBtn').textContent='● Live'}catch{alert('Mic permission required.')}};
const es=new EventSource('/api/events');es.onmessage=()=>{void loadState()};
void loadState();
</script>
</body>
</html>`
