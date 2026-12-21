import * as T from 'three';
import {roomView} from './room-view.js';
import {outfit} from './costumes.js';
import {actor,animate} from './actor.js';
import {controls,audio} from './control.js';
import {progress} from './progress.js';
import {previewActor} from './gestures.js';

export function run(engines){
  const el=id=>document.getElementById(id);
  const text=(id,line)=>{if(el(id).textContent!==line)el(id).textContent=line};
  const show=(id,v)=>{el(id).hidden=!v};
  const message=line=>{text('notice',line);show('notice',!!line)};
  const book=JSON.parse(el('project').textContent),games=book.games;
  const store=progress(book,el('project').dataset.key,message),input=controls(el),music=audio(el);
  const game=el('game');
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas:game,antialias:true,alpha:false,powerPreference:'high-performance'})}
  catch{message('WebGL 2 indisponible. Active l’accélération graphique pour jouer.');show('cover',false);return}
  renderer.setSize(960,600,false);renderer.autoClear=false;
  document.title=book.name;text('brand',games.length===1&&games[0].title===book.name?'Pocket Studio':book.name);
  let mode='cover',index=store.initial,world,c,s,m,hero,scene,camera,paint,interior,dress,portrait,profile,closeup;
  let clock=0,lock=false,stamp=0,flash=0,broken=false;
  let posing=null,showcase=false,blockB=false;
  const stops=games.map((g,i)=>g.stop?i:-1).filter(i=>i>=0);
  const collected=()=>stops.filter(j=>store.get(j).keepsake===true).length;
  let page=0,answer='';
  function browse(offset){
    if(!stops.length)return;
    page=(page+offset+stops.length)%stops.length;
    const i=stops[page],entry=store.get(i),visited=store.accessible(i),g=games[i];
    text('chapter','Escale '+(page+1)+' / '+stops.length+'   ·   '+collected()+' souvenir'+(collected()>1?'s':''));
    text('souvenir',entry.keepsake?g.stop.treasure:visited?g.title:'Page à découvrir');
    text('excerpt',entry.keepsake?g.stop.secret:visited?'Sur l’île, suis la piste du coffre avec B. Tu pourras revenir chercher le souvenir après ta victoire.':'Poursuis le récit pour découvrir cette escale.');
    text('paths',visited?g.companion+'   ·   '+(entry.paths?.length||0)+' / 2 fins':'');
    show('visit',visited);
  }
  function journal(){
    if(mode==='journal'){state('cover');fit();return}
    if(!stops.length||mode!=='cover')return;
    page=Math.max(0,stops.findLastIndex(i=>i<=index&&store.accessible(i)));
    state('journal');browse(0);
  }
  el('book').onclick=el('shut').onclick=journal;
  el('visit').onclick=()=>open(stops[page]);
  el('earlier').onclick=()=>browse(-1);el('later').onclick=()=>browse(1);
  for(const key of ['a','b'])el('answer'+key).onclick=()=>{if(mode==='play'&&s.dialog)answer=key};
  const portraitCover=()=>!document.documentElement.hasAttribute('data-pocket')&&document.documentElement.clientWidth<=820&&document.body.clientHeight>document.documentElement.clientWidth*1.13;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function placeCover(tall){
    const stack=!!posing&&mode==='cover'&&tall;
    if(stack===showcase)return;
    showcase=stack;
    document.body.classList.toggle('showcase',stack);
    if(stack){
      el('heroScene').append(game,el('prev'),el('next'));
      el('cover').scrollTop=0;
    }else{
      el('screen').prepend(game);
      el('nav').insertBefore(el('prev'),el('dots'));
      el('nav').append(el('next'));
      fit();
    }
  }
  const isTouch=matchMedia('(pointer:coarse)').matches&&!document.documentElement.hasAttribute('data-pocket');
  function layout(){
    const innerWidth=document.documentElement.clientWidth,innerHeight=document.body.clientHeight;
    const side=isTouch&&innerWidth>innerHeight*1.23;
    const pad=Math.min(innerWidth*.153,145,innerHeight*.62);
    el('touch').classList.toggle('side',side);
    el('touch').style.setProperty('--pad',pad+'px');
    const height=innerHeight-(isTouch&&!side?Math.min(innerHeight*.44,192):0);
    const scale=Math.min((innerWidth-(side?2*pad+18:0))/960,height/600);
    const screen=el('screen');
    const tall=isTouch&&!side&&height-600*scale>=170;
    document.body.classList.toggle('tall',tall);
    const parent=tall?document.body:screen;
    if(el('hud').parentElement!==parent)parent.appendChild(el('hud'));
    document.body.style.setProperty('--half',300*scale+'px');
    screen.style.top=(height*.5)+'px';screen.style.transform='translate(-50%,-50%) scale('+scale+')';
    placeCover(portraitCover());
    show('touch',isTouch);
    if(isTouch){
      const size=side?1:Math.min(1,(innerHeight-height-7)/160);
      el('touch').style.transform='scale('+size+')';el('touch').style.transformOrigin='bottom center';
    }
  }
  window.addEventListener('resize',layout);new ResizeObserver(layout).observe(document.body);layout();
  function lights(scene){
    scene.add(new T.HemisphereLight(0xfff8ee,0x9cadcf,1.76));
    const key=new T.DirectionalLight(0xffefd8,2.1);key.position.set(-5,9,7);scene.add(key);
    const rim=new T.DirectionalLight(0x9aceff,1.2);rim.position.set(1,2,-4);scene.add(rim);
  }
  function release(group){
    const garbage=new Set();
    group?.traverse(obj=>{
      if(obj.isInstancedMesh)garbage.add(obj);
      if(obj.geometry)garbage.add(obj.geometry);
      for(const mat of [obj.material].flat())if(mat){
        garbage.add(mat);
        for(const v of Object.values(mat))if(v?.isTexture)garbage.add(v);
      }
    });
    for(const obj of garbage)obj.dispose();
  }
  function state(next){
    if(next!=='play'){paint?.hide?.();if(next!=='won'&&next!=='lost')music.stop()}
    if(mode==='cover'&&next!=='cover')posing?.leave();
    document.activeElement?.blur();mode=next;
    placeCover(portraitCover());
    answer='';
    show('journal',mode==='journal');show('cover',mode==='cover');show('hud',mode==='play');show('modal',!['journal','cover','play'].includes(mode));
  }
  const slots=()=>games.map((_,i)=>i).filter(i=>store.accessible(i));
  const pad=n=>String(n).padStart(2,'0');
  const talents={steady:'Précision',swift:'Vitesse',agile:'Agilité'};
  function open(i){
    music.stop();interior?.dispose();interior=null;paint?.dispose?.();release(scene);release(portrait);index=i;store.select(i);
    m=engines[games[i].id];world=store.setup(i,m);s=world.state;c=world.c;
    scene=new T.Scene();scene.background=new T.Color(c.sky);lights(scene);
    camera=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400);camera.position.set(0,0,45);
    const medal=book.mode==='campaign'&&i>0?c.trait:null;
    hero=actor(c.kind,c.color,medal);scene.add(hero);
    dress=outfit(T,hero,c);
    paint=m.view({scene,camera,hero,actor,THREE:T,c,lights,release,medal});
    portrait=new T.Scene();lights(portrait);
    profile=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400);
    profile.position.set(0,0,45);
    closeup=actor(c.kind,c.color,medal);portrait.add(closeup);
    const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x101324,transparent:true,opacity:.42,depthWrite:false}));
    shadow.position.set(5.82,-4.18,-1.7);shadow.scale.set(2.26,.24,1);portrait.add(shadow);
    closeup.position.set(5.8,-4.18,1);closeup.scale.setScalar(4.7);closeup.rotation.y=-.43;
    posing=c.saga?previewActor(T,portrait,closeup,shadow,c.saga.biome,el('gesture')):null;
    show('gesture',!!posing);
    show('book',stops.length>0);
    text('tally','Carnet  '+collected()+'/'+stops.length);
    const pool=slots();el('dots').replaceChildren();
    // Keep the chapter picker narrow enough for touch. Arrows still cycle all unlocked chapters.
    const left=Math.max(0,Math.min(pool.length-7,pool.indexOf(i)-3));
    for(const j of pool.slice(left,left+7)){
      const b=document.createElement('button');b.setAttribute('aria-label',games[j].title);b.title=games[j].title;
      b.setAttribute('aria-current',j===i?'true':'false');if(store.get(j).won)b.dataset.win='';
      b.onclick=()=>open(j);el('dots').append(b);
    }
    for(const id of ['prev','next','dots'])show(id,pool.length>1);
    text('counter',games.length===1&&(c.saga||c.alternate||c.id==='crossing')?'Deux fins possibles':pad(index+1)+' / '+pad(games.length));
    text('title',c.title);text('place',c.place);text('story',c.story);
    text('who',c.hero+'  ·  '+c.gear[coverLevel()]+'  /  '+talents[c.trait]);
    text('start',world.resumed?'Reprendre':store.get(i).last?'Revoir la fin':store.get(i).won&&c.routes.length?'Itinéraires':store.get(i).won?'Rejouer':'Jouer');
    state('cover');el('cover').scrollTop=0;fit();flash=0;
  }
  function coverLevel(){return store.get(index).won&&!world.resumed?2:Math.min(2,s.stage)}
  function fit(){
    if(mode!=='cover'||showcase)return;
    const title=el('title');title.style.fontSize='72px';
    for(let n=72;n>=39&&(el('intro').offsetHeight>365||title.scrollWidth>457);n-=3)title.style.fontSize=(n-3)+'px';
  }
  function change(dir){const pool=slots();if(pool.length>1)open(pool[(pool.indexOf(index)+dir+pool.length)%pool.length])}
  function start(fresh=false){
    if(broken||el('go').disabled)return;
    music.unlock();
    if(!fresh&&mode==='cover'&&store.get(index).won&&!world.resumed&&(c.routes.length||store.get(index).last)){modal('won');return}
    if(fresh){store.restart(index);open(index)}
    state('play');lock=false;hud();stamp=Math.floor(s.time);
  }
  function routes(){
    const outcome=s.fin||store.get(index).last?.fin;
    return c.routes.filter(r=>!r.when||r.when===outcome);
  }
  function modal(kind){
    if(mode==='play')world.checkpoint();
    state(kind);const win=kind==='won',pause=kind==='pause',h=m.hud(s,c);
    const [first,second]=win?routes():[];
    const title=pause?'En pause':win?(first?'À la croisée des chemins':'Mission accomplie'):'Nouvel essai';
    text('flag',c.title);text('result',title);
    const ending=win&&c.saga?(s.fin?s:store.get(index).last):null;
    if(ending){text('result',ending.fin==='peace'?'La trêve':'Duel remporté')}
    text('summary',pause?(c.saga?'Retrouve ta partie au même endroit, avec tes objets et tes liens.':h.hint):win?(ending?.fin==='peace'?c.saga.peace:c.saga&&!ending?'Choisis un itinéraire pour poursuivre ton récit.':c.ending):h.hint);
    text('detail',ending?c.saga.friends.map((f,i)=>f.name+'   '+ending.trust[i]+'/3').join('   ·   '):win?c.hero+' et '+c.companion+'  ·  '+c.gear[2]:c.hero+'  ·  '+c.gear[Math.min(2,s.stage)]+(h.bonus&&s.stage?'  /  '+h.bonus:''));
    if(win&&c.alternate){
      const alt=(s.fin||store.get(index).last?.fin)==='alt';
      const titles={soar:['La valse du port','Les violons du large'],bloom:['Le dégel','Une île pour deux'],forge:['Les feux de la ville','La berceuse']};
      text('result',(c.finaleTitles||titles[c.id])[Number(alt)]);
      text('summary',alt?c.alternate:c.ending);
      text('detail',c.hero+' et '+c.companion+'  ·  Fin '+(alt?'2':'1')+' sur 2');
    }
    if(win&&c.stop){
      const entry=store.get(index);
      text('detail',(entry.keepsake?c.stop.treasure:'Souvenir à retrouver')+'   ·   '+entry.paths.length+' / 2 fins');
    }
    if(win&&!first&&stops.length&&collected()===stops.length)
      text('detail','Carnet complet   ·   '+stops.length+' souvenirs retrouvés');
    const rescue=win&&c.id==='crossing'&&(s.fin||store.get(index).last?.fin);
    if(rescue){
      const freed=rescue==='song';
      text('result',freed?'Le chant retrouvé':'Le dernier passage');
      text('summary',freed?'Le petit reconnaît ta mélodie. Sa mère pousse le bac à quai. Ta sœur te rend ton gant rouge. « Tu savais qu’on les entendait à travers la coque ? »':c.ending);
      text('detail',freed?'Le bac et les deux baleines sont à l’abri.':'Et si tu répondais à l’appel sous les filets ?');
    }
    el('message').classList.toggle('split',!!second);
    const label=r=>(second?(r===first?'A   /   ':'B   /   '):'')+r.label+' · '+talents[c.carry?c.trait:r.gift];
    text('again',first?label(first):pause?'Reprendre':win&&book.mode==='library'&&games.length>1?'Jeu suivant':'Rejouer');
    show('branch',!!second);if(second)text('branch',label(second));
    show('redo',pause||!!first||(win&&games.length>1&&book.mode==='library'));
    text('back',book.mode==='campaign'?'Retour au récit':'Retour aux jeux');
    const box=el('message');
    box.style.scale='';box.style.transformOrigin='left top';
    const ratio=Math.min(1,548/box.offsetHeight);box.style.transform='scale('+ratio+') translateY(-50%)';
  }
  function route(r){store.open(r.to-1,index);open(r.to-1)}
  function primary(){
    if(broken||el('go').disabled)return;
    if(mode==='cover'||mode==='pause')start();
    else if(mode==='won'&&routes().length)route(routes()[0]);
    else if(mode==='won'&&book.mode==='library'&&games.length>1)change(1);
    else if(mode!=='play')start(true);
  }
  function pause(){if(mode==='play')modal('pause');else if(mode==='pause')start()}
  el('gesture').onclick=()=>{if(mode==='cover'&&!el('go').disabled)posing?.next()};
  el('pause').onclick=pause;el('go').onclick=el('again').onclick=primary;
  el('prev').onclick=()=>change(-1);el('next').onclick=()=>change(1);
  el('back').onclick=()=>open(index);el('redo').onclick=()=>start(true);
  el('branch').onclick=()=>{if(routes()[1])route(routes()[1])};
  function suspend(){
    if(mode==='play')modal('pause');
    input.reset();
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pointerdown',music.unlock,{once:true});
  window.addEventListener('keydown',music.unlock,{once:true});
  game.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;game.classList.add('pending');el('gesture').disabled=el('go').disabled=true;suspend();message('Rétablissement du rendu…')});
  game.addEventListener('webglcontextrestored',()=>{broken=false;message('')});
  function hud(){
    const h=m.hud(s,c);
    const dialog=(c.stop||c.id==='village'||c.id==='race')&&s.dialog;
    show('talk',!!dialog);show('bottom',!dialog);
    if(dialog){
      text('speaker',dialog.speaker);text('line',dialog.text);
      text('replya',dialog.a);show('answerb',!!dialog.b);text('replyb',dialog.b||'');
    }
    if(c.id==='crossing')show('stat',!!h.stat);
    else show('stat',true);
    text('task',s.room?'Dans la maison':c.id==='crossing'&&s.mode==='home'?'À bon port':c.chapters[Math.min(s.stage,2)]);text('gear',c.hero+' · '+c.gear[Math.min(s.stage,2)]);
    text('stat',h.stat||'');text('hint',h.hint);text('aText',h.a||'');text('bText',h.b||'');
    show('la',!!h.a);show('lb',!!h.b);show('reward',!c.alternate&&flash>s.time&&(c.id!=='crossing'||s.mode==='run'&&s.life>60));
    Array.from(el('ticks').children).forEach((e,i)=>e.classList.toggle('on',i<=s.stage));
  }
  function tick(){
    const {u,pressed}=input.poll();
    if(mode==='journal'){
      if(pressed.p||pressed.b)journal();
      else if(pressed.dir)browse(pressed.dir);
      else if(pressed.a&&!el('visit').hidden)open(stops[page]);
      return;
    }
    if(pressed.p){pause();return}
    if(mode!=='play'){
      blockB=u.b;
      if(mode==='cover'&&pressed.dir)change(pressed.dir);
      else if(pressed.a){primary();lock=mode==='play'}
      else if(pressed.b&&mode==='cover'){if(stops.length)journal();else el('gesture').click()}
      else if(pressed.b&&mode!=='cover'){if(mode==='won'&&routes()[1])route(routes()[1]);else open(index)}
      return;
    }
    if(lock){lock=u.a;u.a=false}
    if(blockB){blockB=u.b;u.b=false}
    if(answer&&s.dialog&&!s.prevA&&!s.prevB){u.a=answer==='a';u.b=answer==='b';answer=''}
    paint.input?.(u,s);
    const prev={hits:s.puzzle?.hits,fixed:s.puzzle?.done,event:s.event,duel:s.duel?.round,stage:s.stage,time:s.time,noteID:s.noteID,misses:s.misses};
    const before=s.dialog;
    m.step(s,u,c);world.append(u);music.step(c.id,s,prev);
    if(before!==s.dialog)answer='';
    if(s.status!=='playing'){modal(s.status);return}
    if((c.id==='crossing'||c.alternate)&&prev.event!==s.event){
      world.checkpoint();
      music.event(c.id,s,prev);
    }
    if(s.mode==='bench'){
      if(s.puzzle.hits>prev.hits)music.tone(261,.085,.13,0,'triangle');
      if(!prev.fixed&&s.puzzle.done)for(const [i,n] of [392,587,784].entries())music.tone(n,.32,.14,.08*i);
    }
    if(c.saga&&prev.event!==s.event){
      world.checkpoint();
      if(s.mode==='duel'&&prev.duel){music.tone(s.duel.dealt?196:392,.16,.17,0,'triangle');music.tone(s.duel.taken?130:523,.24,.14,.21)}
      else if(s.mode==='bag'||s.mode==='talk')music.tone(440,.13);
    }
    if(s.stage!==prev.stage||Math.floor(s.time)>stamp){
      stamp=Math.floor(s.time);world.checkpoint();
      if(s.stage!==prev.stage&&s.stage<3){
        flash=s.time+1.85;text('reward',c.gear[s.stage]+'  ·  '+(m.hud(s,c).bonus||talents[c.trait]));
      }
    }
  }
  function draw(dt){
    clock+=dt;
    if(mode==='play')hud()
    const frozen=mode==='cover'&&posing&&motion.matches;
    const album=mode==='cover'&&!!posing;
    if(c.saga)hero.visible=!album;
    const indoor=s.room&&mode!=='cover';
    if(indoor&&!interior)interior=roomView({actor,THREE:T,c});
    const frame=(indoor?interior:paint)(s,frozen?0:clock,frozen?0:dt,mode);
    animate(hero,Math.min(2,s.stage),frozen?0:clock);dress?.(motion.matches?0:clock,s.moving);
    // Keep landmarks alongside the portrait, never directly on the character’s head.
    const inset=album&&!showcase;
    if(camera.userData.inset!==inset&&posing){
      camera.userData.inset=inset;
      camera.left=-12;camera.right=inset?7.68:12;
      camera.top=inset?6.15:7.5;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    }
    renderer.clear();renderer.render(frame?.scene||scene,frame?.camera||camera);
    if(frame?.front){renderer.clearDepth();renderer.render(frame.front,frame.eye)}
    if(c.saga&&(mode==='cover'||(mode==='won'&&!frame?.scene))){
      if(posing&&mode==='cover')posing.draw(clock,dt,coverLevel(),showcase);
      else{
        closeup.userData.mood=mode==='won'?'glad':'idle';
        animate(closeup,coverLevel(),clock);
        closeup.rotation.y=-.43+.06*Math.sin(clock*1.6);
      }
      renderer.clearDepth();renderer.render(portrait,profile);
    }
  }
  let last=0,debt=0;
  function loop(ms){
    const dt=last?Math.max(0,Math.min(.18,(ms-last)/1000)):0;last=ms;
    if(!document.hidden&&!broken){
      debt+=dt;
      while(debt+1e-10>=1/60){tick();debt-=1/60}
      draw(dt);
      if(el('go').disabled&&!broken&&!renderer.getContext().isContextLost()){
        game.classList.remove('pending');
        el('gesture').disabled=el('go').disabled=false;
      }
    }
    requestAnimationFrame(loop);
  }
  open(index);document.fonts.ready.then(fit);requestAnimationFrame(loop);
}
