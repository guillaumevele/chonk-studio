import {foley} from './foley.js';

export function controls(el){
  const letter=e=>/^Key[AQ]$/.test(e.code)&&/^[aq]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.code;
  const taps=new Set();
  const keys=new Set(),touch={x:0,y:0,a:false,b:false};
  const names=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyZ','KeyB','KeyX','Space','Enter','KeyP','Escape','KeyW','KeyS','KeyD','KeyQ'];
  let old={},pointer=null;
  function reset(){
    keys.clear();taps.clear(); Object.assign(touch,{x:0,y:0,a:false,b:false});
    pointer=null;el('stick').firstChild.style.transform='';
    for(const id of ['a','b'])el(id).classList.remove('down');
  }
  window.addEventListener('keydown',e=>{
    if(!names.includes(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['Space','Enter'].includes(e.code)&&e.target.matches?.('button:focus-visible'))return;
    e.preventDefault();keys.add(letter(e));
    if(!e.repeat)taps.add(letter(e));
    if(!e.repeat&&['KeyA','KeyZ','KeyB','KeyX','Space','Enter'].includes(letter(e)))taps.add(['KeyB','KeyX'].includes(letter(e))?'b':'a');
  });
  window.addEventListener('keyup',e=>keys.delete(letter(e)));
  for(const id of ['a','b']){
    const b=el(id);
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[id]=true;taps.add(id);b.classList.add('down')};
    b.onpointercancel=b.onlostpointercapture=b.onpointerup=e=>{if(e.type==='pointercancel')taps.delete(id);touch[id]=false;b.classList.remove('down')};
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
  function poll(){
    let x=key('ArrowRight','KeyD')-key('ArrowLeft','KeyQ')||touch.x;
    let y=key('ArrowUp','KeyW')-key('ArrowDown','KeyS')||touch.y;
    let a=key('KeyZ','KeyA','Space','Enter')||touch.a,b=key('KeyB','KeyX')||touch.b,p=key('Escape','KeyP');
    a=a||taps.has('a');b=b||taps.has('b');taps.clear();
    try{for(const g of navigator.getGamepads()){
      if(!g)continue;
      const btn=i=>!!g.buttons[i]?.pressed;
      const axis=v=>g.id==='Pocket Studio Virtual'||Math.abs(v)>.19?v:0;
      x=x||btn(15)-btn(14)||axis(g.axes[0]||0);
      y=y||btn(12)-btn(13)||-axis(g.axes[1]||0);
      a=a||btn(0);b=b||btn(1);p=p||btn(9);
    }}catch{}
    const v=n=>Math.max(-100,Math.min(100,Math.round(n*100)))/100;
    const u={x:v(x),y:v(y),a,b},dir=x>.55?1:x<-.55?-1:0;
    const pressed={a:a&&!old.a,b:b&&!old.b,p:p&&!old.p,dir:dir!==old.dir?dir:0};
    old={a,b,p,dir};return {u,pressed};
  }
  return {poll,reset};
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
