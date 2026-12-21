// Le gant rouge. Simulation déterministe, 60 pas/s. Le pilote ne lit que l'état jouable.
export {view} from './quay.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const toward=(v,target,n)=>v+clamp(target-v,-n,n);
export function layout(c){
  const n=c.seed%3;
  return [[-7,6,0,'dock'],[8.6,14,.45,'boat'],[17,23,1+n*.18,'roof'],
    [32,38,.5,'dock'],[41,51,.1,'boat'],[60,65,.4,'roof'],[68,72,.88+n*.15,'boat'],
    [74.6,79,1.52,'roof'],[88,103,.55,'ferry']].map(([left,right,y,type])=>({left,right,y,type}));
}
export const spans=[2,4,7];
export function ring(i,p){return {x:p[i].right+4.5,y:6.15+Math.min(p[i].y,p[i+1].y)}}
export function create(c){
  return {stage:0,time:0,status:'playing',mode:'run',x:0,y:0,vx:0,vy:0,dir:1,land:0,safe:0,grace:6,
    prevA:false,prevB:false,buffer:0,hook:null,grabs:0,falls:0,misses:0,freed:false,choice:null,
    event:0,sound:[],note:'',life:0,wait:0,beat:0,clock:0,window:0,chain:0,flash:0,tx:0,ty:0,
    load:22,haul:0,stall:0,fin:'',platforms:layout(c),signal:c.rules?.signal||(c.seed%2?'BAAB':'ABBA')};
}
function sound(s,...notes){s.sound=notes;s.event++}
function say(s,n,life=125){s.note=n;s.life=life}
function effect(s,x,y,t){s.tx=x;s.ty=y;s.flash=t}
const rest=s=>{s.vx=0;s.vy=0;s.hook=null;s.buffer=0};
function land(s,i){
  s.land=i;s.safe=Math.max(s.safe,i);s.y=s.platforms[i].y;s.vy=0;s.grace=7;
}
function pattern(s,c){
  if(s.mode==='song')return s.signal;
  return s.signal.slice(-3);
}
function startRhythm(s,c,mode){
  s.mode=mode;s.life=0;s.beat=0;s.clock=0;s.chain=0;
  s.window=[0,24,18,14][c.difficulty]+(c.trait==='steady'?4:0);
  rest(s);sound(s,220,330);
}
export function cue(s,c){
  const list=pattern(s,c),key=list[s.beat];
  const target=(s.beat===0?102:80)+(s.freed?8:0)-(c.difficulty-1)*4;
  return {list,key,target,delta:target-s.clock,inside:Math.abs(target-s.clock)<=s.window};
}
function rhythm(s,u,c,a,b){
  if(s.wait>0){s.wait--;return}
  s.clock++;
  const {key,inside,delta,list}=cue(s,c);
  if(!a&&!b&&delta>=-s.window)return;
  if(!inside||a===b||key!==(a?'A':'B')){
    s.misses++;s.chain=0;s.clock=0;s.wait=22;s.window=Math.min(32,s.window+3);
    say(s,delta>0&&!inside?'Trop tôt. Attends que les cercles se touchent.':!inside?'Un peu tard. Réessaie cette note.':'Regarde la lettre au centre du cercle.',74);
    sound(s,165,110);return;
  }
  s.chain++;s.beat++;s.clock=0;s.life=0;s.wait=14;
  effect(s,s.x+.9,s.y+1.12,26);
  sound(s,key==='A'?523:392,659);
  if(s.beat!==list.length)return;
  if(s.mode==='song'){
    s.mode='run';s.freed=true;s.freedAt=s.time;s.wait=0;s.grace=7;
    say(s,'Le petit est libre. Sa mère répond près du bac.',155);
    sound(s,294,392,523,784);
  }else{
    s.mode='home';s.wait=154;s.fin='song';sound(s,392,523,659,784);
  }
}
// Le frein abaisse la tension. Le tambour ne gagne du câble qu'en traction,
// dans le secteur utile. Les à-coups de la houle sont déterministes.
export function hauling(s){return s.mode==='final'&&!s.freed}
function winch(s,u,c){
  if(s.stall){s.stall--;return}
  const before=s.haul;
  const tide=.08*Math.sin((s.clock+c.seed%120)*.051);
  s.clock++;
  s.load=clamp(s.load+tide+(u.b?-1.35:u.a?.71+.09*c.difficulty:-.26),0,100);
  if(s.load>=91){
    s.stall=54;s.haul=Math.max(0,s.haul-10);s.load=24;s.misses++;
    say(s,'Trop tendu ! Maintiens B avant le rouge.',100);sound(s,175,104);return;
  }
  if(u.a&&!u.b&&s.load>=37&&s.load<80){
    s.haul=Math.min(100,s.haul+(c.trait==='steady'?.59:.51));
    if(Math.floor(s.haul/10)>Math.floor(before/10))sound(s,294+s.haul*2);
  }
  if(s.haul===100){s.mode='home';s.wait=154;s.fin='winch';sound(s,392,523,659,784)}
}
function attach(s){
  const i=s.safe;
  if(!spans.includes(i))return false;
  const p=s.platforms[i],anchor=ring(i,s.platforms);
  return s.x>=p.right-2.25&&s.x<=anchor.x-1&&s.y>p.y-1.6;
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  const a=!!u.a&&!s.prevA,b=!!u.b&&!s.prevB;
  s.prevA=!!u.a;s.prevB=!!u.b;
  if(s.life)s.life--;
  if(s.flash)s.flash--;
  if(s.mode==='home'){
    if(--s.wait===55)sound(s,523,659,784,1046);
    if(s.wait===0){s.stage=3;s.status='won'}
    return;
  }
  if(s.mode==='fall'){
    if(--s.wait>0)return;
    const p=s.platforms[s.safe];
    s.mode='run';s.x=p.left+1;s.dir=1;land(s,s.safe);rest(s);
    say(s,spans.includes(s.safe)?'Au bord, tiens B pour franchir la passe.':'Prends de l’élan et saute au bord du quai.',90);
    return;
  }
  if(s.mode==='choice'){
    if(a===b)return;
    s.choice=a?'help':'rush';
    if(a)startRhythm(s,c,'song');
    else{s.mode='run';say(s,'Le bac dérive. Rejoins le treuil !');sound(s,196,147)}
    return;
  }
  if(hauling(s)){winch(s,u,c);return}
  if(s.mode==='song'||s.mode==='final'){rhythm(s,u,c,a,b);return}
  const move=clamp(u.x||0,-1,1);
  if(s.hook){
    const h=s.hook;
    // Longe sous tension. Traction du cabestan puis libération tangentielle.
    h.w+=(-20*Math.sin(h.angle)/h.len+1.55+move*.9)/60;
    h.angle+=h.w/60;
    s.x=h.x+h.len*Math.sin(h.angle);s.y=h.y-1-h.len*Math.cos(h.angle);
    if((!u.b&&h.angle>=.39)||(a&&h.angle>.24)||h.angle>=.52){
      s.vx=clamp(h.len*h.w*Math.cos(h.angle),7.4,10.6);
      s.vy=clamp(h.len*h.w*Math.sin(h.angle)+3.6,3.8,8.35);
      s.hook=null;s.grace=0;s.dir=1;sound(s,494,659);
    }
    return;
  }
  if(u.b&&attach(s)&&(s.safe!==4||s.choice)){
    const r=ring(s.safe,s.platforms),dx=s.x-r.x,dy=r.y-s.y-1;
    s.hook={...r,len:Math.min(6.6,Math.hypot(dx,dy)),angle:Math.atan2(dx,dy),w:.68};
    s.land=-1;s.grabs++;s.vx=s.vy=0;s.buffer=0;s.life=0;sound(s,330,440);return;
  }
  if(a)s.buffer=8;
  if(s.buffer&&s.grace){
    s.vy=10.6;s.grace=0;s.land=-1;s.buffer=0;sound(s,370,494);
  }
  if(s.buffer)s.buffer--;
  if(s.grace)s.grace--;
  if(move)s.dir=Math.sign(move);
  const speed=c.trait==='swift'?7.55:7.1,grounded=s.land>=0;
  s.vx=toward(s.vx,speed*move,(grounded?52:Math.abs(s.vx)>speed?7:29)/60);
  const y=s.y;
  s.x=clamp(s.x+s.vx/60,s.platforms[s.safe].left,(!s.choice&&s.safe===4)?47.5:99);
  s.vy-=26/60;s.y+=s.vy/60;s.land=-1;
  for(let i=s.safe;i<s.platforms.length;i++){
    const p=s.platforms[i];
    if(s.vy<=0&&s.x>=p.left-.12&&s.x<=p.right+.12&&y>=p.y-.001&&s.y<=p.y){
      if(!grounded)effect(s,s.x,s.y,12);
      land(s,i);break;
    }
  }
  if(s.y< -2.05){
    s.mode='fall';rest(s);s.falls++;s.wait=28;s.life=0;
    effect(s,s.x,-1.7,26);sound(s,185,123);return;
  }
  if(s.land<0)return;
  if(s.stage===0&&s.land>=3){
    s.stage=1;say(s,c.companion+' : « Le petit est pris dans le filet ! »',118);
  }
  if(s.land===4&&s.x>=47.25&&!s.choice){
    s.mode='choice';s.wait=0;s.life=0;rest(s);sound(s,392,294);return;
  }
  if(s.stage===1&&s.land>=5){
    s.stage=2;say(s,s.freed?'Son chant peut guider le bac.':'Le câble du treuil va céder. Vite !',102);
  }
  if(s.land===8&&s.x>=91.3){s.x=91.3;startRhythm(s,c,'final')}
}
export function hud(s,c){
  const p=s.platforms[s.safe],edge=p.right-s.x,span=spans.includes(s.safe);
  let hint=s.x<1?'Va vers la droite. Saute au bout du quai.':s.land===8?'Rejoins le hublot rouge.':
    s.hook?'Garde B enfoncé. Le câble va te relancer.':s.land<0?'Dirige ton saut vers le quai.':span&&edge<3.6?'Tiens B près de l’anneau doré.':
    s.life?s.note:edge<1.6?'Saute vers le prochain ponton.':'Continue à droite vers le bac.';
  let a='Sauter',b='Grappin',stat=s.freed?'Petit sauvé':'';
  if(s.mode==='choice'){a='Libérer';b='Filer';hint='Le bateau se rapproche des récifs.'}
  if((s.mode==='song'||s.mode==='final')&&!hauling(s)){
    const {list}=cue(s,c);
    stat=(s.beat+1)+' / '+list.length;
    hint=s.life?s.note:'Quand les anneaux se croisent, presse la touche indiquée.';
    a='Aigu';b='Grave';
  }
  if(hauling(s)){
    a='Tirer';b='Freiner';stat=Math.floor(s.haul)+' %';
    hint=s.life?s.note:'Tiens A dans le vert. Freine avec B avant le rouge.';
  }
  if(s.mode==='home'){a=b='';hint=s.wait<85?'« Tu as vu, j’ai gardé ton gant ! »':s.freed?'La mère pousse le bac à quai.':'Le câble tient bon.'}
  if(s.mode==='fall'){a=b='';hint='Reprise au dernier ponton.'}
  return {a,b,hint,stat,bonus:s.stage===1?'Les filets':'La dernière passe'};
}
export function solve(s,c,peace=false){
  const u={x:0,y:0,a:false,b:false};
  if(s.mode==='choice'){if(!s.wait)u[peace?'a':'b']=true}
  else if(hauling(s)){
    // Des maintiens francs, avec une marge de réaction entre les deux seuils.
    if(!s.stall){u.b=s.load>=72||(s.prevB&&s.load>41);u.a=!u.b}
  }
  else if(['song','final'].includes(s.mode)){
    const next=cue(s,c);
    if(!s.wait&&next.delta===1)u[next.key.toLowerCase()]=true;
  }else if(s.mode==='run'){
    u.x=1;
    if(s.hook||attach(s))u.b=true;
    else if(s.land>=0&&s.platforms[s.land].right-s.x<.61)u.a=true;
  }
  return u;
}
