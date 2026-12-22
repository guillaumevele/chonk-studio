(() => {
  const en=pocket.en, resume=en?'Resume':'Reprendre'
  const $ = sel => document.querySelector(sel)
  const all = sel => [...document.querySelectorAll(sel)]
  const live = $('#live'), stage = $('#stage'), axis = $('.axis')
  const frame = $('iframe'), start = $('#start'), panel = $('#panel')
  const shelf=$('#shelf'), library=$('#library')
  const game = () => frame.contentDocument
  const get = id => game()?.getElementById(id)
  const open = id => {
    const node = get(id)
    return !!node && !node.closest('[hidden]') && node.getClientRects().length > 0
  }
  const gp = {
    id:'Pocket Studio Virtual', connected:true, mapping:'standard', axes:[0,0,0,0],
    buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))
  }
  const pending = new Set(), held = new Map(), keys = new Map()
  let mode = 'digital', view = 'face', axisId = null, edge = 0, lastState = ''
  let observer = null
  const driving=()=>game()?.documentElement.hasAttribute('data-kart-input')

  // Keep very short taps for one input poll, but never replay cancelled gestures.
  window.pocketPads = physical => {
    if (panel.open||shelf.open||get('podium')?.open) return []
    let sample=gp
    if (pending.size) {
      const buttons = gp.buttons.map((b,i) => pending.has(i) ? {pressed:true,touched:true,value:1} : b)
      pending.clear()
      sample={...gp,buttons}
    }
    if(!sample.axes.some(Boolean)&&!sample.buttons.some(b=>b.pressed))return [...physical,gp]
    // R or E on the keyboard must not release a physical controller's throttle.
    return driving()?[sample,...physical]:[sample]
  }

  function state() {
    if (!get('go') || open('veil') || get('podium')?.open) return 'loading'
    if (open('journal')) return 'journal'
    if (open('modal')) return 'modal'
    if (open('cover')) return 'menu'
    return 'playing'
  }
  function click(id) {
    const el = get(id)
    if (!el || el.closest('[hidden]') || el.disabled) return false
    el.click()
    return true
  }
  const hand = matchMedia('(any-pointer:coarse) and (orientation:portrait) and (max-width:700px)')
  const wide=matchMedia('(any-pointer:coarse) and (orientation:landscape) and (max-height:520px)')
  const grip=()=>hand.matches&&view==='face'
  const landscape=()=>wide.matches&&view==='face'
  function shortcuts(now,label) {
    const play=now==='playing', talk=play&&open('talk')
    const action=play&&!talk, kart=action&&driving()
    const first=action?get('aText')?.textContent:talk?(en?'Reply A':'Réponse A'):label
    const second=action?get('bText')?.textContent:talk?(open('answerb')?(en?'Reply B':'Réponse B'):''):
      now==='modal'?(open('branch')?(en?'Choice B':'Choix B'):(en?'Back':'Retour')):
      now==='journal'?(en?'Close':'Fermer'):open('book')?(en?'Journal':'Carnet'):open('gesture')?(en?'Pose':'Geste'):''
    $('#primaryText').textContent=first||'A'
    $('#secondaryText').textContent=second||''
    $('#secondaryKey').textContent=action?(en?'Shift / X':'Maj / X'):'X'
    $('#secondaryKey').parentElement.hidden=!second
    $('#moveText').textContent=now==='menu'?(en?'Select':'Choisir'):kart?(en?'Steer':'Direction'):(en?'Move':'Se déplacer')
    $('#moveText').parentElement.hidden=talk||now==='modal'
    $('#pauseKey').hidden=!play
    $('#useKey').hidden=$('#rearKey').hidden=!kart
    $('#loopKey').hidden=!action||!open('loop')
    if(action&&first)$('.A').setAttribute('aria-label','A · '+first)
    if(action&&second)$('.B').setAttribute('aria-label','B · '+second)
  }
  function refresh() {
    const now = state()
    if (lastState !== now) {
      clear()
      lastState = now
    }
    const label = now==='journal' ? (en?'Close journal':'Fermer le carnet') : now==='playing' ? 'Pause' : now==='modal' ? (get('again')?.textContent?.trim() || resume) : (get('start')?.textContent?.trim() || (en?'Play':'Jouer'))
    start.disabled = now==='loading' || (now==='menu' && !!get('go')?.disabled)
    library.disabled = now!=='menu'||start.disabled
    if(library.disabled&&shelf.open)shelf.close()
    start.title = label
    start.setAttribute('aria-label', label)
    start.lastElementChild.textContent = label
    start.querySelector('path').setAttribute('d',now==='journal'?'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7Z':now==='playing'?'M5 4h5v16H5ZM14 4h5v16h-5Z':'M5 3 21 12 5 21Z')
    $('.A').setAttribute('aria-label',now==='journal'&&open('visit')?(en?'A · Visit':'A · Visiter'):now==='playing' ? 'Action A' : 'A · '+label)
    const secondary = open('branch') ? get('branch').textContent.trim() : en?'Back to games':'Retour à la sélection'
    $('.B').setAttribute('aria-label',now==='journal'?(en?'B · Close journal':'B · Fermer le carnet'):now==='menu'&&open('book')?(en?'B · Open journal':'B · Ouvrir le carnet'):now==='modal' ? 'B · '+secondary : now==='menu'&&open('gesture')?(en?'B · Change pose':'B · Changer de geste'):'Action B')
    shortcuts(now,label)
  }
  function primary() {
    if (panel.open) return
    const id = {playing:'pause',menu:'go',modal:'again',journal:'shut'}[state()]
    if (id) click(id)
    refresh()
  }
  function menuButton(i) {
    const now = state()
    if (now==='playing') return false
    if (now==='journal') click(i===0&&open('visit')?'visit':'shut')
    else if (i===0) primary()
    else if (now==='menu') click(open('book')?'book':'gesture')
    else if (now==='modal') click(open('branch')?'branch':'back')
    return true
  }

  function fill() {
    const [a,b,c,d,x,y] = pocket.matrix[view]
    const w=stage.clientWidth,h=stage.clientHeight
    document.body.classList.toggle('grip',grip())
    document.body.classList.toggle('wide',landscape())
    const k=grip()?Math.min(w/1094,h/1216):landscape()?Math.min(w/1472,h/740):Math.min(w/(view==='face'?1512:1640),h/(view==='face'?946:1104))
    live.style.setProperty('--scale',Math.max(.02,k))
    const image=$('.shell')
    if(image.dataset.view!==view){
      image.src=pocket.images[view]
      image.dataset.view=view
    }
    $('.plane').style.transform='matrix('+[a,b,c,d,x*8,y*8].join(',')+')'
    // The handheld shrinks its iframe. Size in-screen controls in physical viewport CSS pixels.
    const ratio=k*Math.min(Math.hypot(a,b),Math.hypot(c,d))
    get('screen')?.style.setProperty('--kart-target',Math.min(236,Math.max(52,Math.ceil(45/Math.max(.1,ratio))))+'px')
  }
  function axes(x=0,y=0) {
    const m=Math.hypot(x,y)
    if(m<.13) x=y=0
    else if(mode==='digital') {
      const theta=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
      x=Math.round(Math.cos(theta));y=Math.round(Math.sin(theta))
      const length=Math.hypot(x,y);x/=length;y/=length
    } else {
      const pressure=Math.min(1,(m-.13)/.87)
      x=x/m*pressure;y=y/m*pressure
    }
    if(Math.abs(x)<.012)x=0
    if(Math.abs(y)<.012)y=0
    axis.style.setProperty('--dx',(x*18)+'px')
    axis.style.setProperty('--dy',(y*18)+'px')
    all('.cross i').forEach((el,i)=>el.classList.toggle('on',[-y,x,y,-x][i]>.3))
    $('#readout b').style.transform='translate('+x*14+'px,'+y*14+'px)'
    const playing=state()==='playing'
    gp.axes[0]=playing?x:0
    gp.axes[1]=playing?y:0
    const ui=state()
    if(ui==='menu'||ui==='journal') {
      const dir=Math.abs(x)>.54?Math.sign(x):Math.abs(x)<.27?0:edge
      if(dir && edge!==dir)click(ui==='journal'?(dir<0?'earlier':'later'):(dir<0?'prev':'next'))
      edge=dir
    } else edge=0
  }
  function push(i,pressed) {
    const b=gp.buttons[i]
    if(pressed&&!b.pressed)pending.add(i)
    b.pressed=pressed;b.touched=pressed;b.value=+pressed
    $('[data-btn="'+i+'"]')?.classList.toggle('on',pressed)
    if(i===0||i===1)$(i?'#secondaryKey':'#primaryKey').classList.toggle('pressed',pressed)
  }
  function active(i) {
    return [...held.values(),...keys.values()].includes(i)
  }
  function clear() {
    axisId=null;edge=0;held.clear();keys.clear();pending.clear()
    gp.axes[0]=gp.axes[1]=0
    axes();for(const i of [0,1,4,5])push(i,false)
  }
  function steer(e) {
    if(axisId!==e.pointerId)return
    const b=axis.getBoundingClientRect(),[a,c,,d]=grip()||landscape()?[1,0,0,1]:pocket.matrix[view]
    const scale=parseFloat(live.style.getPropertyValue('--scale'))
    const x=(e.clientX-b.left-b.width/2)/a
    const y=(e.clientY-b.top-b.height/2-c*x)/d
    const radius=Math.max(21,scale*92*(grip()?1.67:1))
    axes(x/radius,y/radius)
  }
  function release(e) {
    if(e.pointerId===axisId){axisId=null;axes()}
    const i=held.get(e.pointerId)
    if(i===undefined)return
    held.delete(e.pointerId)
    if(e.type!=='pointerup')pending.delete(i)
    push(i,active(i))
  }
  for(const button of [axis,...all('.trigger')]) {
    button.addEventListener('pointerdown',e=>{
      if(panel.open||get('podium')?.open||(e.pointerType==='mouse'&&e.button!==0))return
      e.preventDefault()
      game()?.documentElement.removeAttribute('data-keys')
      button.setPointerCapture(e.pointerId)
      if(button===axis){
        if(axisId===null){axisId=e.pointerId;steer(e)}
        return
      }
      const i=+button.dataset.btn
      if(!menuButton(i)){held.set(e.pointerId,i);push(i,true)}
    })
    for(const key of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(key,release)
    button.oncontextmenu=e=>e.preventDefault()
  }
  axis.addEventListener('pointermove',steer)
  const codes=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Escape','Space','KeyZ','KeyX','KeyP','KeyA','KeyB','KeyQ','KeyW','KeyS','KeyD']
  function keyboard(e) {
    if(e.type==='keydown'&&!e.altKey&&!e.ctrlKey&&!e.metaKey)game()?.documentElement.toggleAttribute('data-keys',true)
    if(shelf.open){
      if(e.type==='keydown'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
        const key=e.key.toLowerCase()
        if(key==='arrowleft'||key==='arrowright')browse(key==='arrowleft'?-1:1)
        else if(key==='b'||key==='x'||key==='escape')closeShelf()
        else if(key==='a'&&!e.repeat)$('#choose').click()
        else return
        e.preventDefault()
      }
      return
    }
    if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
      // Do not turn Shift+Tab in a dialog into a choice or a return to the menu.
      if(e.type==='keyup'){
        if(keys.delete(e.code))push(1,active(1))
      }else if(!e.repeat&&!panel.open&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
        state()==='playing'&&open('bottom')&&!e.target.closest?.('button,input,textarea,select,[contenteditable]')){
        keys.set(e.code,1);push(1,true)
      }
      return
    }
    if(get('podium')?.open||e.target.closest?.('#podium'))return
    if(e.code==='KeyL'&&!panel.open&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&state()==='playing'&&open('loop')){
      if(e.type==='keydown'&&!e.repeat)click('loop')
      e.preventDefault();e.stopImmediatePropagation();return
    }
    const shoulder=e.code==='KeyE'?5:e.code==='KeyR'?4:null
    if(shoulder!==null){
      if(e.type==='keyup'&&keys.delete(e.code)){push(shoulder,false);return}
      if(panel.open||e.altKey||e.ctrlKey||e.metaKey||!driving()||state()!=='playing')return
      e.preventDefault()
      if(e.view===frame.contentWindow)e.stopImmediatePropagation()
      if(e.type==='keydown'&&!e.repeat){keys.set(e.code,shoulder);push(shoulder,true)}
      return
    }
    if(panel.open||e.altKey||e.ctrlKey||e.metaKey||!codes.includes(e.code))return
    const focused=e.target.closest?.('button')
    const letter=/^Key[AQ]$/.test(e.code)&&/^[aq]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.code
    const k=e.code==='Enter'&&focused?.hasAttribute('data-btn')?'Space':letter
    const down=e.type==='keydown'
    if(focused&&['Enter','Space'].includes(k)&&!focused.hasAttribute('data-btn')&&focused.matches(':focus-visible'))return
    e.preventDefault()
    if(e.view===frame.contentWindow)e.stopImmediatePropagation()
    if(e.repeat)return
    if(k==='Escape'||k==='KeyP'){
      if(down&&(state()==='playing'||state()==='journal'||(state()==='modal'&&get('again')?.textContent.trim()===resume)))primary()
      return
    }
    if(k.startsWith('Arrow')||['KeyQ','KeyW','KeyS','KeyD'].includes(k)){
      if(down)keys.set(k,-1);else keys.delete(k)
      const heldAxis=(a,b)=>Number(keys.has(a)||keys.has(b))
      if(axisId===null)axes(heldAxis('ArrowRight','KeyD')-heldAxis('ArrowLeft','KeyQ'),heldAxis('ArrowDown','KeyS')-heldAxis('ArrowUp','KeyW'))
      return
    }
    if(down){
      const i=k==='Space'&&focused?.dataset.btn?Number(focused.dataset.btn):['KeyX','KeyB'].includes(k)?1:0
      if(!menuButton(i)){keys.set(k,i);push(i,true)}
    }else if(keys.has(k)){
      const i=keys.get(k);keys.delete(k);push(i,active(i))
    }
  }
  for (const type of ['keydown','keyup']) window.addEventListener(type,keyboard)
  // Mouse focus changes must not turn a single pause click into pause + resume.
  for(const el of all('#rail button'))el.addEventListener('pointerdown',e=>{
    if(document.activeElement===frame)e.preventDefault()
    else el.blur()
  })
  function setFinish(i){
    const skin=collection[i]
    $('.plate img').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(skin.svg)
    live.dataset.finish=String(i)
    live.dataset.art=skin.id||''
    $('#autoFinish').setAttribute('aria-pressed',String(!customFinish))
    for(const button of all('[data-skin]'))button.setAttribute('aria-pressed',String(customFinish&&button.dataset.skin===String(i)))
    for(const key of ['tone','stripe','glint'])live.style.setProperty('--'+key,skin[key])
    live.toggleAttribute('data-edition',!!skin.id)
  }
  const collection=pocket.collection
  const themed=new Map(collection.flatMap((skin,i)=>skin.id?[[skin.id,i]]:[]))
  const classics={crossing:1,escale:2,brawl:3,forge:4}
  let customFinish=false
  const finishFor=id=>themed.get(id)??classics[id]??0
  let games=[], entries=[], position=0
  function browse(step){
    const n=entries.length
    position=(position+step+n)%n
    const pad=i=>String(i).padStart(2,'0')
    const entry=entries[position], title=games[entry.i].title
    const action=entry.current?get('start').textContent.trim():en?'Open':'Ouvrir'
    $('#count').textContent=pad(position+1)+' / '+pad(n)
    $('#gameName').textContent=title
    $('#condition').textContent=[entry.current?(en?'Inserted':'Insérée'):(en?'Available':'Disponible'),entry.won?(en?'Completed':'Terminée'):''].filter(Boolean).join(' · ')
    $('#choose span').textContent=action
    for(const [delta,id] of [[-1,'previous'],[0,'card'],[1,'forward']]){
      const button=$('#'+id), {i}=entries[(position+delta+n)%n], item=games[i]
      const skin=collection[finishFor(item.id)]
      button.querySelector('img').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(skin.svg)
      button.querySelector('small').textContent='POCKET  /  '+pad(i+1)
      button.title=item.title
      const label=delta<0?(en?'Previous':'Précédente'):delta>0?(en?'Next':'Suivante'):action
      button.setAttribute('aria-label',label+' · '+item.title)
      button.disabled=!!delta&&n===1
      button.style.visibility=button.disabled?'hidden':''
    }
  }
  library.onclick=()=>{
    if(state()!=='menu'||start.disabled)return
    entries=get('dots').pocketShelf()
    position=entries.findIndex(item=>item.current)
    if(position<0)return
    clear();browse(0);shelf.showModal()
  }
  $('#previous').onclick=()=>browse(-1)
  $('#forward').onclick=()=>browse(1)
  function closeShelf(){
    shelf.close()
    // The browser restores focus synchronously. Space must not reopen the shelf.
    library.blur()
    clear()
  }
  $('#leave').onclick=closeShelf
  $('#card').onclick=$('#choose').onclick=()=>{
    const entry=entries[position]
    closeShelf()
    if(state()!=='menu'||get('go').disabled)return
    if(entry.current)primary()
    else entry.select()
  }
  shelf.addEventListener('cancel',e=>{e.preventDefault();closeShelf()})
  function matchGame(){
    if(customFinish)return
    const id=get('dots')?.dataset.game
    const skin=finishFor(id)
    if(live.dataset.finish!==String(skin)||$('#autoFinish').getAttribute('aria-pressed')!=='true')setFinish(skin)
  }
  $('#autoFinish').onclick=()=>{clear();customFinish=false;matchGame()}
  for(const [i,skin] of collection.entries()){
    const b=document.createElement('button'),swatch=document.createElement('i')
    b.type='button';b.dataset.skin=String(i)
    swatch.style.backgroundImage='url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(skin.svg)+'")'
    b.append(swatch,skin.name)
    b.onclick=()=>{clear();customFinish=true;setFinish(i)}
    $('#finishes').append(b)
  }
  setFinish(0)
  start.onclick=()=>{start.blur();primary()}
  $('#options').onclick=()=>{
    if(state()==='playing')click('pause')
    clear();panel.showModal()
  }
  $('#close').onclick=()=>panel.close()
  panel.addEventListener('close',()=>{clear();$('#options').blur()})
  for (const el of all('[data-mode]')) el.onclick=()=>{
    clear();mode=el.dataset.mode
    live.className='unit '+mode
    all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)))
  }
  for (const el of all('[data-pos]')) el.onclick=()=>{
    clear();view=el.dataset.pos
    all('[data-pos]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)))
    fill()
  }
  addEventListener('blur',clear)
  addEventListener('pagehide',clear)
  document.addEventListener('visibilitychange',clear)
  for(const query of [hand,wide])query.addEventListener('change',()=>{clear();fill()})
  new ResizeObserver(fill).observe(stage)
  addEventListener('resize',()=>{clear();fill()})
  frame.addEventListener('load',()=>{
    const d=game()
    if(!d)return
    d.documentElement.toggleAttribute('data-keys',matchMedia('(pointer:fine)').matches)
    if(d.title)document.title=d.title+' · Pocket Studio'
    const project=d.getElementById('project')
    games=project?JSON.parse(project.textContent).games||[]:[]
    library.hidden=typeof get('dots')?.pocketShelf!=='function'
    $('#kartHelp').hidden=!games.some(g=>g.id==='race')
    $('#flightHelp').hidden=!games.some(g=>g.id==='soar')
    $('#watchHelp').hidden=!games.some(g=>g.id==='watch')
    matchGame()
    observer?.disconnect()
    observer=new MutationObserver(()=>{matchGame();refresh()})
    observer.observe(d.documentElement,{attributes:true,attributeFilter:['data-kart-input']})
    if(get('dots'))observer.observe(get('dots'),{attributes:true,attributeFilter:['data-game']})
    for(const n of ['cover','modal','again','go','veil','pause','branch','start','gesture','book','journal','visit','podium','talk','bottom','loop','aText','bText','answerb']){
      const el=get(n)
      if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','disabled','class','open'],childList:true})
    }
    for (const type of ['keydown','keyup'])frame.contentWindow.addEventListener(type,keyboard,true)
    d.addEventListener('pointerdown',e=>{
      const extra=(driving()&&e.target.closest?.('#kartUse,#kartRear'))||e.target.closest?.('#loop')
      if(!extra)clear()
    })
    fill();refresh()
  })
  fill();refresh();frame.srcdoc=pocket.game
})()
