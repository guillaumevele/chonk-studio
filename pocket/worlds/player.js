import * as T from 'three';
import {englishHUD,englishDialog} from './game-en.js';
import {pitting,pitHud,pitLoose} from './pit.js';
import {pitPanel} from './pit-view.js';

// Only engine notices pass through this table. Authored fields remain literal.
const notices=new Map([
  ['Les maisons sont ouvertes. Escale en cours relancée, carnet et victoires conservés.','Houses are open. Your stop restarted. Your journal and wins are safe.'],
  ['Nouvelles règles. Essais concernés relancés, victoires conservées.','Updated rules. Affected runs restarted. Wins kept.'],
  ['Progression reprise. Essai modifié à recommencer.','Progress restored. Restart the changed run.'],
  ['Progression reprise. Les nouvelles escales sont disponibles.','Progress restored. New stops unlocked.'],
  ['Parcours modifié. L’ancienne progression reste dans sa version.','Course changed. Your progress is safe in the earlier version.'],
  ['Règles mises à jour. Essai en cours relancé, victoires conservées.','Rules updated. Run restarted. Wins kept.'],
  ['Difficulté illisible. Mission relancée au niveau initial.','Invalid difficulty. Restarted at the original level.'],
  ['Sauvegarde locale indisponible','Local save unavailable'],
  ['Sauvegarde indisponible. Partie en mémoire uniquement.','Unable to save. Your game will last only in this tab.'],
  ['Reprise illisible. Mission relancée au départ.','Invalid save. Mission restarted.'],
  ['Limite de reprise atteinte à 30 min. La partie continue.','The 30-minute resume limit has been reached. You can keep playing.'],
  ['WebGL 2 indisponible. Active l’accélération graphique pour jouer.','WebGL 2 unavailable. Enable graphics acceleration to play.'],
  ['Rétablissement du rendu…','Restoring graphics…']
]);
import {roomView} from './room-view.js';
import {outfit} from './costumes.js';
import {actor,animate} from './actor.js';
import {controls,audio} from './control.js';
import {podium,scoreVol} from './podium.js';
import {instruments} from './race-hud.js';
import {startingLights} from './race-start.js';
import {progress} from './progress.js';
import {previewActor} from './gestures.js';

