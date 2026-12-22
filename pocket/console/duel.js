// Two local time trials. Both panes run the original bundled race, not a
// second implementation of vehicle physics. No persistent solo save is read.
function isolate(){
  const files=new Map()
  Object.defineProperty(window,'localStorage',{value:{
    getItem:key=>files.get(key)??null,setItem:(key,value)=>files.set(key,String(value)),
    removeItem:key=>files.delete(key)
  }})
  Object.defineProperty(navigator,'getGamepads',{value:()=>[]})
  let queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  window.raceFrame=ms=>{
    const fns=queue;queue=[]
    for(const fn of fns)fn(ms)
  }
}
function runDuel(){
  const el=id=>document.getElementById(id)
  const en=document.documentElement.lang==='en'
  const t=(fr,enText)=>en?enText:fr
  const label=i=>(en?'P':'J')+(i+1)
  const frames=[...document.querySelectorAll('iframe')]
  const panes=frames.map(f=>f.contentWindow)
  const buttons=['go','layout','reset','audio'].map(el)
  const at=(i,id)=>panes[i].document.getElementById(id)
  const command=(i,code,type)=>panes[i].document.body.dispatchEvent(
    new panes[i].KeyboardEvent(type,{code,bubbles:true,cancelable:true}))
  const held=new Map(),finished=[false,false]
  let phase='loading',ms=1000,previous=0,winner=null,muted=false,generation=0
  const setPhase=next=>{
    phase=next;document.body.dataset.phase=phase
    el('go').textContent=phase==='run'?'Pause':phase==='pause'?t('Reprendre','Resume'):
      phase==='done'?t('Rejouer','Rematch'):t('Départ commun','Start both')
    el('reset').disabled=phase==='ready'||phase==='done'
  }
  function release(){
    for(const [i,code] of held.values())command(i,code,'keyup')
    held.clear()
  }
  function fault(){
    phase='error'
    el('status').textContent=t('Rendu 3D interrompu. Recharge la page.','3D interrupted. Reload the page.')
    buttons.forEach(b=>b.disabled=true)
  }
  function draw(delta){
    ms+=delta
    for(const w of panes)w.raceFrame(ms)
  }
  function freeze(){
    if(phase!=='run')return
    release()
    for(let i=0;i<2;i++)if(!finished[i]&&!at(i,'hud').hidden)at(i,'pause').click()
    setPhase('pause')
    el('status').textContent=t('Course suspendue','Race paused')
  }
  function clock(now,epoch){
    if(phase!=='run'||epoch!==generation)return
    try{
      draw(Math.min(100,Math.max(0,now-previous)));previous=now
      const arrived=[]
      for(let i=0;i<2;i++){
        if(finished[i]||at(i,'modal').hidden)continue
        // Both in-game win and loss screens mean the third lap ended.
        // Pauses and graphics interruptions never count as a finish.
        if(!at(i,'redo').hidden){freeze();return}
        finished[i]=true;arrived.push(i)
      }
      if(arrived.length){
        if(winner===null){
          winner=arrived.length===2?-1:arrived[0]
          el('status').textContent=winner<0?t('Égalité','Draw'):
            label(winner)+t(' franchit la ligne en premier',' crossed the line first')
        }
        for(const i of arrived)el('state'+i).textContent=winner<0?'=':winner===i?'01':'02'
        if(finished.every(Boolean)){release();setPhase('done');return}
      }
    }catch{fault();return}
    requestAnimationFrame(now=>clock(now,epoch))
  }
  function start(reset=false){
    if(phase==='loading'||phase==='error')return
    if(phase==='run'&&!reset){freeze();return}
    const running=phase==='run'
    release()
    if(phase==='ready'||phase==='done'||reset){
      winner=null
      for(let i=0;i<2;i++){
        finished[i]=false;el('state'+i).textContent=''
        if(phase==='ready')at(i,'go').click()
        else at(i,'redo').click()
        at(i,el('car'+i).value).click()
      }
      draw(1000/60)
    }else{
      for(let i=0;i<2;i++)if(!finished[i]&&at(i,'hud').hidden)at(i,'again').click()
    }
    el('status').textContent=winner===null?t('Trois tours · Premier à la ligne','Three laps · First across the line'):
      label(winner)+t(' a terminé',' finished')
    previous=performance.now();setPhase('run')
    if(!running){
      const epoch=++generation
      requestAnimationFrame(now=>clock(now,epoch))
    }
  }
  const map1={KeyW:'Space',KeyS:'KeyX',KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyE:'KeyE',KeyR:'KeyR'}
  const map2={ArrowUp:'Space',ArrowDown:'KeyX',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',KeyK:'KeyE',KeyL:'KeyR'}
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return
    if(e.code==='Escape'||e.code==='KeyP'){
      if(!e.repeat&&(phase==='run'||phase==='pause'))start()
      return
    }
    const i=Object.hasOwn(map1,e.code)?0:1,code=(i?map2:map1)[e.code]
    if(!code||phase!=='run'||finished[i])return
    e.preventDefault()
    if(e.repeat||held.has(e.code))return
    held.set(e.code,[i,code]);command(i,code,'keydown')
  })
  window.addEventListener('keyup',e=>{
    const pair=held.get(e.code)
    if(pair){held.delete(e.code);command(...pair,'keyup')}
  })
  window.addEventListener('blur',freeze)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze()})
  el('go').onclick=()=>start()
  el('reset').onclick=()=>start(true)
  el('audio').onclick=()=>{
    muted=!muted
    for(let i=0;i<2;i++)at(i,'sound').click()
    el('audio').textContent=muted?t('Activer le son','Unmute'):t('Couper le son','Mute')
  }
  function layout(stack){
    el('grid').classList.toggle('stack',stack)
    el('layout').textContent=stack?t('Côte à côte','Side by side'):t('Haut / bas','Stack')
  }
  el('layout').onclick=()=>layout(!el('grid').classList.contains('stack'))
  layout(innerWidth<innerHeight*1.12)
  const src=JSON.parse(el('cartridge').textContent)
  let ready=0
  for(const [i,f] of frames.entries()){
    f.onload=()=>{
      if(++ready!==2)return
      try{
        draw(0)
        for(let n=0;n<2;n++){
          if(at(n,'go').disabled)throw Error('WebGL')
          at(n,'game').addEventListener('webglcontextlost',fault)
          at(n,'kartUse').querySelector('kbd').textContent=n?'K':'E'
          at(n,'kartRear').querySelector('kbd').textContent=n?'L':'R'
          at(n,'kartRear').setAttribute('aria-keyshortcuts',n?'L':'R')
          at(n,'kartUse').setAttribute('aria-keyshortcuts',n?'K':'E')
        }
        buttons.forEach(b=>b.disabled=false)
        setPhase('ready')
        el('status').textContent=t('Deux chronos · Même clavier','Time trial · One keyboard')
      }catch{fault()}
    }
    f.srcdoc=src
  }
}
export function duel(html){
  const match=html.match(/<script type="application\/json" id="project"[^>]*>([^<]*)<\/script>/)
  const book=match&&JSON.parse(match[1])
  if(book?.mode!=='library'||book.games.length!==1||book.games[0].id!=='race')throw Error('Duel · une course en mode bibliothèque requise')
  const en=book.lang==='en',t=(a,b)=>en?b:a
  const stage=html.replace('</head>',()=>`<style>#nav,#intro,#cover header,#sound,#pause,#bottom,#modal,#touch{display:none!important}#cover{background:none!important}</style><script>(${isolate})()</script></head>`)
  const pilot=i=>`<article><header><strong>${en?'P':'J'}${i+1}</strong><select id="car${i}" aria-label="${t('Véhicule','Vehicle')} ${i+1}"><option value="answera">Kart</option><option value="answerb">${t('Coupé','Coupe')}</option></select><b id="state${i}"></b>
  <span>${i?'↑ ↓ ← →':en?'W S A D':'Z S Q D'}</span><small>${t('Gaz, frein, direction','Gas, brake, steer')}</small>
  <span>${i?'K / L':'E / R'}</span><small>${t('Objet, vue arrière','Item, look back')}</small></header>
  <iframe inert tabindex="-1" title="${t('Joueur','Player')} ${i+1}"></iframe></article>`
  return `<!doctype html><html lang="${en?'en':'fr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pocket Studio · ${t('Duel local','Local duel')}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0b1220;color:#fffbef;font:500 15px system-ui,sans-serif;display:flex;flex-direction:column;min-height:320px;height:100dvh;padding:14px;gap:14px}
nav,header{display:flex;align-items:center;gap:9px;flex-wrap:wrap}nav{justify-content:center}h1{font-size:clamp(16px,2vw,24px);margin:0 .5em 0 0;letter-spacing:-.04em}
#status{margin-right:auto;color:#becbdf}button,select{cursor:pointer;background:#17263d;color:inherit;font:inherit;border:1px solid #ffffff24;border-radius:12px;padding:10px 14px}button:hover,select:hover{border-color:#ffffff75}button:disabled{opacity:.42;cursor:default}
#go{background:#ffcf61;color:#0b1220;font-weight:750}#grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;flex:1;min-height:0}#grid.stack{grid-template-columns:1fr;grid-template-rows:repeat(2,minmax(0,1fr))}
#grid{container-type:size}article{align-self:center;height:100%;max-height:calc(31.25cqw + 56px);min-width:0;min-height:0;display:flex;flex-direction:column;--tone:#ffd46e}article+article{--tone:#6ce4d9}
#grid.stack article{max-height:100%;width:min(100%,max(500px,calc(80cqh - 72px)));justify-self:center}
header{font-size:14px;background:#131e30;padding:10px;border-radius:15px 15px 0 0;border-top:3px solid var(--tone);min-height:54px}
strong,b{color:var(--tone);font-weight:850}select{font-size:13px;padding:5px 8px}body:not([data-phase=ready]):not([data-phase=done]) select{display:none}header span{font-weight:740;letter-spacing:.04em}small{color:#c6d3e6}iframe{display:block;width:100%;flex:1;min-height:0;pointer-events:none;border:0;border-radius:0 0 15px 15px;background:#0d1523}
@media(max-width:980px),(max-height:520px){body{padding:7px;gap:7px;font-size:12px}nav,header{gap:6px}header{font-size:12px;padding:6px}button{padding:7px}small{font-size:11px}}
</style><body data-phase="loading">
<nav><h1>Pocket Studio / ${t('Duel','Duel')}</h1><div id="status" role="status">${t('Préparation…','Loading…')}</div><button id="layout" disabled></button><button id="audio" disabled>${t('Couper le son','Mute')}</button><button id="reset" disabled>${t('Recommencer','Restart')}</button><button id="go" disabled>${t('Départ commun','Start both')}</button></nav>
<main id="grid">${pilot(0)}${pilot(1)}</main>
<script type="application/json" id="cartridge">${JSON.stringify(stage).replaceAll('<','\\u003c')}</script>
<script>(${runDuel})()</script></body></html>`
}
