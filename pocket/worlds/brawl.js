import {view as arena} from './brawl-view.js';
import {freshDen,strength,strike,roam,blackout,denHint,denRecap,solveDen} from './brawl-secret.js';
// One footprint for the ground signal, advice and hit detection. The attacker
// is already facing the committed direction when the wind-up begins.
const lane={back:-.4,front:2.5,half:1.18,opening:20};
export function inLane(s,p){
  const x=(s.x-p.x)*p.face;
  return x>=lane.back&&x<lane.front&&Math.abs(s.z-p.z)<lane.half;
}
export function view(options){return arena({...options,lane})}

export const template={
  title:'Les gants de minuit',gear:['Gants','Parade','Gong'],place:'Le marché des lucioles',hero:'Tao',kind:'fox',companion:'Basile',
  color:'#29e1ce',sky:'#272043',accent:'#ffbd51',seed:607,
  story:'Les automates du marché ont volé la cloche de Basile. Depuis, ils montent la garde jour et nuit. Traverse les étals et retrouve la cloche avant l’aube.',
  chapters:['Ouvrir la ruelle','Libérer les étals','Reprendre la cloche'],
  ending:'Tao frappe le gong. Les automates ouvrent les volets du marché et Basile distribue les premiers beignets de la nuit.',
  alternate:'Tao rend la cloche à Basile. À sa dernière sonnerie, les automates se blottissent sous les étals. Pour une fois, Basile dort aussi.',
  finaleTitles:['Le réveil du marché','La dernière ronde']
};
const {abs,sign,hypot,min,max}=Math;
const clamp=(v,l,h)=>max(l,min(h,v));
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const tone=(s,...notes)=>{s.event++;s.sound=notes};
function wave(s,c){
  const n=s.stage,base=s.street*16,flip=(c.seed+s.street)%2?1:-1;
  s.left=base-6;s.right=base+7;
  s.boxes=[-1,1].map((k,i)=>({x:base+3*k,z:-flip*k*3,hp:1}));
  const count=3+n;
  s.foes=Array.from({length:count},(_,i)=>{
    const big=s.street>0&&i===count-1,boss=big&&s.street===8;
    const hp=boss?15:big?6+3*n:3+(c.difficulty>=3?1:0);
    const flank=i===1&&s.street%2;
    return {x:base+(flank?-6:[1,5,4,-3,6][i]),z:flip*[-1,2,-3,3,0][i]+((c.seed+i)%5-2)*.24,
      hp,max:hp,big,boss,open:0,flank,face:-1,wind:0,rest:24+i*12,hurt:0,v:0,arm:0,walk:false};
  });
  s.mode='fight';s.life=min(7,s.life+2);
}
export function create(c){
  const s={time:0,tick:0,status:'playing',stage:0,fin:'',event:0,sound:[],x:-4,z:0,
    face:1,life:7,supplies:c.rules?.supplies??2,hurt:0,walk:false,dash:0,rest:0,dx:0,dz:0,held:false,
    street:0,charge:0,chain:0,window:0,attack:0,queued:0,power:false,fx:[],heal:0,retry:0};
  if(c.rules?.secret==='on')s.secret=freshDen();
  wave(s,c);return s;
}
function burst(s,p,type){
  s.fx.push({x:p.x,z:p.z,type,age:0});
}
function punch(s,c){
  const power=s.charge>=27;
  s.power=power;s.chain=power?0:s.chain%3+1;
  s.attack=power?22:14;s.window=45;
  const heavy=power||s.chain===3;
  const inReach=p=>power?dist(s,p)<3.35:abs(p.x-s.x)<2.55&&abs(p.z-s.z)<1.36;
  const target=s.foes.filter(p=>p.hp&&inReach(p)).sort((a,b)=>dist(a,s)-dist(b,s))[0];
  if(target)s.face=sign(target.x-s.x)||s.face;
  const hits=p=>inReach(p)&&(power||(p.x-s.x)*s.face>=-.45);
  let contact=false;
  for(const p of s.foes)if(p.hp&&hits(p)){
    if(p.big&&!p.open){burst(s,p,'shield');continue}
    p.hp=max(0,p.hp-(power?3:heavy?2:1)-strength(s));p.hurt=heavy?23:14;
    p.wind=p.arm=0;p.rest=heavy?38:20;
    p.v=(sign(p.x-s.x)||s.face)*(heavy?.37:.065)*(p.big?.42:1);
    burst(s,p,p.hp?'hit':'out');contact=true;
  }
  for(const p of s.boxes)if(p.hp&&hits(p)){
    p.hp=0;s.life=min(7,s.life+s.supplies);s.heal=46;burst(s,p,'wood');contact=true;
  }
  if(s.secret&&strike(s,c,power,(...n)=>tone(s,...n)))return;
  if(contact)tone(s,heavy?95:145,heavy?230:310);
  else tone(s,125);
}
function advance(s,u,c){
  const x=u.x||0,z=-u.y||0,len=hypot(x,z);
  if(u.b&&!s.held&&!s.rest){
    s.dx=len?x/len:s.face;s.dz=len?z/len:0;
    s.dash=13;s.rest=c.trait==='agile'?32:45;s.charge=s.attack=s.queued=0;s.ready=false;
    tone(s,260,390);
  }
  const pace=(c.trait==='swift'?.145:.124)*(s.charge?.72:1)/max(1,len);
  s.walk=!!len;
  if(x&&!s.attack)s.face=sign(x);
  if(s.dash&&s.dx)s.face=sign(s.dx);
  s.x=clamp(s.x+(s.dash?s.dx*.32:x*pace),s.left,s.mode==='go'?s.right+5:s.right);
  s.z=clamp(s.z+(s.dash?s.dz*.32:z*pace),-3.85,3.85);
  if(s.dash)return;
  if(s.queued&&!s.attack){
    s.charge=s.queued;punch(s,c);s.queued=s.charge=0;
  }
  if(u.a){
    s.charge=min(27,s.charge+1);
    if(s.charge===27&&!s.ready){s.ready=true;tone(s,440,660)}
  }else{
    if(s.charge){
      if(s.attack)s.queued=s.charge;
      else punch(s,c);
    }
    s.charge=0;s.ready=false;
  }
}
function enemies(s,c){
  const d=c.difficulty;
  for(const p of s.foes){
    if(!p.hp)continue;
    p.walk=false;
    if(p.rest)p.rest--;
    if(p.open)p.open--;
    if(p.arm)p.arm--;
    if(p.hurt){
      p.hurt--;p.x=clamp(p.x+p.v,s.left,s.right);p.v*=.86;continue;
    }
    const dx=s.x-p.x,dz=s.z-p.z;
    if(p.wind){
      // Le coup part dans la direction annoncée. Esquiver à temps coince le bras.
      if(p.big&&p.wind<=lane.opening&&s.dash&&dist(s,p)<6){
        p.wind=0;p.arm=18;p.open=83;p.rest=98;
        burst(s,p,'hit');tone(s,330,660);continue;
      }
      if(!--p.wind){
        p.rest=58;p.arm=14;
        if(!s.hurt&&!s.dash&&inLane(s,p)){
          s.life=max(0,s.life-(p.big?2:1));s.hurt=c.trait==='steady'?70:51;
          s.x=clamp(s.x+p.face*1.35,s.left,s.right);
          burst(s,s,'ouch');tone(s,117,73);
          if(!s.life){s.retry=66;return}
        }
      }
      continue;
    }
    if(p.arm)continue;
    p.face=sign(dx)||p.face;
    if(abs(dx)<(p.big?2.36:1.8)&&abs(dz)<(p.big?1.13:.84)){
      if(!p.rest){p.wind=p.total=48-d*5+(p.big?9:0);tone(s,p.big?165:196)}
      continue;
    }
    const v=(.042+d*.008)*(p.big?.84:p.flank?1.46:1);
    let vx=abs(dx)>1.35?p.face*v:0,vz=clamp(dz,-v,v);
    for(const q of s.foes)if(p!==q&&q.hp&&dist(p,q)<1.46){
      vx+=(p.x-q.x)*.025;vz+=(p.z-q.z)*.025;
    }
    p.walk=true;p.x=clamp(p.x+vx,s.left,s.right);p.z=clamp(p.z+vz,-3.85,3.85);
  }
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time=++s.tick/60;
  s.fx=s.fx.filter(f=>++f.age<(f.type==='wood'?48:24));
  for(const k of ['attack','hurt','dash','rest','window','heal'])if(s[k])s[k]--;
  if(!s.window)s.chain=0;
  if(s.retry){
    if(!--s.retry){
      s.life=7;s.hurt=95;s.x=s.left+2;s.z=s.charge=s.queued=0;s.ready=false;
      wave(s,c);
    }
  }else if(s.mode==='chime'){
    if(++s.chime===65){s.stage=3;s.status='won'}
  }else if(s.mode==='choice'){
    if(!s.held&&(!!u.a!==!!u.b)){
      s.fin=u.b?'alt':'main';s.mode='chime';s.chime=0;s.attack=u.b?0:14;s.power=false;
      tone(s,...(u.b?[660,494,330,247]:[165,330,494,660]));
    }
  }else{
    advance(s,u,c);
    if(s.secret){
      roam(s,u,(...n)=>tone(s,...n));
      blackout(s,c,(...n)=>tone(s,...n),()=>{s.life=max(0,s.life-1);s.hurt=51;burst(s,s,'ouch');if(!s.life)s.retry=66});
    }
    if(s.mode==='den'){
      s.charge=min(26,s.charge);
    }else if(s.mode==='go'){
      if(s.x>=s.right+4){s.street++;s.stage=Math.floor(s.street/3);wave(s,c)}
    }else if(s.mode==='bell'){
      if(dist(s,{x:131,z:-3})<1.6){
        s.mode='choice';s.walk=false;s.charge=s.dash=s.attack=s.queued=0;s.face=1;
      }
    }else{
      enemies(s,c);
      if(!s.foes.some(p=>p.hp)){
        s.mode=s.street===8?'bell':'go';s.walk=false;s.charge=s.queued=0;tone(s,330,440,660);
      }
    }
  }
  s.held=!!u.b||(s.mode==='choice'&&!!u.a);
}
export function hud(s,c){
  if(s.secret&&s.status==='won')return {recap:denRecap(s,c)};
  if(s.mode==='chime')return {stat:'Minuit',hint:s.fin==='alt'?'Le marché s’endort…':'Les volets s’ouvrent…',a:'',b:''};
  if(s.mode==='bell')return {stat:'Marché libéré',hint:'Rejoins la cloche devant le grand gong',a:'',b:'Esquive'};
  if(s.mode==='choice')return {stat:'La cloche',hint:'Sonne le gong ou rends la cloche à '+c.companion,a:'Gong',b:'Rendre'};
  const alive=s.foes.filter(p=>p.hp);
  const guard=alive.find(p=>p.big);
  const incoming=alive.find(p=>p.wind&&inLane(s,p));
  const canDodge=!s.rest&&!s.held;
  const opening=guard?.wind&&guard.wind<=lane.opening&&dist(s,guard)<6;
  const hint=s.retry?'Reprends ton souffle…':s.mode==='go'?'Avance vers la droite pour continuer':
    s.dash&&!guard?.open?'Esquive en cours':
    opening&&canDodge?'B maintenant ! Passe sous son gant':
    incoming&&!canDodge?'Sors de la flèche avec haut ou bas':
    incoming?.big?'Au signal blanc, esquive avec B':
    incoming?'Esquive le poing avec B':
    guard?.open?'Garde ouverte ! Enchaîne les frappes avec A':
    guard&&alive.length===1&&!guard.wind?'Approche du bouclier pour provoquer son coup':
    s.charge>=27?'Relâche A pour balayer autour de toi':
    alive.some(p=>p.wind)?'Hors de portée · Prépare ta riposte':
    s.heal?'Caisse brisée · Vie restaurée':s.charge>7?'Maintiens A pour charger le balayage':
    s.life<5&&s.boxes.some(p=>p.hp)?'Brise une caisse avec A pour te soigner':
    s.tick<310?'Aligne-toi avec haut et bas · Tape A trois fois':
    'A répété : combo · A maintenu puis relâché : balayage';
  const found=s.secret&&!s.retry?denHint(s,c):null;
  return {stat:'Vie '+s.life+'/7 · '+(s.window&&s.chain?'Combo '+s.chain+'/3':'Rue '+(s.street+1)+'/9'),hint,
    a:s.charge>=27?'Lâcher':'Frapper',b:s.rest?'Repos':'Esquive',...found};
}
export function solve(s,c,alternate=false){
  const u=fight(s,c,alternate);
  return s.secret?solveDen(s,c,u,alternate):u;
}
function fight(s,c,alternate){
  if(s.retry||s.mode==='chime')return {};
  if(s.mode==='bell')return {x:abs(131-s.x)>.4?sign(131-s.x):0,y:abs(s.z+3)>.4?sign(s.z+3):0};
  if(s.mode==='choice')return s.held?{}:alternate?{b:true}:{a:true};
  if(s.mode==='go')return {x:1};
  const alive=s.foes.filter(p=>p.hp),guard=alive.find(p=>p.big);
  if(guard?.wind&&guard.wind<=18&&!s.rest&&!s.held)return {x:guard.face===1?-1:1,b:true};
  const rank=p=>dist(p,s)+(p.big?(p.open?-6:12):0);
  const p=alive.sort((a,b)=>rank(a)-rank(b))[0];
  if(!p)return {};
  const dx=p.x-s.x,dz=p.z-s.z;
  if(p.big&&!p.open)return {x:abs(dx)>1.3?sign(dx):0,y:abs(dz)>.4?-sign(dz):0};
  return {x:abs(dx)>1.3?sign(dx):0,y:abs(dz)>.4?-sign(dz):0,a:s.charge<27||dist(s,p)>2.95||!!s.attack};
}
