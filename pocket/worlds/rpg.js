// Every choice travels through the same controller. One tick is 1/60 s.
// The two friends have distinct offers. The order of visits is free.
import {begin,actions,turn,choose} from './duel.js';
import {board,roll,steer} from './marble.js';
export function create(c){
  return {status:'playing',time:0,stage:0,x:-1,y:-2,speed:0,facing:1,mode:'walk',near:-1,
    people:[{x:-6.9,y:1.35},{x:5.7,y:-1.45},{x:1,y:2.4}],visited:[false,false,false],
    trust:[0,0],bag:{tonic:0,blade:0,charm:0},answers:[-1,-1],duel:null,
    prevA:false,prevB:false,dir:0,cursor:0,speaker:-1,reply:'',gain:'',event:0,
    timer:0,toast:'',life:0,offering:false,attempt:0,fin:''};
}
export function ready(s){return !!s.bag.charm&&s.trust.every(n=>n>0)}
export function destination(s){return s.visited[0]?(s.visited[1]?2:1):0}
const safe=(n,a,b)=>Math.max(a,Math.min(n,b));
function announce(s,t){s.toast=t;s.life=148}
function change(s,phase){
  s.mode=phase;s.cursor=0;s.dir=0;s.event++;s.life=0;s.speed=0;
}
function enter(s,c){
  s.attempt++;s.visited[2]=true;
  s.duel=begin(c,s.trust,s.bag);
  change(s,'duel');s.timer=0;
}
function reply(s,line,gain){
  s.reply=line;s.gain=gain;change(s,'reply');
}
function talk(s,c,a,b){
  const i=s.speaker;
  if(i===2){
    if(b)change(s,'walk');
    else if(a){
      if(c.saga.workbench&&!s.fixed){s.puzzle=board(c.seed);change(s,'bench')}
      else enter(s,c);
    }
    return;
  }
  const f=c.saga.friends[i],it=c.saga.items;
  if(s.visited[i]){
    if(b){change(s,'walk');return}
    if(!a)return;
    if(!s.bag.tonic||s.trust[i]>=3){change(s,'walk');return}
    s.bag.tonic--;s.trust[i]++;
    const token=f.gift==='charm'&&!s.bag.charm;
    if(token)s.bag.charm=1;
    reply(s,f.thanks||(c.lang==='en'?'You thought of me. Now it’s my turn to look after you.':'Tu as pensé à moi. À mon tour de veiller sur toi.'),it.tonic+(c.lang==='en'?' −1   ·   Trust +1':' −1   ·   Confiance +1')+(token?'   ·   '+it.charm+' +1':''));
    return;
  }
  if(!a&&!b)return;
  const choice=a?0:1,co=f.choices[choice];
  s.answers[i]=choice;s.visited[i]=true;s.stage++;
  const help=choice===(f.helpButton==='B'?1:0);
  const reward=help?f.gift:i===0?'blade':'tonic';
  const units=i===1&&!help?2:1;
  const before=s.bag[reward];
  s.bag[reward]=Math.min(reward==='tonic'?3:1,before+units);
  if(help)s.trust[i]=f.affinity;
  const result=s.bag[reward]===before?(c.lang==='en'?' already in the bag':' déjà dans le sac'):' +'+(s.bag[reward]-before);
  reply(s,co.reply,it[reward]+result+(c.lang==='en'?(help?'   ·   Trust +'+f.affinity:'   ·   Trust unchanged'):help?'   ·   Confiance +'+f.affinity:'   ·   Confiance inchangée'));
}
function fight(s,c,dir,a,b){
  const d=s.duel;
  if(s.timer>0){
    s.timer--;
    if(s.timer===0&&d.outcome!=='fight'){
      if(d.outcome==='lost'){change(s,'setback');return}
      s.bag.tonic=d.stock;s.bag.charm=d.charm;
      s.fin=d.outcome;s.stage=3;s.status='won';s.event++;
    }
    return;
  }
  if(dir)s.cursor=(s.cursor+dir+6)%6;
  if(b){s.cursor=1;a=true}
  if(!a)return;
  const act=actions(d,c)[s.cursor];
  if(!act.enabled){announce(s,act.hint);return}
  if(turn(d,act.id,c)){s.timer=42;s.event++;s.life=0}
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  const a=!!u.a&&!s.prevA,b=!!u.b&&!s.prevB;
  s.prevA=!!u.a;s.prevB=!!u.b;
  const held=Math.abs(u.x)>.52?Math.sign(u.x):Math.abs(u.y)>.52?-3*Math.sign(u.y):0;
  const dir=held===s.dir?0:held;s.dir=held;
  if(s.life)s.life--;
  if(s.mode==='bench'){
    if(b&&!s.puzzle.done){change(s,'walk');s.puzzle=null;return}
    if(roll(s.puzzle,u)){s.fixed=true;enter(s,c)}
    return;
  }
  if(s.mode==='bag'){if(a||b)change(s,'walk');return}
  if(s.mode==='talk'){talk(s,c,a,b);return}
  if(s.mode==='reply'){if(a||b)change(s,'walk');return}
  if(s.mode==='duel'){fight(s,c,dir,a,b);return}
  if(s.mode==='setback'){
    if(a)enter(s,c);
    else if(b){change(s,'walk');s.duel=null;s.visited[2]=false}
    return;
  }
  if(b){change(s,'bag');return}
  const rate=(c.trait==='swift'&&s.stage?6.6:5.25)/60;
  const n=Math.hypot(u.x,u.y);
  s.speed=Math.min(1,n);if(u.x)s.facing=Math.sign(u.x);
  s.x=safe(s.x+rate*u.x/Math.max(1,n),-9,9);
  s.y=safe(s.y+rate*u.y/Math.max(1,n),-3.2,3.2);
  s.near=-1;
  for(let i=0;i<3;i++){
    const p=s.people[i],dx=s.x-p.x,dy=s.y-p.y,dist=Math.hypot(dx,dy);
    if(dist<(s.stage&&c.trait==='agile'?2.55:2.08))s.near=i;
    if(dist<1.17){s.x=safe(p.x+(dist?dx/dist*1.17:0),-9,9);s.y=safe(p.y+(dist?dy/dist*1.17:-1.17),-3.2,3.2)}
  }
  if(!a)return;
  if(s.near<0){announce(s,c.lang==='en'?'Move closer to someone to talk.':'Approche-toi d’un personnage pour parler.');return}
  if(s.near===2&&s.stage<2){announce(s,c.lang==='en'?'Hear both witnesses before the confrontation.':'Écoute les deux témoins avant la confrontation.');return}
  s.speaker=s.near;change(s,'talk');
}
export function hud(s,c){
  const names=[...c.saga.friends,c.saga.rival];
  const p=names[destination(s)],h=s.near>=0?names[s.near]:null;
  const en=c.lang==='en';
  const hint=s.life?s.toast:en?(h&&s.near!==2?'Talk to '+h.name:s.stage===2?'Find '+p.name+' at the top of the square.':'Join '+p.name+(s.visited[0]?' on the right.':' on the left.')):h&&s.near!==2?'Parler à '+h.name:s.stage===2?'Retrouve '+p.name+' en haut de la place.':'Rejoins '+p.name+(s.visited[0]?' à droite.':' à gauche.');
  return {hint,a:h?(en?'Talk':'Parler'):'Action',b:en?'Bag':'Sac',stat:s.stage+' / 2',bonus:''};
}
// Server-side pilot, only digital controller input. Stripped from playable exports.
export function solve(s,c,peace=false){
  const u={x:0,y:0,a:false,b:false};
  if(s.mode==='bench')return steer(s.puzzle);
  if(s.prevA||s.prevB||s.dir||s.timer)return u;
  if(s.mode==='talk'){
    if(s.speaker===2||peace!==(c.saga.friends[s.speaker].helpButton==='B'))u.a=true;else u.b=true;
  }else if(s.mode==='reply'||s.mode==='bag')u.a=true;
  else if(s.mode==='duel'){
    const action=choose(s.duel,c,peace),at=actions(s.duel,c).findIndex(r=>r.id===action);
    if(at<0)throw Error('Commande de duel inconnue');
    if(s.cursor===at)u.a=true;else u.x=1;
  }else if(s.mode==='walk'){
    const i=destination(s),p=s.people[i];
    if(s.near===i)u.a=true;
    else{
      if(Math.abs(p.x-s.x)>.08)u.x=Math.sign(p.x-s.x);
      if(Math.abs(p.y-s.y)>.08)u.y=Math.sign(p.y-s.y);
    }
  }
  return u;
}
