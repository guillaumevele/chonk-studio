import {foley} from './foley.js';

export function controls(el){
  const letter=e=>/^Key[AQ]$/.test(e.code)&&/^[aq]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.code;
  const standalone=!document.documentElement.hasAttribute('data-pocket');
  const shifts=['ShiftLeft','ShiftRight'];
  let usingKeys=matchMedia('(pointer:fine)').matches;
  const keyboard=()=>standalone?usingKeys:document.documentElement.hasAttribute('data-keys');
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')usingKeys=false},true);
  if(standalone&&usingKeys){
    const en=document.documentElement.lang==='en';
    for(const id of ['go','book','gesture','answera','answerb','la','lb']){
      const badge=el(id)?.querySelector('.key');
      if(!badge)continue;
      const shortcut=document.createElement('kbd');
      shortcut.textContent=badge.textContent==='A'?(en?'Space':'Espace'):id==='lb'?(en?'Shift / X':'Maj / X'):'X';
      badge.append(shortcut);
    }
  }
  const pending=new Set();
  const taps=new Set();
  const keys=new Set(),touch={x:0,y:0,a:new Set(),b:new Set()};
  const names=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyZ','KeyB','KeyX','Space','Enter','KeyP','Escape','KeyW','KeyS','KeyD','KeyQ'];
  const kartButtons=['kartUse','kartRear'],held=new Map();
  let old={},pointer=null,driving=false,blockedCombo=false,blockedRear=false;
  function setDriving(next){
    if(next===driving)return;
    driving=next;
    // The shell intercepts keyboard events before the iframe. Scope its shortcuts
    // to the same simulation state, including in multi-game cartridges.
    document.documentElement.toggleAttribute('data-kart-input',driving);
    if(!driving){
      held.clear();
      for(const id of kartButtons){taps.delete(id);el(id)?.classList.remove('down')}
    }
  }
  function reset(){
    setDriving(false);
    keys.clear();taps.clear(); touch.x=touch.y=0;pending.clear();touch.a.clear();touch.b.clear();
    pointer=null;el('stick').firstChild.style.transform='';
    for(const id of ['a','b'])el(id).classList.remove('down');
  }
  const loopButton=el('loop');
  // A second finger can lift without a compatibility click while the first holds thrust.
  loopButton?.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'){e.preventDefault();loopButton.setPointerCapture(e.pointerId)}
  });
  loopButton?.addEventListener('pointerup',e=>{
    if(e.pointerType==='touch'&&!loopButton.hidden)taps.add('loop');
  });
  loopButton?.addEventListener('click',e=>{
    if(e.pointerType!=='touch'||!e.detail)taps.add('loop');
  });
  window.addEventListener('keydown',e=>{
    if(e.target.isContentEditable||e.target.matches?.('input,textarea,select'))return;
    if(names.includes(e.code)||shifts.includes(e.code))usingKeys=true;
    if(shifts.includes(e.code)){
      // Keep Shift+Tab available in menus, answers and focused controls.
      if(standalone&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
        !el('hud')?.hidden&&el('bottom')?.hidden===false&&!e.target.matches?.('button')){
        keys.add(e.code);taps.add(e.code);
      }
      return;
    }
    if(e.code==='KeyL'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      if(!e.repeat&&!el('loop')?.hidden)taps.add('loop');
      return;
    }
    const kart=e.code==='KeyE'?'kartUse':e.code==='KeyR'?'kartRear':
      ['Space','Enter'].includes(e.code)&&kartButtons.includes(e.target.id)?e.target.id:null;
    if(kart){
      if(!driving||e.altKey||e.ctrlKey||e.metaKey)return;
      e.preventDefault();
      if(!e.repeat){held.set(e.code,kart);taps.add(kart)}
      return;
    }
    if(!names.includes(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['Space','Enter'].includes(e.code)&&e.target.matches?.('button:focus-visible'))return;
    e.preventDefault();keys.add(letter(e));
    if(!e.repeat)taps.add(letter(e));
    if(!e.repeat&&['KeyA','KeyZ','KeyB','KeyX','Space','Enter'].includes(letter(e)))taps.add(['KeyB','KeyX'].includes(letter(e))?'b':'a');
  });
  window.addEventListener('keyup',e=>{keys.delete(letter(e));held.delete(e.code)});
  for(const id of kartButtons){
    const node=el(id);
    if(!node)continue;
    node.onpointerdown=e=>{
      if(!driving||e.button!==0)return;
      e.preventDefault();node.setPointerCapture(e.pointerId);
      held.set(e.pointerId,id);taps.add(id);node.classList.add('down');
    };
    node.onpointercancel=node.onlostpointercapture=node.onpointerup=e=>{
      if(!held.delete(e.pointerId))return;
      if(e.type!=='pointerup')taps.delete(id);
      node.classList.remove('down');
    };
    // An assistive click has no corresponding pointerdown or keydown.
    node.onclick=e=>{if(driving&&e.detail===0)taps.add(id)};
    node.oncontextmenu=e=>e.preventDefault();
  }
  for(const id of ['a','b']){
    const b=el(id);
    const fingers=touch[id];
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      fingers.add(e.pointerId);pending.add(e.pointerId);b.classList.add('down');
    };
    b.onpointercancel=b.onlostpointercapture=b.onpointerup=e=>{
      if(!fingers.delete(e.pointerId))return;
      if(pending.delete(e.pointerId)&&e.type==='pointerup')taps.add(id);
      if(!fingers.size)b.classList.remove('down');
    };
  }
  const pad=el('stick');
  const move=e=>{
    if(e.pointerId!==pointer)return;
    const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const d=Math.hypot(x,y),k=Math.max(d,r.width*.28);
    touch.x=d<7?0:x/k;touch.y=d<7?0:-y/k;
    pad.firstChild.style.transform='translate('+touch.x*r.width*.21+'px,'+(-touch.y*r.height*.21)+'px)';
  };
  pad.onpointerdown=e=>{if(pointer==null){pointer=e.pointerId;pad.setPointerCapture(pointer);move(e)}};
  pad.onpointermove=move;
  pad.onpointercancel=pad.onlostpointercapture=pad.onpointerup=e=>{
    if(e.pointerId===pointer){pointer=null;touch.x=touch.y=0;pad.firstChild.style.transform=''}
  };
  const key=(...codes)=>codes.some(k=>keys.has(k)||taps.has(k));
  function poll(racing=false,flying=false){
    setDriving(racing);
    let x=key('ArrowRight','KeyD')-key('ArrowLeft','KeyQ')||touch.x;
    let y=key('ArrowUp','KeyW')-key('ArrowDown','KeyS')||touch.y;
    let a=key('KeyZ','KeyA','Space','Enter')||touch.a.size>0,b=key('KeyB','KeyX',...shifts)||touch.b.size>0,p=key('Escape','KeyP');
    a=a||taps.has('a');b=b||taps.has('b');
    let use=taps.has('kartUse'),rear=taps.has('kartRear'),useHeld=false,rb=false,lb=false;
    const loop=taps.has('loop');
    pending.clear();taps.clear();
    for(const id of held.values()){
      if(id==='kartRear')rear=true;
      if(id==='kartUse')useHeld=true;
    }
    try{for(const g of navigator.getGamepads()){
      if(!g)continue;
      const btn=i=>!!g.buttons[i]?.pressed;
      const axis=v=>g.id==='Pocket Studio Virtual'||Math.abs(v)>.19?v:0;
      x=x||btn(15)-btn(14)||axis(g.axes[0]||0);
      y=y||btn(12)-btn(13)||-axis(g.axes[1]||0);
      a=a||btn(0);b=b||btn(1);p=p||btn(9);
      rb=rb||btn(5);lb=lb||btn(4);
    }}catch{}
    // Avoid firing on the way out of the garage or resuming a paused drive.
    blockedCombo=a&&y>.6&&(!driving||blockedCombo);
    blockedRear=lb&&(!driving||blockedRear);
    if(driving){
      use=use||(rb&&!old.rb);
      rear=rear||(lb&&!blockedRear);
      if(blockedCombo)y=0;
      // Emit only the existing recordable inputs. E is a pulse, R is a hold.
      if(use){a=true;y=1}
      else if(rear)y=-1;
      el('kartUse')?.classList.toggle('down',use||useHeld||rb||a&&y>.6);
      el('kartRear')?.classList.toggle('down',y<-.6);
    }
    const v=n=>Math.max(-100,Math.min(100,Math.round(n*100)))/100;
    const u={x:v(x),y:v(y),a,b},dir=x>.55?1:x<-.55?-1:0;
    const pressed={a:a&&!old.a,b:b&&!old.b,p:p&&!old.p,dir:dir!==old.dir?dir:0};
    if(flying&&(loop||rb&&!old.rb))u.loop=true;
    old={a,b,p,dir,rb};return {u,pressed};
  }
  return {poll,reset,keyboard};
}

