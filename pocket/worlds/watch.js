import {travel,visible,guide} from './station.js';
import {freshUnder,under,shielded,descend,haunt,underHint,underRecap,solveUnder} from './watch-secret.js';
export {view} from './watch-view.js';
export const template={
  title:'Le dernier tram',place:'La gare des brumes',hero:'Iona',kind:'pilot',companion:'Jo',
  color:'#ec683b',accent:'#7deede',sky:'#11182f',seed:613,gear:['Carabine','Relais','Bobine double'],
  story:'Le dernier tram attend dans la brume. Jo tient la cabine, Iona le quai. Trois vagues de zombies approchent. Une seule ligne peut encore partir.',
  chapters:['Tenir le quai','Protéger l’aiguillage','Libérer la voie'],
  finaleTitles:['Le port','Le phare'],
  ending:'Jo ouvre les portes du côté du port. Les pêcheurs montent avec leurs lampes et le quai brille comme en plein jour.',
  alternate:'Au phare, les enfants attendaient en silence. Iona tire la corde. La cloche du tram répond à celle des bateaux.'
};
const {atan2,sin,cos,hypot,min,max,abs}=Math;
const edge=v=>max(-9,min(9,v));
const wrap=v=>atan2(sin(v),cos(v));
const bearing=(s,f)=>wrap(atan2(f.x-s.x,s.z-f.z)-s.yaw);
const distance=(s,f)=>hypot(f.x-s.x,f.z-s.z);
function signal(s,...notes){s.event++;s.sound=notes}
function roll(s){
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
  return s.rng/4294967296;
}
// All modes run on the same recorded inputs. Old cartridges stay on the platform.
const names=['classic','rapid','scatter','precision'];
const weaponName=(s,en)=>(en?['Carbine','Auto','Scatter','Marksman']:['Carabine','Auto','Dispersion','Précision'])[s.weapon];
const clear=(s,f,c)=>(!s.hall||visible(s,f))&&!(c&&s.secret&&shielded(s,f,c));
const waypoint=(s,f)=>s.hall?guide(s,f):f;
const gates=[[-8,-9],[0,-9],[8,-9],[-9,-3],[9,-3],[9,6],[-9,6],[0,9]];
function spawn(s,c,position){
  // Use only entrances away from the player. Never move a live target to a free slot.
  if(!position){
    const first=Math.floor(roll(s)*gates.length);
    let best=-1;
    for(let i=0;i<gates.length;i++){
      const p=gates[(first+i)%gates.length],f={x:p[0],z:p[1]};
      if(distance(s,f)<7||s.foes.some(o=>distance(f,o)<1.4))continue;
      const weight=roll(s)-abs(bearing(s,f))*(s.stage===0?1.5:.33);
      if(weight>best||!position){best=weight;position=p}
    }
    if(!position)return;
  }
  const [x,z]=position,id=s.nextId++,pack=c.rules?.horde??2;
  const captain=s.stage===2&&s.left===1;
  const guard=captain||s.stage>0&&s.left%5===0;
  const runner=pack===3||pack===2&&roll(s)<.18+s.stage*.1;
  const kind=guard?'guard':runner?'runner':'walker';
  const hp=captain?12+2*c.difficulty:guard?5:runner?1:2;
  s.foes.push({id,x,z,yaw:atan2(s.x-x,z-s.z),kind,captain,hp,maxHp:hp,flash:0,attack:0,stun:0,tick:0});
  s.left--;
}
function startWave(s,c){
  s.left=10+6*s.stage+c.difficulty-1;
  s.foes=[];s.spawnIn=75;s.beacon=null;
  if(!s.stage){
    for(const p of [[-1.6,-1.2],[2,-2.4],[-3.7,-6.5],[0,-8],[4.8,-7.2]])spawn(s,c,p);
  }else for(let i=0;i<4;i++)spawn(s,c);
  s.health=s.maxHp;s.ammo=12;s.reserve=24;s.reload=0;s.inv=72;
}
export function create(c){
  const s={time:0,status:'playing',stage:0,fin:'',event:0,sound:[],tick:0,rng:c.seed>>>0,
    hall:c.rules?.station==='hall',ladder:c.rules?.arsenal==='ladder',
    weapon:max(0,names.indexOf(c.rules?.arsenal)),shift:0,
    x:0,z:5,yaw:0,fire:0,hit:0,hurt:0,charge:0,wave:0,delay:0,aim:-1,priorB:false,
    maxHp:8-c.difficulty,sparks:[],nextId:1,misses:0,kills:0,chain:0,combo:0,best:0,shotsFired:0,shotsHit:0,ready:false,choice:false};
  if(c.rules?.secret==='on')s.secret=freshUnder();
  startWave(s,c);
  s.aim=target(s,c)?.id??-1;
  return s;
}
function aimFits(s,c,f,d,angle){
  const radius=f.kind==='guard'?.66:.43;
  const assist=c.trait==='steady'?.09:.055;
  const spread=s.weapon===2?.22:s.weapon===3?-.018:0;
  return (s.weapon!==2||d<=6.5)&&angle<=atan2(radius,d)+assist+spread&&clear(s,f,c);
}
function target(s,c){
  let candidate,best=Infinity;
  for(const f of s.foes){
    const d=distance(s,f),angle=abs(bearing(s,f));
    if(!aimFits(s,c,f,d,angle))continue;
    const cost=d+angle*3;
    if(cost<best){best=cost;candidate=f}
  }
  return candidate;
}
function impact(s,f,damage){
  f.flash=6;f.hp=max(0,f.hp-damage);
  s.sparks.push({x:f.x,z:f.z,age:0,kill:!f.hp});
  if(!f.hp){
    s.kills++;
    if(s.ladder){s.weapon=(s.weapon+1)%names.length;s.shift=46}
    s.combo++;s.chain=125;s.best=max(s.best,s.combo);
    s.charge=min(3,s.charge+1);
    s.reserve=min(36,s.reserve+2);
  }
}
function reload(s,c,manual){
  if(manual&&s.charge===3){
    s.charge=0;s.wave=26;
    for(const f of s.foes)if(distance(s,f)<=6&&clear(s,f)){
      f.stun=35;f.attack=0;
      impact(s,f,s.stage===2?3:2);
    }
    s.foes=s.foes.filter(f=>f.hp);
    signal(s,165,330,659);
  }
  if(!s.reload&&s.ammo<12){
    // When completely dry, the induction coil fabricates a fresh magazine.
    s.reload=!s.reserve?65:c.trait==='swift'?31:s.stage?39:48;
    if(!s.wave)signal(s,220,294);
  }
}
function chase(s,f,c){
  f.tick++;if(f.flash)f.flash--;
  const next=s.hall?guide(f,s):s;
  f.yaw=atan2(next.x-f.x,f.z-next.z);
  if(f.stun){f.stun--;return}
  const d=distance(s,f);
  if(f.attack){
    if(!--f.attack){
      if(d<1.95&&!s.inv&&clear(s,f)){
        s.health--;s.inv=54;s.hurt=20;s.combo=s.chain=0;
        signal(s,123,82);
      }
      f.stun=f.captain?12:28;
    }
    return;
  }
  if(d<1.65&&clear(s,f)){f.attack=f.captain?18:28;return}
  const speed=(f.captain?(f.tick%105<36?.091:.028):f.kind==='runner'?.051:f.kind==='guard'?.021:.03)*(.74+.12*c.difficulty+.07*s.stage);
  let dx=sin(f.yaw)*speed,dz=-cos(f.yaw)*speed;
  for(const o of s.foes){
    if(o===f)continue;
    const gap=distance(f,o);
    if(gap<.96&&gap>.001){
      const push=(.96-gap)*.15/gap;
      dx+=(f.x-o.x)*push;dz+=(f.z-o.z)*push;
    }
  }
  if(s.hall)Object.assign(f,travel(f,dx,dz));
  else{f.x=edge(f.x+dx);f.z=edge(f.z+dz)}
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;s.tick++;
  s.sparks=s.sparks.filter(p=>++p.age<25);
  for(const name of ['inv','hurt','wave','hit','fire','delay','shift'])if(s[name])s[name]--;
  if(s.chain&&!--s.chain)s.combo=0;
  if(s.secret){
    const ring=(...n)=>signal(s,...n);
    if(descend(s,u,c,ring))return;
    haunt(s,c,ring,(f,d)=>{const {weapon,shift}=s;impact(s,f,d);s.weapon=weapon;s.shift=shift});
    s.foes=s.foes.filter(f=>f.hp);
  }
  if(s.choice){
    if(!u.a&&!u.b)s.ready=true;
    if(s.ready&&!!u.a!==!!u.b){
      s.fin=u.a?'main':'alt';s.stage=3;s.status='won';signal(s,330,440,554,659);
    }
    return;
  }
  s.yaw=wrap(s.yaw+(u.x||0)*(u.a?.042:.056));
  const move=(u.y||0)*(c.trait==='agile'?.092:.074);
  const dx=move*sin(s.yaw),dz=-move*cos(s.yaw);
  const {x,z}=s.hall?travel(s,dx,dz):{x:edge(s.x+dx),z:edge(s.z+dz)};
  if(!s.foes.some(f=>distance({x,z},f)<.96&&distance({x,z},f)<distance(s,f))){s.x=x;s.z=z}
  if(s.reload&&!--s.reload){
    if(!s.reserve)s.reserve=12;
    const add=min(s.reserve,12-s.ammo);
    s.ammo+=add;s.reserve-=add;signal(s,392);
  }
  if(u.b&&!s.priorB)reload(s,c,true);
  s.priorB=!!u.b;
  if(u.a&&!s.reload&&!s.delay&&s.ammo){
    // Freeze the weapon and target list for this shot. A multi-kill can
    // advance the ladder several times but cannot change a pellet in flight.
    const gun=s.weapon,first=target(s,c),kills=s.kills;
    s.firedWeapon=gun;
    s.ammo--;s.shotsFired++;s.fire=6;
    s.delay=[10,5,21,25][gun]-(c.trait==='swift'?(gun===1?1:2):0);
    if(first){
      const victims=[first];
      if(gun>1){
        const others=s.foes.filter(f=>f!==first&&aimFits(s,c,f,distance(s,f),abs(bearing(s,f))));
        if(gun===2)victims.push(...others.sort((a,b)=>distance(s,a)-distance(s,b)).slice(0,2));
        else{
          const behind=others.filter(f=>distance(s,f)>distance(s,first)&&
            abs(wrap(bearing(s,first)-bearing(s,f)))<=atan2(.44,distance(s,f)));
          if(behind.length)victims.push(behind.sort((a,b)=>distance(s,a)-distance(s,b))[0]);
        }
      }
      s.shotsHit++;s.hit=12;
      for(const f of victims)impact(s,f,gun===3?3:gun===2&&distance(s,f)<4?2:1);
      if(kills!==s.kills){s.foes=s.foes.filter(o=>o.hp);signal(s,165,330+min(6,s.combo)*55)}
    }
  }
  if(!s.ammo&&!s.reload)reload(s,c,false);
  for(const f of s.foes)chase(s,f,c);
  if(!s.health){
    if(c.rules?.survival){s.status='lost';s.misses++;signal(s,196,147,98);return}
    s.misses++;s.health=s.maxHp;s.inv=80;s.charge=3;s.reserve=24;s.ammo=12;s.reload=0;
    for(const f of s.foes){f.stun=35;f.attack=0}
    signal(s,110,165,220);
  }
  if(s.left&&--s.spawnIn<=0&&s.foes.length<6+s.stage*2){
    spawn(s,c);
    s.spawnIn=max(18,70-s.stage*13-c.difficulty*5-Math.floor(roll(s)*14));
  }
  if(!s.foes.length&&s.left){spawn(s,c);s.spawnIn=50}
  if(!s.left&&!s.foes.length){
    if(!s.beacon){
      const side=c.seed%2===0?1:-1;
      s.beacon=s.hall&&s.stage===1?{x:-14,z:0,hold:0}:
        {x:[6*side,-6*side,0][s.stage],z:[-6,5,-7][s.stage],hold:0};
      signal(s,587,784);
    }
    const b=s.beacon;
    b.hold=distance(s,b)<1.6?b.hold+1:0;
    if(b.hold===60){
      s.beacon=null;
      if(s.stage<2){s.stage++;startWave(s,c);signal(s,330,494,659)}
      else{s.choice=true;s.ready=false;signal(s,392,523,659)}
    }
  }
  s.aim=target(s,c)?.id??-1;
}
function nearest(s){
  let closest;
  for(const f of s.foes)if(!closest||distance(s,f)<distance(s,closest))closest=f;
  return closest;
}
export function solve(s,c,alternate=false){
  const below=s.secret&&solveUnder(s,c,alternate);
  if(below)return below;
  if(s.choice)return {x:0,y:0,a:s.ready&&!alternate,b:s.ready&&alternate};
  if(s.beacon){
    const angle=bearing(s,waypoint(s,s.beacon)),inside=distance(s,s.beacon)<1.2;
    return {x:inside||abs(angle)<.035?0:Math.sign(angle),y:!inside&&abs(angle)<.25?1:0,a:false,b:false};
  }
  const f=nearest(s);
  if(!f)return {x:0,y:0,a:false,b:false};
  const delta=bearing(s,waypoint(s,f)),d=distance(s,f);
  if((s.hall&&!visible(s,f))||(s.weapon===2&&d>6.2))
    return {x:abs(delta)<.033?0:Math.sign(delta),y:abs(delta)<.32?1:0,a:false,b:false};
  const b=!s.priorB&&(s.charge===3&&d<5.8||!s.reload&&s.ammo<4&&d>6);
  return {x:abs(delta)<.033?0:Math.sign(delta),y:d<2?-1:0,a:s.aim>=0,b};
}
export function hud(s,c){
  const en=c.lang==='en';
  const gear=c.rules?.arsenal?weaponName(s,en):undefined;
  if(s.status==='lost'){
    const left=en?'One life · Wave ':'Une vie · Vague ';
    return {gear,hint:left+(s.stage+1)+'/3 · '+s.kills+(en?' defeated':s.kills>1?' éliminations':' élimination')};
  }
  if(s.status==='won'){
    const accuracy=s.shotsFired?Math.round(100*s.shotsHit/s.shotsFired):null;
    const rate=accuracy===null?'—':accuracy+(en?'%':' %');
    return {gear,recap:s.secret?(en?'Accuracy ':'Précision ')+rate+' · '+underRecap(s,c):(en?'Accuracy '+rate+' · Best streak ×':'Précision '+rate+' · Meilleure série ×')+s.best};
  }
  if(s.choice)return {gear,stat:en?'Track clear':'Voie libre',
    hint:!s.ready?(en?'Release A and B to choose.':'Relâche A et B pour choisir.'):
      (en?'A · Save the harbour   B · Save the lighthouse':'A · Sauver le port   B · Sauver le phare'),
    a:en?'Harbour':'Port',b:en?'Light':'Phare',bonus:en?'Last call':'Dernier appel'};
  const found=s.secret?underHint(s,c):null;
  if(found&&(under(s)||s.beacon))return {gear,stat:s.beacon?Math.ceil(distance(s,s.beacon))+' m':undefined,...Object.fromEntries(Object.entries(found).filter(([,v])=>v!==undefined))};
  if(s.beacon){
    const delta=bearing(s,waypoint(s,s.beacon));
    const hint=s.beacon.hold?(en?'Hold position':'Reste sur la balise'):
      abs(delta)<.15?(en?'Move forward to the gold beacon':'Avance vers la balise dorée'):
      delta<0?(en?'Gold beacon · Turn left':'Balise dorée · Tourne à gauche'):(en?'Gold beacon · Turn right':'Balise dorée · Tourne à droite');
    const room=s.hall&&s.stage===1;
    const entry=room&&s.x>-10&&!s.beacon.hold;
    const line=entry?(en?'Ticket hall · ':'Billetterie · ')+(abs(delta)<.15?(en?'Move forward':'Avance'):delta<0?(en?'Turn left':'À gauche'):(en?'Turn right':'À droite')):hint;
    return {gear,stat:s.beacon.hold?Math.floor(100*s.beacon.hold/60)+' %':Math.ceil(distance(s,s.beacon))+' m',hint:line};
  }
  const f=nearest(s),side=f?bearing(s,waypoint(s,f)):0;
  const hint=s.hurt?(en?'Back away from the horde!':'Recule face à la horde !'):
    s.reload?(en?'Reloading…':'Rechargement…'):
    abs(side)>.65?(side<0?(en?'Turn left':'Tourne à gauche'):(en?'Turn right':'Tourne à droite')):
    f&&!clear(s,f)?(en?'Go through the doorway':'Passe la porte'):
    s.weapon===2&&f&&distance(s,f)>6.5?(en?'Move closer · Range 6.5 m':'Approche · Portée 6,5 m'):
    s.shift?(en?'New weapon · ':'Nouvelle arme · ')+weaponName(s,en):
    s.ladder&&s.tick<170?(en?'Each kill switches your weapon':'Une élimination, une nouvelle arme'):
    s.charge===3?(en?'B · Fire a shockwave within 6 m':'B · Onde de choc à 6 m'):
    f?.captain?(en?'Stationmaster · Back away and fire':'Chef de gare · Recule et tire')+' · '+f.hp+'/'+f.maxHp:
    s.combo>1?(en?'Chain ×':'Série ×')+s.combo+' · '+(en?'Pulse ':'Onde ')+s.charge+'/3':
    s.tick<300?(en?'Turn with left/right · Hold A to fire':'Gauche et droite pour viser · Maintiens A'):
    (en?'Up/down to move · B to reload':'Avance ou recule · B recharge');
  return {gear,stat:(en?'HP ':'PV ')+s.health+' · '+s.ammo+'/'+s.reserve+' · '+(en?'Left ':'Reste ')+(s.left+s.foes.length),
    hint:found?.hint??hint,a:en?'Fire':'Tir',b:s.charge===3?(en?'Pulse':'Onde'):(en?'Reload':'Charger'),
    bonus:(en?'Wave ':'Vague ')+(s.stage+1)+'/3'};
}
