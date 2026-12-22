import {make,list} from './play.js';
import {drawLetter} from './letter.js';
import {earned} from './goals.js';
import {calendar,tour,cleared} from './daily.js';
const $=s=>document.querySelector(s),field=$('#field'),pad=$('#pad'),overlay=$('#overlay');
const recipe=JSON.parse($('#project').textContent);
const en=recipe.lang==='en',tr=(a,b)=>en?b:a;
const items=list(recipe.game);
const gold=recipe.cushion==='gold',postal=recipe.game==='midnight';
const letter=$('#letter'),letterTitle=$('#letterTitle'),download=$('#download');
function closeLetter(){
  overlay.classList.remove('postmark');
  letter.hidden=letterTitle.hidden=download.hidden=true
}
function showLetter(){
  const data={day:route.day,level:config.level,score:route.points(),name:recipe.recipient,en};
  const description=drawLetter(letter,data);
  letter.setAttribute('aria-label',description);
  letterTitle.textContent=tr('La réponse du chat','The cat’s reply')+' · '+$('#caption').textContent;
  overlay.classList.add('postmark');
  letter.hidden=letterTitle.hidden=download.hidden=false;
  download.onclick=()=>{
    const link=document.createElement('a');
    link.download='Pocket-'+data.day+'-'+data.level+'.png';
    link.href=letter.toDataURL('image/png');link.click()
  }
}
const games={
  fox:{title:tr('Le facteur de minuit','Midnight Mail'),
    hint:tr('Maintiens pour viser, lâche pour sauter','Hold to aim, release to jump'),
    rule:tr('Vise le toit. Sur l’enveloppe, tu gagnes un timbre. Trois timbres donnent un planeur de secours.','Land on the roof. Hit the envelope to earn a stamp. Three stamps give you a rescue glider.')},
  ray:{title:'Nacre',
    hint:tr('Maintiens pour plonger, lâche pour bondir','Hold to dive, release to leap'),
    rule:tr('Passe un récif avec des perles pour une étoile. Cinq perles en valent deux. À six étoiles, un bouclier.','Clear a reef with pearls for a star. Five pearls earn two. Six stars give you a shield.')},
  bank:{title:gold?tr('La bande d’or','Golden Cushion'):tr('Dernière bande','Last Cushion'),
    hint:tr('Maintiens pour viser, lâche pour tirer','Hold to aim, release to shoot'),
    rule:tr('Sur le tapis, tire en arrière. Deux rebonds pour la couronne. Trois chocs brisent une bande.','Pull back on the felt. Bank twice for the crown. Three hits break a cushion.')},
  claw:{title:tr('Sous la patte','Dream Claw'),
    hint:tr('Maintiens pour descendre, lâche au vert','Hold to lower, release on green'),
    rule:tr('Saisis le médaillon quand la patte se retire. Trois chocs réveillent le chat.','Reach for the medal when the paw lifts. Three bumps wake the cat.')}};