export function audio(el){
  let ac,silent=false,output,mix;
  const active=()=>mix&&!silent&&ac.state==='running';
  const stop=()=>mix?.stop();
  function unlock(){
    if(silent)return;
    try{
      if(!ac){
        ac=new AudioContext();output=ac.createGain();output.gain.value=.46;
        output.connect(ac.destination);mix=foley(ac,output);
      }
      if(ac.state==='suspended')ac.resume().catch(()=>{});
    }catch{}
  }
  el('sound').onclick=()=>{
    silent=!silent;el('wave').setAttribute('d',silent?'M17 10l4 4m0-4-4 4':'M17 8q4 4 0 8');
    el('sound').setAttribute('aria-pressed',String(!silent));unlock();
    if(silent)stop();
    if(output)output.gain.value=silent?0:.46;
  };
  function tone(...args){
    if(active())mix.tone(...args);
  }
  function event(id,s,prev){
    if(active())mix.event(id,s,prev);
  }
  return {unlock,tone,event,stop,step(id,s,prev){
    if(!active())return;
    mix.step(id,s,prev);
    if(id==='echo'&&s.noteID!==prev.noteID)tone(s.note<0?115:s.note===0?293.66:440,.52,.33,0,'triangle');
    if(id==='beat'){
      const i=Math.floor(s.time*s.bpm/60);
      if(Math.floor(prev.time*s.bpm/60)!==i||prev.time===0){
        tone(i%4?920:145,.13,i%4?.17:.38);
        const base=[110,87.31,130.81,98][(i>>2)%4];
        if(s.band&1)tone(base,.39,.45,0,'triangle');
        if(s.band&2)for(const h of [2,2.52,3])tone(base*h,.4,.14,.08);
        if(s.band&4)tone(base*[4,6,5.04,3][i%4],.34,.19,0,'triangle');
      }
      if(s.misses>prev.misses)tone(88,.28);
    }
    if(s.stage>prev.stage&&(s.status!=='playing'||s.event===prev.event||!s.sound?.length))
      for(const [i,n] of [392,494,587,784].entries())tone(n,.32,.18,.08*i);
    if(s.status==='lost')tone(117,.54,.27);
  }};
}
