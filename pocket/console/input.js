(() => {
  const $ = sel => document.querySelector(sel)
  const all = sel => [...document.querySelectorAll(sel)]
  const live = $('#live'), stage = $('#stage'), axis = $('.axis')
  const frame = $('iframe'), start = $('#start'), panel = $('#panel')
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
  let mode = 'analog', view = 'face', axisId = null, edge = 0, lastState = ''
  let observer = null

  // Keep very short taps for one input poll, but never replay cancelled gestures.
  window.pocketPads = physical => {
    if (panel.open) return []
    if (pending.size) {
      const buttons = gp.buttons.map((b,i) => pending.has(i) ? {pressed:true,touched:true,value:1} : b)
      pending.clear()
      return [{...gp,buttons}]
    }
    return gp.axes.some(Boolean) || gp.buttons.some(b=>b.pressed) ? [gp] : [...physical,gp]
  }

  function state() {
    if (!get('go') || open('veil')) return 'loading'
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
  function refresh() {
    const now = state()
    if (lastState !== now) {
      clear()
      lastState = now
    }
    const label = now==='journal' ? 'Fermer le carnet' : now==='playing' ? 'Pause' : now==='modal' ? (get('again')?.textContent?.trim() || 'Reprendre') : (get('start')?.textContent?.trim() || 'Jouer')
    start.disabled = now==='loading' || (now==='menu' && !!get('go')?.disabled)
    start.title = label
    start.setAttribute('aria-label', label)
    start.lastElementChild.textContent = label
    start.querySelector('path').setAttribute('d',now==='journal'?'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7Z':now==='playing'?'M5 4h5v16H5ZM14 4h5v16h-5Z':'M5 3 21 12 5 21Z')
    $('.A').setAttribute('aria-label',now==='journal'&&open('visit')?'A · Visiter':now==='playing' ? 'Action A' : 'A · '+label)
    const secondary = open('branch') ? get('branch').textContent.trim() : 'Retour à la sélection'
    $('.B').setAttribute('aria-label',now==='journal'?'B · Fermer le carnet':now==='menu'&&open('book')?'B · Ouvrir le carnet':now==='modal' ? 'B · '+secondary : now==='menu'&&open('gesture')?'B · Changer de geste':'Action B')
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
    const k=Math.min(w/(view==='face'?1512:1640),h/(view==='face'?946:1104))
    live.style.setProperty('--scale',Math.max(.02,k))
    const image=$('.shell')
    if(image.dataset.view!==view){
      image.src=pocket.images[view]
      image.dataset.view=view
    }
    $('.plane').style.transform='matrix('+[a,b,c,d,x*8,y*8].join(',')+')'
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
  }
  function active(i) {
    return [...held.values(),...keys.values()].includes(i)
  }
  function clear() {
    axisId=null;edge=0;held.clear();keys.clear();pending.clear()
    gp.axes[0]=gp.axes[1]=0
    axes();push(0,false);push(1,false)
  }
  function steer(e) {
    if(axisId!==e.pointerId)return
    const b=axis.getBoundingClientRect(),[a,c,,d]=pocket.matrix[view]
    const scale=parseFloat(live.style.getPropertyValue('--scale'))
    const x=(e.clientX-b.left-b.width/2)/a
    const y=(e.clientY-b.top-b.height/2-c*x)/d
    const radius=Math.max(21,scale*92)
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
      if(panel.open||(e.pointerType==='mouse'&&e.button!==0))return
      e.preventDefault()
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
      if(down&&(state()==='playing'||state()==='journal'||(state()==='modal'&&get('again')?.textContent.trim()==='Reprendre')))primary()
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
  new ResizeObserver(fill).observe(stage)
  addEventListener('resize',()=>{clear();fill()})
  frame.addEventListener('load',()=>{
    const d=game()
    if(!d)return
    if(d.title)document.title=d.title+' · Pocket Studio'
    observer?.disconnect()
    observer=new MutationObserver(refresh)
    for(const n of ['cover','modal','again','go','veil','pause','branch','start','gesture','book','journal','visit']){
      const el=get(n)
      if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','disabled','class'],childList:true})
    }
    for (const type of ['keydown','keyup'])frame.contentWindow.addEventListener(type,keyboard,true)
    d.addEventListener('pointerdown',clear)
    refresh()
  })
  fill();refresh();frame.srcdoc=pocket.game
})()