export function run(engines,makePress){
  const el=id=>document.getElementById(id);
  // Only an unopened surprise wires this event. No dedication enters the replay.
  let pendingLetter=el('presentRead');
  function revealMilestone(){
    if(!pendingLetter)return;
    pendingLetter.dispatchEvent(new Event('milestone'));
    pendingLetter=null;
  }
  const text=(id,line)=>{if(el(id).textContent!==line)el(id).textContent=line};
  const show=(id,v)=>{const node=el(id);if(node.hidden!==!v)node.hidden=!v};
  const message=line=>{text('notice',en?(notices.get(line)??line):line);show('notice',!!line)};
  const book=JSON.parse(el('project').textContent),games=book.games;
  const en=book.lang==='en';
  document.documentElement.lang=en?'en':'fr';
  if(en){
    for(const [id,value] of Object.entries({game:'Game scene',nav:'Choose a game',prev:'Previous',next:'Next',sound:'Sound',kartRear:'Hold to look back',kartMap:'Track positions, you are red'}))
      el(id).setAttribute('aria-label',value);
    for(const [id,value] of Object.entries({challenge:'Challenges',loopLabel:'Loop',earlier:'Previous',later:'Next',visit:'Visit',shut:'Close',redo:'Restart'}))
      text(id,value);
    const lookBack=el('kartRear').querySelector('span');
    lookBack.textContent='Look back';
    lookBack.dataset.hold='Hold';
  }
  const practice=book.practice,key=el('project').dataset.key;
  // Always reconstruct a practice lap from the original command log. Never
  // consult persistent achievements, even when practice and race share a URL.
  const restore=()=>progress(book,key,message,practice?{
    getItem:k=>k==='pocket.u1.'+key?practice.checkpoint:null,setItem:()=>{}
  }:undefined);
  let store=restore();
  const input=controls(el),music=audio(el);
  const game=el('game'),kart=instruments(el,text,show,en),pitBoard=pitPanel(el);
  const grid=startingLights(el,music,en);
  if(practice)show('records',false);
  const records=practice?{active:()=>false,cover:()=>{}}:podium({en,el,key:el('project').dataset.key,reset:input.reset,
    select:level=>{store.chooseDifficulty(index,level);open(index)}});
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas:game,antialias:true,alpha:false,powerPreference:'high-performance'})}
  catch{message('WebGL 2 indisponible. Active l’accélération graphique pour jouer.');show('cover',false);return}
  renderer.setSize(960,600,false);renderer.autoClear=false;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const print=makePress?.(T,renderer);
  document.title=book.name;text('brand',games.length===1&&games[0].title===book.name?'Pocket Studio':book.name);
  let mode='cover',index=store.initial,world,c,s,m,hero,scene,camera,paint,interior,dress,portrait,profile,closeup;
  let cast=[];
  let clock=0,lock=false,stamp=0,flash=0,broken=false;
  let posing=null,showcase=false,blockB=false;
  const stops=games.map((g,i)=>g.stop?i:-1).filter(i=>i>=0);
  const collected=()=>stops.filter(j=>store.get(j).keepsake===true).length;
  let page=0,answer='';
  function browse(offset){
    if(!stops.length)return;
    page=(page+offset+stops.length)%stops.length;
    const i=stops[page],entry=store.get(i),visited=store.accessible(i),g=games[i];
    text('chapter',(en?'Stop ':'Escale ')+(page+1)+' / '+stops.length+'   ·   '+collected()+(en?' keepsake':' souvenir')+((en?collected()!==1:collected()>1)?'s':''));
    text('souvenir',entry.keepsake?g.stop.treasure:visited?g.title:en?'Undiscovered page':'Page à découvrir');
    text('excerpt',entry.keepsake?g.stop.secret:en?(visited?'Press B on the island to find the chest. You can collect the keepsake after winning.':'Keep playing to discover this stop.'):visited?'Sur l’île, suis la piste du coffre avec B. Tu pourras revenir chercher le souvenir après ta victoire.':'Poursuis le récit pour découvrir cette escale.');
    text('paths',visited?g.companion+'   ·   '+(entry.paths?.length||0)+(en?' / 2 endings':' / 2 fins'):'');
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
    document.body.style.setProperty('--kart-target',Math.min(96,Math.max(52,44/scale))+'px');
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
    grid.visible(next==='play');
    if(next!=='play'){paint?.hide?.();if(next!=='won'&&next!=='lost')music.stop()}
    if(mode==='cover'&&next!=='cover')posing?.leave();
    document.activeElement?.blur();mode=next;
    placeCover(portraitCover());
    answer='';
    show('journal',mode==='journal');show('cover',mode==='cover');show('hud',mode==='play');show('modal',!['journal','cover','play'].includes(mode));
  }
  const slots=()=>games.map((_,i)=>i).filter(i=>store.accessible(i));
  // The console can browse every unlocked stop, even outside the seven visible dots.
  if(document.documentElement.hasAttribute('data-pocket')){
    el('dots').pocketShelf=()=>slots().map(i=>({
      i,current:index===i,won:!!store.get(i).won,
      select(){
        if(mode==='cover'&&store.accessible(i)&&index!==i&&!el('go').disabled)open(i);
      }
    }));
  }
  const pad=n=>String(n).padStart(2,'0');
  const talents=en?{steady:'Accuracy',swift:'Speed',agile:'Agility'}:{steady:'Précision',swift:'Vitesse',agile:'Agilité'};
  function open(i){
    if(practice)store=restore();
    grid.reset();
    music.stop();interior?.dispose();interior=null;paint?.dispose?.();release(scene);release(portrait);index=i;store.select(i);
    m=engines[games[i].id];world=store.setup(i,m);s=world.state;c=world.c;
    scene=new T.Scene();scene.background=new T.Color(c.sky);lights(scene);
    camera=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400);camera.position.set(0,0,45);cast=[];
    const medal=book.mode==='campaign'&&i>0?c.trait:null;
    hero=actor(c.kind,c.color,medal,c.id==='race'?0:undefined);scene.add(hero);
    dress=outfit(T,hero,c);
    paint=m.view({scene,camera,hero,actor,THREE:T,c,lights,release,medal});
    // Friends breathe, blink and leap too. The other worlds drive their own.
    if(['fog','fold','reef','beat','moon','echo','tide'].includes(c.id))scene.traverse(o=>{if(o!==hero&&o.userData.pose!==undefined)cast.push(o)});
    portrait=new T.Scene();lights(portrait);
    profile=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400);
    profile.position.set(0,0,45);
    closeup=actor(c.kind,c.color,medal);portrait.add(closeup);
    const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x101324,transparent:true,opacity:.42,depthWrite:false}));
    shadow.position.set(5.82,-4.18,-1.7);shadow.scale.set(2.26,.24,1);portrait.add(shadow);
    closeup.position.set(5.8,-4.18,1);closeup.scale.setScalar(4.7);closeup.rotation.y=-.43;
    posing=c.saga?previewActor(T,portrait,closeup,shadow,c.saga.biome,el('gesture'),en):null;
    show('gesture',!!posing);
    show('book',stops.length>0);
    text('tally',(en?'Journal  ':'Carnet  ')+collected()+'/'+stops.length);
    const pool=slots();el('dots').replaceChildren();
    el('dots').dataset.game=c.id;
    // Keep the chapter picker narrow enough for touch. Arrows still cycle all unlocked chapters.
    const left=Math.max(0,Math.min(pool.length-7,pool.indexOf(i)-3));
    for(const j of pool.slice(left,left+7)){
      const b=document.createElement('button');b.setAttribute('aria-label',games[j].title);b.title=games[j].title;
      b.setAttribute('aria-current',j===i?'true':'false');if(store.get(j).won)b.dataset.win='';
      b.onclick=()=>open(j);el('dots').append(b);
    }
    for(const id of ['prev','next','dots'])show(id,pool.length>1);
    text('counter',games.length===1&&(c.saga||c.alternate||c.id==='crossing')?(en?'Two endings':'Deux fins possibles'):pad(index+1)+' / '+pad(games.length));
    text('title',c.title);text('place',c.place);text('story',c.story);
    text('who',c.hero+'  ·  '+(c.id==='watch'&&readHUD().gear||c.gear[coverLevel()])+'  /  '+talents[c.trait]);
    text('start',en?(world.resumed?'Resume':store.get(i).last?'View ending':store.get(i).won&&c.routes.length?'Routes':store.get(i).won?'Play again':'Play'):world.resumed?'Reprendre':store.get(i).last?'Revoir la fin':store.get(i).won&&c.routes.length?'Itinéraires':store.get(i).won?'Rejouer':'Jouer');
    if(practice)text('start',en?'Drive':'Piloter');
    records.cover(c,i);
    text('levelName',[en?'Relaxed':'Détente','Normal','Expert'][c.difficulty-1]);
    state('cover');el('cover').scrollTop=0;fit();flash=0;
  }
  function coverLevel(){return store.get(index).won&&!world.resumed?2:Math.min(2,s.stage)}
  // Measure the collection together. A long name can reserve a second line
  // without moving the driver's name or changing type size between tracks.
  const layouts=new Map();
  function raceTypography(){
    const items=games.filter(g=>g.id==='race');
    const base=el('intro'),cover=el('cover');
    const probe=base.cloneNode(true);
    probe.removeAttribute('id');
    probe.style.cssText='position:absolute;width:455px;visibility:hidden;pointer-events:none;left:-2000px';
    probe.setAttribute('aria-hidden','true');
    const els={};
    for(const node of probe.children){
      const ref=el(node.id),style=getComputedStyle(ref);
      els[node.id]=node;node.removeAttribute('id');
      for(const rule of ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textTransform','textWrap','overflowWrap','width'])node.style[rule]=style[rule];
      node.style.margin='0';
    }
    cover.append(probe);
    const measure=(node,list)=>Math.max(...list.map(s=>{node.textContent=s;return node.offsetHeight}));
    const {title,place,story,who}=els;
    place.style.width='425px';
    const placeH=measure(place,items.map(g=>g.place));
    const whoH=measure(who,items.map(g=>g.hero+'  ·  '+g.gear[0]+'  /  '+talents[g.trait]));
    let font=68,heading,body=21,copy;
    title.style.lineHeight='1.08';title.style.letterSpacing='-.043em';
    story.style.lineHeight='1.42';
    const titles=items.map(g=>g.title),stories=items.map(g=>g.story);
    const height=()=>{title.style.fontSize=font+'px';return measure(title,titles)};
    for(;font>=50;font-=2)if((heading=height())<=font*1.08+1)break;
    if(font<50)for(font=60;font>=24;font-=2)if((heading=height())<=font*2.16+1)break;
    const room=376-placeH-heading-whoH-42;
    for(;body>=12;body--){
      story.style.fontSize=body+'px';copy=measure(story,stories);
      if(copy<=room)break;
    }
    probe.remove();
    const top=Math.max(100,Math.round(280-(placeH+heading+copy+whoH+42)/2));
    return {font,body,placeH,heading,copy,top};
  }
  function fit(){
    if(mode!=='cover'||showcase)return;
    const title=el('title'),cover=el('cover');
    cover.classList.toggle('racing',c.id==='race');
    el('story').style.fontSize='';
    if(c.id==='race'){
      const loaded=document.fonts.status==='loaded';
      if(!layouts.has(loaded))layouts.set(loaded,raceTypography());
      const {font,body,placeH,heading,copy,top}=layouts.get(loaded);
      title.style.fontSize=font+'px';el('story').style.fontSize=body+'px';
      for(const [k,v] of Object.entries({top,place:placeH,title:heading,story:copy}))cover.style.setProperty('--grid-'+k,v+'px');
      return;
    }
    title.style.fontSize='72px';
    for(let n=72;n>=39&&(el('intro').offsetHeight>365||title.scrollWidth>457);n-=3)title.style.fontSize=(n-3)+'px';
  }
  function change(dir){const pool=slots();if(pool.length>1)open(pool[(pool.indexOf(index)+dir+pool.length)%pool.length])}
  function start(fresh=false){
    if(broken||el('go').disabled)return;
    music.unlock();
    // Reopening an ending can bypass all future simulation ticks.
    if(pendingLetter&&(store.get(index).won||(!fresh&&s.stage>0)))revealMilestone();
    if(!fresh&&mode==='cover'&&store.get(index).won&&!world.resumed&&(c.routes.length||store.get(index).last)){modal('won');return}
    if(fresh){store.restart(index);open(index)}
    // A drive saved on the grid has a vehicle choice but no driving ticks yet.
    if(mode==='cover'&&c.id==='race'&&s.mode==='race'&&s.age===0&&!pitting(s))grid.begin();
    state('play');lock=false;hud();stamp=Math.floor(s.time);
  }
  function routes(){
    const outcome=s.fin||store.get(index).last?.fin;
    return c.routes.filter(r=>!r.when||r.when===outcome);
  }
  function readHUD(){
    if(c.id==='race'&&pitting(s))return pitHud(s,en);
    const h=m.hud(s,c);
    const result=en&&c.id!=='watch'&&!s.rescue?englishHUD(c.id,h,c):h;
    const loose=c.id==='race'&&pitLoose(s,en);
    if(loose)result.hint=loose;
    const buttonHint=c.id==='brawl'&&s.mode!=='choice'||
      c.id==='swim'&&(s.rescue||h.hint==='Maintiens B pour couper le filet.');
    if(buttonHint&&result.hint&&input.keyboard()){
      result.hint=result.hint.replace(/\bA\b/g,en?'Space':'Espace').replace(/\bB\b/g,'X');
    }
    return result;
  }
  function modal(kind){
    if(mode==='play')world.checkpoint();
    state(kind);const win=kind==='won',pause=kind==='pause',h=readHUD();
    const [first,second]=win?routes():[];
    show('scores',win&&!practice);
    if(!practice&&win&&s.status==='won'){
      records.finish(c,index,s);
      text('scores',(c.id==='soar'?scoreVol(s)+' pts · ':'')+(en?'Leaderboard':'Classement'));
    }else text('scores',en?'Leaderboard':'Classement');
    const title=en?(pause?'Paused':win?(first?'Choose your path':'Mission complete'):'Try again'):pause?'En pause':win?(first?'À la croisée des chemins':'Mission accomplie'):'Nouvel essai';
    text('flag',c.title);text('result',title);
    const ending=win&&c.saga?(s.fin?s:store.get(index).last):null;
    if(ending){text('result',en?(ending.fin==='peace'?'Truce':'Duel won'):ending.fin==='peace'?'La trêve':'Duel remporté')}
    text('summary',pause?(c.saga?en?'Pick up where you left off with your items and friendships.':'Retrouve ta partie au même endroit, avec tes objets et tes liens.':h.hint):win?(ending?.fin==='peace'?c.saga.peace:c.saga&&!ending?en?'Choose a route to continue your story.':'Choisis un itinéraire pour poursuivre ton récit.':c.ending):h.hint);
    text('detail',ending?c.saga.friends.map((f,i)=>f.name+'   '+ending.trust[i]+'/3').join('   ·   '):win?c.hero+(en?' and ':' et ')+c.companion+'  ·  '+(h.gear||c.gear[2]):c.hero+'  ·  '+(h.gear||c.gear[Math.min(2,s.stage)])+(h.bonus&&s.stage?'  /  '+h.bonus:''));
    if(win&&c.alternate){
      const alt=(s.fin||store.get(index).last?.fin)==='alt';
      const titles=en?{soar:['The harbour waltz','Violins at sea'],bloom:['The thaw','An island for two'],forge:['City lights','The lullaby']}:{soar:['La valse du port','Les violons du large'],bloom:['Le dégel','Une île pour deux'],forge:['Les feux de la ville','La berceuse']};
      text('result',(c.finaleTitles||titles[c.id])[Number(alt)]);
      text('summary',alt?c.alternate:c.ending);
      text('detail',c.hero+(en?' and ':' et ')+c.companion+(en?'  ·  Ending ':'  ·  Fin ')+(alt?'2':'1')+(en?' of 2':' sur 2'));
    }
    if(win&&c.stop){
      const entry=store.get(index);
      text('detail',(entry.keepsake?c.stop.treasure:en?'Missing keepsake':'Souvenir à retrouver')+'   ·   '+entry.paths.length+(en?' / 2 endings':' / 2 fins'));
    }
    if(win&&!first&&stops.length&&collected()===stops.length)
      text('detail',en?'Journal complete   ·   '+collected()+'/'+stops.length:'Carnet complet   ·   '+stops.length+' souvenirs retrouvés');
    if(win&&s.status==='won'&&h.recap)el('detail').append(document.createElement('br'),h.recap);
    const rescue=win&&c.id==='crossing'&&(s.fin||store.get(index).last?.fin);
    if(rescue){
      const freed=rescue==='song';
      text('result',en?(freed?'The lost song':'The last crossing'):freed?'Le chant retrouvé':'Le dernier passage');
      text('summary',freed?en?'The calf knows your song. Its mother nudges the ferry to shore. Your sister hands back your red glove. “You could hear them through the hull!”':'Le petit reconnaît ta mélodie. Sa mère pousse le bac à quai. Ta sœur te rend ton gant rouge. « Tu savais qu’on les entendait à travers la coque ? »':c.ending);
      text('detail',en?(freed?'The ferry and both whales are safe.':'What if you answered the call beneath the nets?'):freed?'Le bac et les deux baleines sont à l’abri.':'Et si tu répondais à l’appel sous les filets ?');
    }
    el('message').classList.toggle('split',!!second);
    const label=r=>(second?(r===first?'A   /   ':'B   /   '):'')+r.label+' · '+talents[c.carry?c.trait:r.gift];
    text('again',first?label(first):en?(pause?'Resume':win&&book.mode==='library'&&games.length>1?'Next game':'Play again'):pause?'Reprendre':win&&book.mode==='library'&&games.length>1?'Jeu suivant':'Rejouer');
    show('branch',!!second);if(second)text('branch',label(second));
    show('redo',pause||!!first||(win&&games.length>1&&book.mode==='library'));
    text('back',en?(book.mode==='campaign'?'Back to story':'Back to games'):book.mode==='campaign'?'Retour au récit':'Retour aux jeux');
    if(practice){
      text('flag',book.name);
      text('back',en?'Back to practice':'Retour à l’entraînement');
    }
    const box=el('message');
    box.style.scale='';box.style.transformOrigin='left top';
    const ratio=Math.min(1,548/box.offsetHeight);box.style.transform='scale('+ratio+') translateY(-50%)';
  }
  function route(r){store.open(r.to-1,index);open(r.to-1)}
  function primary(){
    if(records.active()||broken||el('go').disabled)return;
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
  const keyboardHints=new Map([
    ['Maintiens A et dirige avec le stick.','Maintiens Espace et dirige avec les flèches.'],
    ['Hold A and steer with the stick.','Hold Space and steer with the arrow keys.'],
    ['Maintiens A pour partir au vert.','Maintiens Espace pour partir au vert.'],
    ['Hold A to go on green.','Hold Space to go on green.'],
    ['Maintiens A. Relâche dans le vert.','Maintiens Espace. Relâche dans le vert.'],
    ['Hold A. Let go in the green.','Hold Space. Let go in the green.'],
    ['Tourne la croix vers la droite pour serrer.','Fais tourner les flèches vers la droite pour serrer.'],
    ['Turn the pad clockwise to tighten.','Circle the arrow keys clockwise to tighten.'],
    ['Relâche B pour repartir en accélération.','Relâche le frein pour accélérer.'],
    ['Release B to boost out of the turn.','Release the brake for a boost.'],
    ['Garde le doigt sur Vue arrière.','Maintiens R pour regarder derrière.'],
    ['Press and hold Look back.','Hold R to look back.'],
    ['A + B en virage pour déraper.','Espace + Maj en virage pour déraper.'],
    ['Hold A + B to drift through a turn.','Hold Space + Shift to drift in a turn.']
  ]);
  function hud(){
    const h=readHUD();
    show('loop',!!h.loopReady);
    const source=(c.stop||c.id==='village'||c.id==='race')&&s.dialog;
    const dialog=en&&source?englishDialog(c.id,source,c):source;
    show('talk',!!dialog);show('bottom',!dialog);kart(c,s,dialog);pitBoard(c,s,dialog);
    if(dialog){
      text('speaker',dialog.speaker);text('line',c.id==='race'&&input.keyboard()?
        (en?'Three laps. Aim for the podium. Hold Space to accelerate. E uses an item. Hold R to look behind.':
        'Trois tours pour le podium. Maintiens Espace pour accélérer. E active ton objet. Maintiens R pour regarder derrière.'):dialog.text);
      text('replya',dialog.a);show('answerb',!!dialog.b);text('replyb',dialog.b||'');
    }
    if(c.id==='crossing')show('stat',!!h.stat);
    else show('stat',true);
    text('task',s.room?(en?'Inside the house':'Dans la maison'):c.id==='crossing'&&s.mode==='home'?(en?'Safe in port':'À bon port'):c.chapters[Math.min(s.stage,2)]);text('gear',c.hero+' · '+(h.gear||c.gear[Math.min(s.stage,2)]));
    const hint=grid.waiting?en?'Hold A to go on green.':'Maintiens A pour partir au vert.':h.hint;
    text('stat',h.stat||'');text('hint',c.id==='race'&&input.keyboard()?(keyboardHints.get(hint)??hint):hint);text('aText',h.a||'');text('bText',h.b||'');
    show('la',!!h.a);show('lb',!!h.b);show('reward',!c.alternate&&flash>s.time&&(c.id!=='crossing'||s.mode==='run'&&s.life>60));
    Array.from(el('ticks').children).forEach((e,i)=>e.classList.toggle('on',i<=s.stage));
  }
  function tick(){
    if(records.active())return;
    const {u,pressed}=input.poll(c.id==='race'&&mode==='play'&&!s.dialog&&!pitting(s)&&grid.readyNextTick,c.id==='soar'&&mode==='play');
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
      else if(pressed.a){primary();lock=mode==='play'&&!grid.waiting}
      else if(pressed.b&&mode==='cover'){if(stops.length)journal();else el('gesture').click()}
      else if(pressed.b&&mode!=='cover'){if(mode==='won'&&routes()[1])route(routes()[1]);else open(index)}
      return;
    }
    if(lock){lock=u.a;u.a=false}
    if(blockB){blockB=u.b;u.b=false}
    grid.tick();
    if(grid.waiting)return;
    if(answer&&s.dialog&&!s.prevA&&!s.prevB){u.a=answer==='a';u.b=answer==='b';answer=''}
    paint.input?.(u,s);
    const prev={hits:s.puzzle?.hits,fixed:s.puzzle?.done,event:s.event,duel:s.duel?.round,stage:s.stage,time:s.time,noteID:s.noteID,misses:s.misses};
    const before=s.dialog,held=!!s.dialog||pitting(s);
    m.step(s,u,c);world.append(u);
    if(pendingLetter&&(s.stage>0||s.status==='won'))revealMilestone();
    const chosen=c.id==='race'&&held&&!s.dialog&&!pitting(s);
    if(chosen)grid.begin();
    else music.step(c.id,s,prev);
    if(before!==s.dialog)answer='';
    if(s.status!=='playing'){modal(s.status);return}
    if((c.id==='crossing'||c.alternate)&&prev.event!==s.event){
      world.checkpoint();
      if(!chosen)music.event(c.id,s,prev);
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
        const h=readHUD();flash=s.time+1.85;text('reward',(h.gear||c.gear[s.stage])+'  ·  '+(h.bonus||talents[c.trait]));
      }
    }
  }
  function draw(dt){
    clock+=dt;
    if(mode==='play')hud()
    const frozen=grid.waiting||mode==='cover'&&posing&&motion.matches;
    const album=mode==='cover'&&!!posing;
    if(c.saga)hero.visible=!album;
    const indoor=s.room&&mode!=='cover';
    if(indoor&&!interior)interior=roomView({actor,THREE:T,c});
    const frame=(indoor?interior:paint)(s,frozen?0:clock,frozen?0:dt,mode);
    const gridPortrait=c.id==='race'&&mode==='cover';
    animate(hero,gridPortrait?0:Math.min(2,s.stage),frozen||gridPortrait&&motion.matches?0:clock);dress?.(motion.matches?0:clock,s.moving);
    if(!frozen)cast.forEach((o,i)=>{if(o.visible&&o.parent.visible)animate(o,Math.min(2,s.stage),clock+i*.7)});
    // Keep landmarks alongside the portrait, never directly on the character’s head.
    const inset=album&&!showcase;
    if(camera.userData.inset!==inset&&posing){
      camera.userData.inset=inset;
      camera.left=-12;camera.right=inset?7.68:12;
      camera.top=inset?6.15:7.5;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    }
    if(print)print(frame?.scene||scene,frame?.camera||camera);
    else{renderer.clear();renderer.render(frame?.scene||scene,frame?.camera||camera);}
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