let id=items[0],game,stage='ready',current,record=0,previous=0;
let active=null,point=null,tap=null,down=false,historyTime=0,elapsed=0,clock=0,freeze=0;
const config={...recipe},memory=new Map(),quiet=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=true,audio,rearm=false,skyBest=0;
const notes=[392,494,587,740,784,988,1175,1480,1568];
function wake(){
  if(!enabled)return;
  try{
    if(!audio)audio=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function sound(name,step=0){
  if(!audio||!enabled||audio.state!=='running')return;
  function play(start,end,duration,volume,delay=0,wave='sine'){
    const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime+delay;
    osc.type=wave;osc.frequency.setValueAtTime(start,now);
    osc.frequency.exponentialRampToValueAtTime(end,now+duration);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+duration+.01);
  }
  if(name==='aim'){play(583,698,.095,.031);return}
  if(name==='gold'){play(698,698,.2,.04);play(1047,1047,.32,.035,.045);return}
  if(name==='purr'){for(let i=0;i<6;i++)play(112,86,.086,.04,i*.069,'triangle');return}
  if(name==='sky'){
    [392,494,587,784,1175].forEach((n,i)=>play(n,n,.56,.05,i*.085));return;
  }
  if(name==='rescue'){play(1460,310,.27,.078);play(392,784,.33,.06,.12);return}
  if(name==='star'){
    const n=notes[(step-1)%6+2];play(n,n,.49,.038,step%2?.13:.24);return
  }
  if(name==='land'){play(310,92,.15,.077);play(210,530,.11,.031,.04);return}
  if(name==='loss'){play(294,185,.36,.065);play(185,147,.42,.048,.12);return}
  if(id==='bank'){
    if(name==='hit'||name==='launch'){play(360,124,.055,.092,0,'triangle');play(1420,420,.044,.043);return}
    const n=name==='bonus'?880:587;play(n,n*.99,.28,.05);play(n*1.5,n*1.5,.23,.032,.06);return;
  }
  if(name==='hit'){play(174,65,.19,.075,0,'triangle');return}
  if(name==='launch'){play(id==='claw'?460:183,id==='claw'?148:493,.22,.05);return}
  if(name==='bonus'){play(784,784,.3,.06);play(1175,1175,.38,.054,.083);return}
  const n=notes[Math.min(8,step)]*(id==='claw'?1.5:1);
  play(n,n*1.008,.215,.066);play(n*2,n*2,.18,.018,.009)
}
const paths={sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m-6 0 6-6',play:'M6 4v16l13-8Z',pause:'M8 5v14m8 0V5'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const goals={
  fox:[
    tr('Livre une lettre','Deliver a letter'),
    tr('Vise une enveloppe','Hit an envelope'),
    tr('7 lettres et 3 timbres','7 letters and 3 stamps')],
  ray:[
    tr('Franchis un récif','Clear a reef'),
    tr('Enchaîne deux rentrées nettes','Land cleanly twice in a row'),
    tr('6 récifs et 300 points','6 reefs and 300 points')],
  bank:[
    tr('Touche une gemme','Hit a gem'),
    tr('Empoche la couronne','Claim the crown'),
    tr('2 couronnes et 600 points','2 crowns and 600 points')],
  claw:[
    tr('Attrape un bijou','Catch a gem'),
    tr('Vide la machine','Clear the machine'),
    tr('2 tableaux et un médaillon','2 boards and a medallion')]
};
let marks=0,route=null,freeSeed=recipe.seed,freeId=id;
const daily=$('#daily'),dailyLabel=$('#dailyLabel');
const dailyText=tr('Défi du jour','Daily challenge');
// Preserve old saves in place. Only unchanged rules may inherit a score.
const dailyKey=()=> (postal?(gold?'pocket.arcade.midnight.gold.1.':'pocket.arcade.midnight.1.'):'pocket.arcade.relay.2.')+config.level;
function scoreKey(game,daily,level,seed){
  const revision=game==='bank'&&gold?'gold.1':game==='bank'||game==='claw'?2:1;
  return (daily?'pocket.arcade.day.':'pocket.arcade.')+[revision,game,level,seed].join('.')
}
let checkpoint=null,changedElsewhere=false,settle=0,saving=false;
const pending=new Map();
function readTour(){
  const key=dailyKey(),local=pending.get(key);
  let data=memory.get(key)??null;
  try{
    const disk=localStorage.getItem(key);
    if(local&&local.disk===disk)data=local.raw;
    else{data=disk;pending.delete(key)}
    checkpoint=disk
  }catch{checkpoint=data}
  return tour(calendar(),config.level,data,items)
}
function saveTour(){
  const key=dailyKey(),raw=route.serialize();
  try{
    const disk=localStorage.getItem(key);
    if(disk!==checkpoint&&disk!==raw)return false;
    localStorage.setItem(key,raw);
    checkpoint=raw;pending.delete(key)
  }catch{pending.set(key,{disk:checkpoint,raw})}
  memory.set(key,raw);
  return true
}
function rememberMax(key,value){
  let best=Math.max(memory.get(key)||0,value);
  try{
    const prior=Number(localStorage.getItem(key));
    if(Number.isSafeInteger(prior))best=Math.max(best,prior);
    if(best!==prior)localStorage.setItem(key,String(best))
  }catch{}
  memory.set(key,best);
  return best
}
function goalValue(o){
  if(id==='fox')return tr('Livre cinq lettres','Deliver five letters')+' · '+Math.min(5,o.passed)+'/5';
  if(id==='ray')return tr('Allume six étoiles','Light six stars')+' · '+Math.min(6,o.stars)+'/6';
  if(id==='bank')return tr('Décroche deux couronnes','Earn two crowns')+' · '+Math.min(2,o.crowns)+'/2';
  return o.bonuses?tr('Finis le premier tableau','Clear the first board'):tr('Attrape le médaillon','Grab the medallion')
}
function relayMode(on){
  if(on){
    if(!route){freeSeed=config.seed;freeId=id}
    route=readTour();config.seed=route.day;
  }else{
    route=null;id=freeId;config.seed=freeSeed
  }
  reset();field.focus({preventScroll:true})
}
function updateLibrary(){
  if(items.length===1)return;
  const running=!!route;
  daily.hidden=false;
  document.body.classList.toggle('relay',running);
  daily.setAttribute('aria-pressed',String(running));
  dailyLabel.textContent=running?tr('Jeu libre','Free play'):dailyText;
  daily.title=running?tr('Quitter le défi','Leave challenge'):tr('Trois jeux, un score. Chaque étape réussie est sauvegardée.','Three games, one score. Each cleared stage is saved.');
  level.disabled=running;$('#shuffle').hidden=running;
  const progress=route||readTour();
  $('#dailyCount').textContent=running?'':progress.index()?progress.index()+'/3':progress.best()?'3/3':'';
  $('#relayStage').hidden=!running;
  if(running)$('#relayStage').textContent=tr('Étape ','Stage ')+(route.index()+1)+'/3 · '+route.points()+' pts';
  for(const [i,b] of [...nav.children].entries()){
    b.disabled=running;
    b.classList.toggle('done',running&&i<route.index());
    b.querySelector('.serial').textContent=running?(i<route.index()?tr('Terminé','Cleared'):tr('Étape ','Stage ')+(i+1)):'P–0'+(i+1);
    const c=b.firstChild.getContext('2d');make(b.id,config).draw(c,0,true)
  }
}
function nextLeg(){
  if(saving)return;
  if(changedElsewhere)relayMode(true);
  else if(route.index()===items.length)relayMode(false);
  else reset();
  field.focus({preventScroll:true})
}
async function celebrate(){
  const o=game.read();
  if(!route.finish(id,o))return;
  saving=true;
  const complete=route.index()===items.length;
  phase('clear');
  overlay.hidden=false;$('#pause').disabled=true;$('#restart').disabled=true;
  $('.stamp').textContent=complete?tr('Défi du jour réussi','Daily challenge complete'):tr('Étape réussie','Stage cleared')+' · '+route.index()+'/3';
  $('h2').textContent=route.points()+' pts';
  $('#status').textContent=games[id].title;
  daily.hidden=complete;
  const best=tr('Record du jour','Daily best');
  $('#caption').textContent=complete?(route.best()===route.points()?best:best+' · '+route.best()+' pts'):
    id==='fox'?tr('La lettre est arrivée. Trouve deux couronnes.','Mail delivered. Find two crowns.'):
    id==='bank'&&postal?tr('Deux couronnes. Le chat attend son médaillon.','Two crowns. The cat wants its medal.'):
    id==='ray'?tr('La voile brille dans le ciel','The sail lights up the sky'):tr('Les deux couronnes sont à toi','Both crowns are yours');
  $('#relayStage').hidden=true;
  const next=games[route.current()];
  $('h1').textContent=complete?dailyText:next.title;
  $('#rule').textContent=complete?tr('Reviens demain pour un nouveau parcours.','Come back tomorrow for a new course.'):next.rule;
  $('#mission').textContent=complete?tr('Parcours terminé','All stages cleared'):tr('Prochaine étape','Up next')+' · '+(route.index()+1)+'/3';
  const tile=$('#'+id);
  tile.classList.add('done');tile.querySelector('.serial').textContent=tr('Terminé','Cleared');
  if(id==='ray')settle=.94;
  else sound('sky');
  daily.disabled=true;$('#resume').disabled=true;
  $('#resume').textContent=tr('Sauvegarde…','Saving…');
  // Serialize the short read/compare/write across tabs when available.
  try{
    changedElsewhere=!(navigator.locks?await navigator.locks.request(dailyKey(),saveTour):saveTour())
  }catch{changedElsewhere=!saveTour()}
  finally{saving=false;daily.disabled=false;$('#resume').disabled=false}
  const label=complete?tr('Jeu libre','Free play'):tr('Suite · ','Next · ')+games[route.current()].title;
  const action=changedElsewhere?tr('Reprendre la sauvegarde','Load saved run'):label;
  if(complete&&postal&&!changedElsewhere){
    try{showLetter()}catch{closeLetter()}
  }
  if(changedElsewhere){
    $('#caption').textContent=tr('La partie a avancé dans un autre onglet.','Another tab saved a different run.');
    $('h1').textContent=dailyText;$('#mission').textContent=action;
    $('#rule').textContent=tr('Ta dernière sauvegarde est conservée.','Your latest save is safe.')
  }
  $('#resume').innerHTML=icon('play')+action;$('#hint').textContent=action;
}
function mission(o){
  if(route){
    const value=goalValue(o);
    if($('#mission').textContent!==value)$('#mission').textContent=value;
    const complete=route.index()+Number(cleared(id,o));
    if(complete!==marks||!o.score){
      marks=complete;
      document.querySelectorAll('#marks i').forEach((el,i)=>el.classList.toggle('on',i<complete))
    }
    return
  }
  const before=marks;
  marks=earned(id,marks,o);
  if(marks!==before&&marks===3&&!o.over)sound('bonus');
  const label=marks===3?tr('Les trois défis sont réussis','All three challenges cleared'):goals[id][marks];
  if($('#mission').textContent!==label||before!==marks){
    $('#mission').textContent=label;
    document.querySelectorAll('#marks i').forEach((el,i)=>el.classList.toggle('on',i<marks));
  }
}
function showScore(){
  const o=game.read();
  mission(o);
  if(id==='ray'&&o.stars>skyBest){
    skyBest=rememberMax(current+'.sky',o.stars);
  }
  const prompt=rearm?tr('Maintiens pour reprendre','Hold to continue'):
    id==='fox'&&o.phase==='fly'?tr('En plein vol','In flight'):
    id==='fox'&&o.exact?tr('Timbre · Lâche !','Stamp · Release!'):
    id==='fox'&&o.safe?tr('Toit · Lâche pour livrer','Roof · Release to deliver'):
    id==='fox'&&o.held?tr('Vise le prochain toit','Aim for the next roof'):
    id==='bank'&&o.danger?tr('Brèche · Change de direction','Gap ahead · Adjust your aim'):
    id==='bank'&&o.onCrown?tr('Couronne · Lâche !','Crown · Release!'):
    id==='bank'&&o.gate>=0&&!o.frame&&!o.aligned?tr('Vise la bande dorée','Aim for the gold cushion'):
    id==='bank'&&o.gate>=0&&o.aiming&&o.aligned?tr('Bande visée · Cherche la couronne','Gold lined up · Aim for the crown'):
    id==='ray'&&o.cue?tr('Lâche maintenant','Release now'):
    id==='claw'&&o.bonusReady?tr('Médaillon · Lâche !','Medallion · Release!'):
    id==='claw'&&o.deeper?tr('Continue vers le médaillon','Hold for the medallion'):
    id==='claw'&&o.cashReady?tr('Lâche pour +50 ou continue','Release for +50 or hold'):
    id==='claw'&&o.carpHold?tr('Maintiens pour +50','Hold for +50'):
    id==='claw'&&o.carpReady?tr('Carpe de jade · Lâche !','Jade carp · Release!'):
    id==='claw'&&o.ready?tr('Lâche maintenant','Release now'):games[id].hint;
  if(stage==='playing'&&$('#hint').textContent!==prompt)$('#hint').textContent=prompt;
  const tip=id==='ray'&&o.shield?tr('Le bouclier absorbe un choc. Replonge à la retombée pour multiplier les points.','One hit is covered. Dive again on landing to multiply your score.'):
    id==='fox'&&o.airship?tr('Courrier aérien. Vise le dirigeable. Il se stabilise au départ du saut.','Air mail. Aim for the airship deck. It holds steady as you take off.'):
    id==='fox'&&o.pass?tr('Ton planeur te rattrape une fois si tu rates le toit. Vise l’enveloppe pour enchaîner.','Your glider saves one missed jump. Aim for the next envelope to keep your streak.'):
    id==='bank'&&o.gate>=0?tr('Touche d’abord la bande dorée, puis une autre avant la couronne.','Hit gold first, then bank once more before the crown.'):
    id==='bank'&&o.score>0?tr('Prends le diamant turquoise avant le premier rebond pour réparer une bande. Évite les brèches.','Take the turquoise diamond before the first bounce to mend a rail. Avoid gaps.'):
    id==='claw'&&o.stage>1&&!o.strikes?tr('Vise le centre de la carpe de jade pour gagner 50 points de plus.','Aim for the center of the jade carp for 50 extra points.'):
    route&&postal&&id==='fox'&&!o.passed?tr('La dernière lettre est pour le chat. Vise les enveloppes pour gagner des timbres.','The last letter is for the cat. Hit envelopes to earn stamps.'):
    id==='claw'&&o.stage>1?tr('Carpe de jade. Lâche tôt pour 50 points ou vise le centre pour effacer un choc.','Jade carp. Release early for 50 points or aim for the center to erase a strike.'):games[id].rule;
  if($('#rule').textContent!==tip)$('#rule').textContent=tip;
  if($('#record').hidden!==(record===0&&o.score===0))$('#record').hidden=!record&&!o.score;
  if(o.score>record){
    record=rememberMax(current,o.score);
  }
  for(const [key,val] of [['score',o.score],['best',record],['status',o.status]]){
    const el=$('#'+key);
    if(el.textContent!==String(val))el.textContent=val;
  }
}
function release(){
  down=false;point=null;tap=null;active=null;pad.classList.remove('active');
}
function phase(mode){
  if(mode==='paused')rearm=rearm||down;
  else if(mode!=='playing')rearm=false;
  release();stage=mode;historyTime=0;elapsed=0;
  document.body.dataset.phase=mode;
  pad.classList.toggle('waiting',mode==='playing'&&rearm);
  const o=game.read(),paused=mode==='paused',lost=mode==='over';
  $('#machine').dataset.state=mode;
  overlay.hidden=!(paused||lost);
  $('#pause').disabled=lost;
  $('#pause').innerHTML=icon(paused?'play':'pause');
  $('#pause').setAttribute('aria-label',paused?tr('Reprendre','Resume'):'Pause');
  if(!overlay.hidden){
    $('.stamp').textContent=paused?games[id].title:o.score>previous?tr('Nouveau record','New record'):tr('Fin de partie','Game over');
    $('h2').textContent=paused?'Pause':o.score+' pts';
    $('#caption').textContent=paused?games[id].hint:o.reason+' · '+marks+'/3 '+tr('défis','goals');
    $('#resume').innerHTML=icon('play')+(paused?tr('Reprendre','Resume'):tr('Rejouer','Play again'));
  }
  $('#hint').textContent=lost?tr('Rejouer','Play again'):paused?tr('Reprendre','Resume'):
    rearm?tr('Maintiens pour reprendre','Hold to continue'):games[id].hint;
}
function reset(){
  closeLetter();
  changedElsewhere=false;settle=0;
  if(route)id=route.current();
  $('#restart').disabled=false;
  updateLibrary();
  game=make(id,config,sound);clock=0;freeze=0;marks=0;old='ready';
  $('#mission').textContent='';
  current=scoreKey(id,route,config.level,config.seed);
  record=memory.get(current)||0;
  try{
    const n=Number(localStorage.getItem(current));
    if(Number.isSafeInteger(n)&&n>=0)record=Math.max(n,record);
  }catch{}
  skyBest=memory.get(current+'.sky')||0;
  if(id==='ray'){
    try{
      const stars=Number(localStorage.getItem(current+'.sky'));
      if(Number.isSafeInteger(stars)&&stars>skyBest)skyBest=stars;
    }catch{}
    game.rememberSky(skyBest)
  }
  previous=record;
  document.body.dataset.game=id;
  $('#variant').textContent=route?'':config.seed!==recipe.seed?'#'+config.seed:'';
  const entry=games[id];
  $('h1').textContent=entry.title;
  $('#rule').textContent=entry.rule;field.setAttribute('aria-label',entry.title);
  document.title=entry.title+' · Pocket Studio';
  for(let button of document.querySelectorAll('.pick'))button.setAttribute('aria-pressed',String(button.id===id));
  phase('ready');showScore();paint();
}
let old='ready';
function toggle(){
  if(stage==='clear'){nextLeg();return}
  if(stage==='paused'){phase(old);field.focus({preventScroll:true});return}
  if(stage==='over'){reset();return}
  old=stage;phase('paused');
}
const nav=$('nav');
for(let [n,key] of items.entries()){
  const b=document.createElement('button');b.id=key;b.className='pick';
  b.innerHTML='<canvas aria-hidden="true" width="228" height="171"></canvas><span><span class="serial">P–0'+(n+1)+'</span>'+games[key].title+'</span>';
  b.setAttribute('aria-label',games[key].title);
  const c=b.firstChild.getContext('2d');c.scale(228/800,171/600);
  function choose(){if(!route&&!b.disabled&&key!==id){id=key;reset()}}
  // Touch can finish without a compatibility click after dragging on the table.
  // Leave mouse, keyboard and assistive activation on the native click path.
  let intent=null;
  b.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||!e.isPrimary||b.disabled)return;
    intent={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  const drift=e=>Math.hypot(intent.x-e.clientX,intent.y-e.clientY)>12;
  b.addEventListener('pointermove',e=>{
    if(intent?.id===e.pointerId&&drift(e))intent=null
  });
  b.addEventListener('pointercancel',()=>{intent=null});
  b.addEventListener('pointerup',e=>{
    if(intent?.id!==e.pointerId)return;
    const inside=!drift(e)&&b.contains(document.elementFromPoint(e.clientX,e.clientY));
    intent=null;
    if(inside)choose()
  });
  b.addEventListener('click',e=>{if(e.pointerType!=='touch'||!e.detail)choose()});
  nav.appendChild(b);
}
daily.hidden=items.length===1;
if(items.length===1)nav.hidden=true;
daily.onclick=()=>relayMode(!route);
const level=$('#level');level.value=String(recipe.level);
level.onchange=()=>{config.level=Number(level.value);reset();level.blur()};
$('#sound').innerHTML=icon('sound');
$('#sound').onclick=()=>{
  enabled=!enabled;$('#sound').innerHTML=icon(enabled?'sound':'muted');$('#sound').setAttribute('aria-pressed',String(enabled));
  if(enabled){wake();sound('collect')}
};
$('#pause').onclick=toggle;
// A pointer selection must not turn the next Space press into a second click.
document.addEventListener('click',e=>{
  if(e.detail&&e.target.closest('button'))e.target.closest('button').blur();
});
$('#resume').onclick=()=>{toggle();field.focus({preventScroll:true})};
$('#restart').onclick=reset;
$('#shuffle').onclick=()=>{
  config.seed=(Math.imul(config.seed,48271)>>>0)%2147483647+1;reset();
  field.focus({preventScroll:true});
  $('#variant').textContent='#'+config.seed;
};
function start(token,pos){
  if(active!==null)return;
  if(stage==='clear'){nextLeg();return}
  wake();
  if(stage==='paused'){
    toggle();
    if(stage!=='playing')return;
  }
  if(stage==='over')reset();
  if(stage==='ready'){phase('playing');field.focus({preventScroll:true})}
  if(rearm){
    rearm=false;pad.classList.remove('waiting');historyTime=0;
    $('#hint').textContent=games[id].hint
  }
  active=token;point=pos;tap={point};down=true;
  pad.classList.add('active');
}
function stop(token){if(token===active){down=false;active=null;pad.classList.remove('active')}}
function coords(e){
  const r=field.getBoundingClientRect();
  const x=(e.clientX-r.left)*800/r.width,y=(e.clientY-r.top)*600/r.height;
  return {x,y,startX:point?.startX??x,startY:point?.startY??y}
}
for(const el of [field,pad]){
  el.addEventListener('pointerdown',e=>{
    if(active!==null||e.button!==0)return;
    e.preventDefault();el.setPointerCapture(e.pointerId);
    point=null;start(e.pointerId,el===field?coords(e):null);
  });
  function move(e){if(e.pointerId===active&&el===field)point=coords(e)}
  el.addEventListener('pointermove',move);
  el.addEventListener('pointerup',e=>{move(e);stop(e.pointerId)});
  for(const ev of ['pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{
    if(active===e.pointerId&&stage==='playing')toggle();
  });
  el.oncontextmenu=e=>e.preventDefault();
}
pad.onclick=e=>{if(e.detail===0){start('access',null);stop('access')}};
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.target===level)return;
  const k=e.code;
  if(['Space','KeyA','ArrowUp','KeyP','Escape','KeyR','Digit1','Digit2','Digit3'].includes(k)){
    if(k==='Space'&&e.target.matches('button:focus-visible')&&e.target!==pad&&e.target!==$('#resume'))return;
    e.preventDefault();if(e.repeat)return;
    if(k==='KeyP'||k==='Escape'){toggle();return}
    if(k==='KeyR'){if(stage!=='clear')reset();return}
    if(k.startsWith('Digit')){const key=items[Number(k.at(-1))-1];if(!route&&key&&key!==id){id=key;reset()}return}
    start(k,null);
  }
});
window.addEventListener('keyup',e=>stop(e.code));
function suspend(){if(stage==='playing')toggle();else release()}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
let lastPad=false,menu=false;
function control(){
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch{}
  const action=!!pad?.buttons[0]?.pressed,pause=!!pad?.buttons[9]?.pressed;
  if(!pad&&active==='gamepad')suspend();
  if(pause&&!menu){toggle();lastPad=action;menu=true;return}
  if(action!==lastPad){if(action)start('gamepad',null);else stop('gamepad')}
  lastPad=action;menu=pause;
}
const ctx=field.getContext('2d',{alpha:false});
function paint(){
  const ratio=field.width/800;ctx.setTransform(ratio,0,0,ratio,0,0);
  game.draw(ctx,clock,quiet.matches);
}
function resize(){
  const ratio=Math.max(1,Math.min(2,Math.ceil(field.getBoundingClientRect().width*devicePixelRatio/800)));
  if(field.width!==800*ratio){field.width=800*ratio;field.height=600*ratio;paint()}
}
function frame(now){
  control();
  if(rearm&&stage==='playing'){requestAnimationFrame(frame);return}
  const dt=historyTime?Math.min(.1,(now-historyTime)/1000):0;
  historyTime=now;
  if(stage==='playing'||stage==='ready'){
    clock+=dt;
    if(stage==='playing'){
      elapsed+=dt;
      while(elapsed>=1/60){
        game.step(!!tap||down,tap?tap.point:point);
        if(!down&&!tap)point=null;
        tap=null;elapsed-=1/60;
        if(route&&cleared(id,game.read())){showScore();celebrate();break}
        if(game.read().over){
          showScore();freeze=now+310;phase('over');overlay.hidden=true;break;
        }
      }
      if(stage==='playing')showScore();
    }
    if(!quiet.matches||stage!=='ready')paint();
  }else if(stage==='clear'&&settle>0){
    // Let the last pearls reach the sky. Physics, input and score stay frozen.
    const delta=quiet.matches?settle:Math.min(settle,dt);
    settle-=delta;
    game.settleSky(delta);
    paint()
  }else if(freeze&&now>=freeze){overlay.hidden=false;freeze=0}
  requestAnimationFrame(frame);
}
reset();resize();new ResizeObserver(resize).observe(field);
requestAnimationFrame(frame);
