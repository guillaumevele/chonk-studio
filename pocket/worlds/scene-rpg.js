import {animate} from './actor.js';
import {workbench} from './workbench.js';
import {arena} from './arena.js';
import {view as village} from './rpg-town.js';
import {actions} from './duel.js';
import {ready} from './rpg.js';

const glyph={
 tonic:'M9 3h6m-5 0v7l-4 5a4 4 0 0 0 3 6h6a4 4 0 0 0 3-6l-4-5V3M8 14h8',
 blade:'M8 16 6 14 16 4l5-1-1 5-10 10ZM3 12l9 9M3 21l4-4',
 charm:'M4 10l5-6h6l5 6-8 11ZM4 10h16M9 4l3 6 3-6m-3 6v11',
 guard:'M12 3 4 6v6q0 6 8 9 8-3 8-9V6ZM12 3v18',
 power:'M3 9h6M2 14h5m-2 5h4M10 15l4-7 8-5-3 9-7 5zM10 15l-2 2',
 assist:'M10 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 19v-2a5 4 0 0 1 10 0v2m8-11a3 3 0 1 1-6 0 3 3 0 1 1 6 0m-5 6q7-2 7 4v1',
 peace:'M4 21q6-12 16-17M5 18C2 4 16 6 21 3q0 17-16 15Z',
 bag:'M8 7V5a4 4 0 0 1 8 0v2M5 20V10a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v10q-7 2-14 0ZM8 14h8v4H8Z',
 pause:'M9 6v12m6-12v12'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyph[name]+'"/></svg>';
const markup=en=>`
<nav id="speakers"><button class="person" id="npc0"></button><button class="person" id="npc1"></button><button class="person" id="npc2"></button>
<button id="journal">${icon('bag')}${en?'Bag and bonds':'Sac et liens'}</button></nav>
<section id="words" class="box"><div><strong id="whoName"></strong><span id="whoRole"></span></div>
<p id="line" aria-live="polite"></p><div id="gain"></div>
<div id="choices"><button id="sayA" class="hot"><b class="key">A</b><span id="replyA"></span></button><button id="sayB"><b class="key">B</b><span id="replyB"></span></button></div></section>
<section id="pouch" class="box"><div class="row apart"><h3 id="bagTitle"></h3><span class="cap" id="settlement"></span></div>
<div id="items">${['tonic','blade','charm'].map(k=>'<div class="item"><div class="row">'+icon(k)+'<b></b></div><strong></strong><small></small></div>').join('')}</div>
<span class="cap">${en?'Village bonds':'Liens du village'}</span><div id="bonds">${[0,1].map(()=>'<div class="bond"><div class="row"><b></b><span class="pips"><i></i><i></i><i></i></span></div><small></small></div>').join('')}</div>
<div class="row apart"><p id="footnote"></p><button id="closeBag"><b class="key">B</b>${en?'Back':'Retour'}</button></div></section>
<section id="bench"><div id="worktip" class="box"><strong id="calibrate">${en?'The mechanism':'Le mécanisme'}</strong><span id="objective"></span></div>
<div id="bar"><button id="leaveBench"><b class="key">B</b>Village</button><span>${en?'Arrows or drag to tilt':'Flèches ou glisser pour incliner'}</span><button id="brake"><b class="key">A</b>${en?'Brake':'Freiner'}</button></div></section>
<section id="fight">
<div id="health"><div><div class="row apart"><strong id="heroName"></strong><b id="hp"></b></div><div class="track"><i id="heroBar"></i></div></div>
<div><span id="intent"></span><p id="warning"></p></div>
<div><div class="row apart"><strong id="rivalName"></strong><b id="foe"></b></div><div class="track"><i id="enemyBar"></i></div></div></div>
<button id="duelPause" aria-label="Pause">${icon('pause')}</button>
<div id="duelTip"></div>
<div id="moves" class="box"><div class="row"><span id="explain" aria-live="polite"></span><span id="energy"></span></div>
<div class="keys">${['blade','guard','power','tonic','assist','peace'].map((k,i)=>'<button id="move'+i+'">'+icon(k)+'<span></span><small></small></button>').join('')}</div></div></section>
<section id="setback" class="box"><h3>${en?'Take a breath':'Un peu de répit'}</h3><p>${en?'You lost the duel. Your bag and your bonds are safe. Fight again or go back to the village for help.':'Le duel est perdu. Ta sacoche et tes liens sont intacts. Reprends le combat ou retourne au village pour chercher du renfort.'}</p>
<div class="row"><button id="retry" class="hot"><b class="key">A</b>${en?'Try again':'Nouvel essai'}</button><button id="village"><b class="key">B</b>Village</button></div></section>
<button id="asidePause" aria-label="Pause">${icon('pause')}</button>`;

export function view(ctx){
  const {THREE:T,c,hero,actor,lights,release}=ctx,en=c.lang==='en';
  const walk=village(ctx);
  const rival=c.saga.rival,people=[...c.saga.friends,rival];
  const screen=document.getElementById('screen'),quest=document.createElement('div');
  quest.id='quest';quest.innerHTML=markup(en);quest.hidden=true;screen.append(quest);
  const el=id=>quest.querySelector('#'+id),show=(id,v)=>{el(id).hidden=!v};
  const text=(id,line)=>{if(el(id).textContent!==line)el(id).textContent=line};
  let battle,duelScene,duelCamera,duelist,npcScene,npcCamera,speaker,who=-1,previous='',dest=-1;
  let queue=[],table,workScene,workEye,drag,braking=false;
  const clear=()=>{drag=null;braking=false};
  const tilt=e=>{
    if(drag?.id!==e.pointerId)return;
    const r=el('bench').getBoundingClientRect();
    drag.x=Math.max(-1,Math.min(1,(e.clientX-drag.left)/(r.width*.09)));
    drag.y=Math.max(-1,Math.min(1,(drag.top-e.clientY)/(r.width*.09)));
  };
  const board=el('bench');
  board.onpointerdown=e=>{
    if(e.target.closest('button')||drag)return;
    board.setPointerCapture(e.pointerId);
    drag={left:e.clientX,top:e.clientY,id:e.pointerId,x:0,y:0};
  };
  board.onpointermove=tilt;
  board.onpointercancel=board.onlostpointercapture=board.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null};
  el('brake').onpointerdown=e=>{el('brake').setPointerCapture(e.pointerId);braking=true};
  el('brake').onpointercancel=el('brake').onlostpointercapture=el('brake').onpointerup=()=>{braking=false};
  el('leaveBench').onclick=()=>tap('b');
  const tap=key=>{queue=[{}, {[key]:true},{}];dest=-1};
  for(const id of ['sayA','retry'])el(id).onclick=()=>tap('a');
  for(const id of ['sayB','closeBag','journal','village'])el(id).onclick=()=>tap('b');
  el('duelPause').onclick=el('asidePause').onclick=()=>document.getElementById('pause').click();
  for(let i=0;i<3;i++){
    text('npc'+i,people[i].name);
    el('npc'+i).onclick=()=>{dest=i;queue=[]};
  }
  let latest,followFocus=false;
  for(let i=0;i<6;i++)el('move'+i).onclick=()=>{
    if(!latest||latest.timer)return;
    const diff=(i-latest.cursor+6)%6;
    queue=[{}];for(let n=0;n<Math.min(diff,6-diff);n++)queue.push({x:diff>3?-1:1},{});
    queue.push({a:true},{});
  };
  function input(u,s){
    if(s.mode==='duel'&&(u.x||u.y||u.b)&&document.activeElement?.closest('#moves .keys'))followFocus=true;
    if(s.mode==='bench'){
      if(drag&&!u.x&&!u.y){u.x=Math.round(drag.x*100)/100;u.y=Math.round(drag.y*100)/100}
      if(braking)u.a=true;
    }
    if(u.x||u.y||u.a||u.b){dest=-1;queue=[];return}
    if(dest>=0&&s.mode==='walk'){
      if(s.near===dest)tap('a');
      else{
        const p=s.people[dest],dx=p.x-s.x,dy=p.y-s.y;
        u.x=Math.abs(dx)<.1?0:Math.sign(dx);u.y=Math.abs(dy)<.1?0:Math.sign(dy);
      }
    }
    if(queue.length)Object.assign(u,queue.shift());
  }
  function hide(){
    followFocus=false;clear();delete document.body.dataset.interaction;quest.hidden=true;dest=-1;queue=[];previous='';
  }
  function refresh(s,mode){
    latest=s;
    if(mode!=='play'){if(!quest.hidden)hide();return}
    const k=s.mode;
    const token=[k,s.puzzle?.done,s.near,s.stage,s.event,s.cursor,s.timer>0,s.life>0].join('/');
    if(k==='duel'&&followFocus){
      followFocus=false;el('move'+s.cursor).focus({preventScroll:true});
    }
    if(previous===token)return;
    previous=token;
    quest.hidden=false;
    if(k!=='walk')document.body.dataset.interaction=k;else delete document.body.dataset.interaction;
    const words=k==='talk'||k==='reply';
    show('speakers',k==='walk');show('words',words);show('fight',k==='duel');show('pouch',k==='bag');show('setback',k==='setback');
    show('bench',k==='bench');if(k!=='bench')clear();
    show('asidePause',k!=='walk'&&k!=='duel');
    if(k==='walk'){
      for(const [i,p] of s.people.entries()){
        const btn=el('npc'+i);
        btn.style.left=(480+40*p.x)+'px';btn.style.top=(300-40*p.y-91)+'px';
        btn.classList.toggle('active',s.near===i);btn.classList.toggle('visited',s.visited[i]);
      }
    }else if(k==='bench'){
      text('calibrate',s.puzzle.done?(en?'Mechanism set':'Mécanisme réglé'):(en?{harbor:'The winch',grove:'The mill',summit:'The rail switch'}:{harbor:'Le treuil',grove:'Le moulin',summit:'L’aiguillage'})[c.saga.biome]);
      text('objective',s.puzzle.done?(en?'The way is clear.':'Le passage est libre.'):(en?'Guide the ball into the glowing ring.':'Guide la bille dans l’anneau lumineux.'));
    }else if(words){
      const f=people[s.speaker],friend=s.speaker!==2,
        known=friend&&s.visited[s.speaker],reply=k==='reply';
      const give=known&&s.bag.tonic&&s.trust[s.speaker]<3;
      text('whoName',f.name);text('whoRole',f.role+(friend?(en?'   ·   Trust ':'   ·   Confiance ')+s.trust[s.speaker]+'/3':''));
      const hello=s.trust[s.speaker]?(en?'You can count on me during the duel.':'Tu peux compter sur moi pendant le duel.'):(en?'If you have a remedy to share, I could use a hand.':'Si tu as un remède à partager, j’ai besoin d’un coup de main.');
      text('line',reply?s.reply:known?hello:f.line);
      text('gain',s.gain);show('gain',reply);
      text('replyA',reply?(en?'Continue':'Continuer'):known?give?(en?'Offer a remedy · ':'Offrir un soin · ')+c.saga.items.tonic:(en?'Goodbye':'Au revoir'):friend?f.choices[0].label:c.saga.workbench&&!s.fixed?(en?'Set the mechanism before the duel':'Régler le mécanisme avant le duel'):(en?'Accept the duel':'Accepter le duel'));
      text('replyB',known?(en?'Leave':'Repartir'):friend?f.choices[1].label:(en?'Prepare in the village':'Me préparer au village'));
      show('sayB',!reply&&(!known||give));
    }else if(k==='bag'){
      const items=c.saga.items;
      text('bagTitle',en?c.hero+'’s bag':'Sac de '+c.hero);text('settlement',c.place);
      const usage=en?['Recover 8 HP or give away','Stronger attack','Makes a truce possible']:['Récupérer 8 PV ou offrir','Attaque renforcée','Permettre une trêve'];
      for(const [i,key] of ['tonic','blade','charm'].entries()){
        const item=el('items').children[i];item.classList.toggle('empty',!s.bag[key]);
        item.querySelector('b').textContent='× '+s.bag[key];
        item.querySelector('strong').textContent=items[key];
        item.querySelector('small').textContent=usage[i];
      }
      for(const [i,f] of c.saga.friends.entries()){
        const box=el('bonds').children[i];box.querySelector('b').textContent=f.name;
        Array.from(box.querySelectorAll('i')).forEach((p,j)=>p.classList.toggle('on',j<s.trust[i]));
        box.querySelector('small').textContent=!s.visited[i]?(en?'Not met yet':'À rencontrer'):!s.trust[i]?(en?'A gift can bring you closer':'Un don peut vous rapprocher'):i?(en?'Shares healing and focus':'Partage un soin et de l’élan'):(en?'Fights by your side':'Riposte à tes côtés');
      }
      text('footnote',ready(s)?(en?'Both witnesses support you. Offer the truce in round three.':'Les deux témoins te soutiennent. Propose la trêve au troisième tour.'):(en?'For a truce, win over both witnesses and keep the charm. A gift builds trust.':'Pour la trêve, réunis les deux témoins et le charme. Un don tisse un lien.'));
    }else if(k==='duel'){
      const d=s.duel,list=actions(d,c);
      text('heroName',c.hero);text('rivalName',rival.name);text('hp',d.hp+' / '+d.maxHp+(en?' HP':' PV'));text('foe',d.foe+' / '+d.maxFoe+(en?' HP':' PV'));
      el('heroBar').style.width=100*d.hp/d.maxHp+'%';el('enemyBar').style.width=100*d.foe/d.maxFoe+'%';
      text('intent',s.timer?(en?'Round ':'Tour ')+(d.round-1):(en?'Round ':'Tour ')+d.round+'   ·   '+d.intent);text('warning',s.timer?d.log:d.hint);
      text('energy',(en?'Focus ':'Élan ')+d.energy+(en?'/3   ·   B  Guard':'/3   ·   B  Garde'));text('explain',s.timer?(en?'Next move   ·   ':'Prochaine action   ·   ')+(d.outcome==='fight'?d.intent:(en?'End of the duel':'Fin du duel')):list[s.cursor].hint);
      show('duelTip',!s.timer);
      text('duelTip',s.life?s.toast:s.timer?d.log:document.body.classList.contains('tall')?(en?'Tap a move to play':'Touche une action pour jouer'):(en?'Arrows to choose   ·   A to act':'Flèches pour choisir   ·   A pour agir'));
      for(const [i,r] of list.entries()){
        const btn=el('move'+i);
        btn.classList.toggle('off',!r.enabled);btn.classList.toggle('hot',s.cursor===i);
        btn.setAttribute('aria-pressed',String(s.cursor===i));btn.setAttribute('aria-disabled',String(!r.enabled||s.timer>0));
        btn.querySelector('span').textContent=r.label;
        btn.querySelector('small').textContent=[d.blade?'+1':'','B',(en?'3 focus':'3 élans'),'× '+d.stock,'× '+d.allies.length,ready(s)?(en?'Round 3':'Tour 3'):(en?'Bonds':'Liens')][i];
      }
    }
  }
  function paint(s,t,dt,mode){
    refresh(s,mode);
    if(s.mode==='bench'&&(mode==='play'||mode==='pause')){
      if(!table){
        workScene=new T.Scene();workScene.background=new T.Color(c.sky);lights(workScene);
        workEye=new T.PerspectiveCamera(38,1.6,.1,150);
        table=workbench({...ctx,scene:workScene,camera:workEye});
      }
      table(s,t,dt);return {scene:workScene,camera:workEye};
    }
    if((s.mode==='duel'||s.mode==='setback')&&(mode==='play'||mode==='pause'||mode==='won')){
      if(!battle){
        duelScene=new T.Scene();duelScene.background=new T.Color(c.sky);lights(duelScene);
        duelCamera=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400);duelCamera.position.z=45;
        duelist=actor(c.kind,c.color,ctx.medal);duelScene.add(duelist);
        battle=arena({...ctx,scene:duelScene,camera:duelCamera,hero:duelist});
      }
      battle(s,t,dt);return {scene:duelScene,camera:duelCamera};
    }
    hero.userData.mood=s.mode==='walk'&&s.near>=0? (s.near===2?'brave':s.trust[s.near]?'glad':'listen'):'idle';
    walk(s,t,dt);
    if((s.mode==='talk'||s.mode==='reply')&&mode==='play'){
      if(who!==s.speaker){
        release(npcScene);
        const f=people[s.speaker];who=s.speaker;
        npcScene=new T.Scene();lights(npcScene);
        npcCamera=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400);npcCamera.position.z=45;
        const shade=new T.Mesh(new T.PlaneGeometry(24,15),new T.MeshBasicMaterial({color:0x061124,transparent:true,opacity:.57,depthWrite:false}));
        shade.position.z=-6;npcScene.add(shade);
        speaker=actor(f.kind,f.color);npcScene.add(speaker);speaker.rotation.y=.34;
      }
      const tall=document.body.classList.contains('tall');
      speaker.position.set(tall?0:-8.75,tall?-.4:-5.72,0);speaker.scale.setScalar(tall?3.7:4.48);
      speaker.userData.mood=s.speaker===2?'brave':s.mode==='talk'?'listen':s.trust[s.speaker]?'glad':'doubt';
      animate(speaker,s.speaker===2?2:Math.min(2,s.trust[s.speaker]),t);
      return {front:npcScene,eye:npcCamera};
    }
  }
  paint.input=input;
  paint.hide=hide;
  paint.dispose=()=>{hide();release(workScene);release(duelScene);release(npcScene);quest.remove()};
  return paint;
}
