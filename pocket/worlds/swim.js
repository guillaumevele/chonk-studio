export {view} from './swim-view.js';
import {freshDive,below,confine,work,pull,thrift,haunt,diveHint,diveRecap,solveDive} from './swim-secret.js';

export const template={
 title:'Le refuge des raies',place:'Le récif des Lanternes',hero:'Alba',kind:'diver',companion:'Nacre',
 color:'#ff712e',sky:'#087ca0',accent:'#ffcf56',seed:821,
 story:'Deux filets retiennent Nacre sous le récif. Libère ses ailes et accompagne la raie vers le large ou dans la grotte des petits.',
 chapters:['Couper le premier filet','Libérer la seconde aile','Guider la raie'],
 finaleTitles:['Le grand départ','La première leçon'],
 ending:'Au-dessus du récif, le banc se sépare pour accueillir Nacre. Une dernière fois, son aile effleure ta main.',
 alternate:'Dans la grotte, trois petites raies imitent les virages de Nacre. Tu éteins ta lampe pour les regarder danser.'
};
const {abs,hypot,sin,min,max,sign}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
export const vents=[0,26,52,78,104];
export function create(c){
 let n=c.seed;
 const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const reefs=[13,39,91,117].map(x=>({x,y:rnd()*1.6-.8,r:1.75+c.difficulty*.14,flow:rnd()<.5?-1:1}));
 const side=rnd()<.5?-1:1;
 const s={time:0,status:'playing',stage:0,fin:'',event:0,sound:[],x:0,y:0,vx:0,vy:0,face:1,
  reefs,nets:[{x:61,y:2*side},{x:69,y:-2*side}],cut:0,air:100,anchor:0,notice:0,misses:0};
 if(c.rules?.rescue==='expedition')return expedition(s,side,rnd);
 if(c.rules?.secret==='on')s.secret=freshDive();
 return s;
}
function signal(s,...notes){s.event++;s.sound=notes}
const near=(s,n)=>hypot(s.x-n.x,s.y-n.y)<2.05;
export function step(s,u,c){
 if(s.status!=='playing')return;
 s.time+=1/60;
 if(s.notice)s.notice--;
 if(s.rescue&&interact(s,u))return;
 if(s.secret&&work(s,u,(...n)=>signal(s,...n)))return;
 const net=cutTarget(s);
 if(net&&u.b&&near(s,net)){
  s.vx=s.vy=0;
  if(++s.cut===54){
   s.cut=0;
   if(s.rescue)afterCut(s);else s.stage++;
   s.air=100;s.anchor=net.x;
   signal(s,392,523,659);
  }
  return;
 }
 s.cut=0;
 const boost=u.a&&(u.x||u.y),speed=(boost?7.4:4.5)*(c.trait==='swift'?1.1:1);
 const thrust=speed/max(1,hypot(u.x,u.y));
 let tide=0;
 for(const reef of s.reefs){
  const d=abs(s.x-reef.x);
  if(d<8)tide=reef.flow*(.5+(c.rules?.current??2)*.25)*(1-d/8)*(1+c.difficulty*.48+.45*sin(s.time*2));
 }
 const drag=c.trait==='agile'?.135:.105;
 if(below(s))tide=0;
 s.vx+=(u.x*thrust+(s.secret?pull(s):0)-s.vx)*drag;
 s.vy+=(u.y*thrust+tide*(c.trait==='steady'?.5:1)-s.vy)*drag;
 if(u.x)s.face=sign(u.x);
 const limit=net?net.x+1.35:!s.rescue?126:s.stage===1?65:!s.moored&&!s.passed?80:126;
 if(s.secret){confine(s,s.x+s.vx/60,s.y+s.vy/60,limit);haunt(s,(...n)=>signal(s,...n))}
 else{
  s.x=clamp(s.x+s.vx/60,0,limit);
  s.y=clamp(s.y+s.vy/60,-5.45,5.45);
 }
 for(const reef of s.reefs){
  const dx=s.x-reef.x,dy=s.y-reef.y;
  if(abs(dx)<3.3&&abs(dy)<reef.r){
   if(3.3-abs(dx)<reef.r-abs(dy)){
    s.x=reef.x+sign(dx)*3.3;s.vx=0;
   }else{s.y=reef.y+sign(dy)*reef.r;s.vy=0}
  }
 }
 if(s.rescue)passage(s);
 const vent=airVents(s).find(x=>hypot(s.x-x,s.y)<1.9);
 if(vent!==undefined){
  if(s.air<90)signal(s,440,660);
  s.air=100;s.anchor=vent;
 }else{
  s.air-=((boost?1.55:1)*(5+c.difficulty*.7)*(s.secret?thrift(s):1))/60;
  if(s.air<=0){
   s.x=s.anchor;s.y=s.nets.find(n=>n.x===s.anchor)?.y??0;s.air=100;
   if(s.rescue)resetEscort(s);
   s.vx=s.vy=0;s.notice=105;s.misses++;signal(s,294,220);
   return;
  }
 }
 if((s.rescue?s.passed:!net)&&s.x>=124&&abs(s.y)>=2.3){
  s.stage=3;s.status='won';s.fin=s.y>0?'main':'alt';signal(s,330,494,659,988);
 }
}
export function hud(s,c){
 if(s.rescue)return guide(s,c);
 if(s.secret&&s.status==='won')return {recap:diveRecap(s,c)};
 const found=s.secret&&!s.notice&&(s.air>=28||below(s))?diveHint(s,c):null;
 const net=s.nets[s.stage],reef=s.reefs.find(r=>abs(s.x-r.x)<8);
 let hint='Nage à droite. Les bulles rendent tout ton air.';
 if(net&&abs(s.x-net.x)<8){
  hint=near(s,net)?'Maintiens B pour couper le filet.' : s.x<net.x-2?'Rejoins le nœud jaune à droite.':s.y<net.y?'Monte vers le nœud jaune.':'Descends vers le nœud jaune.';
 }else if(!net&&s.x>=108)hint='En haut, le banc. En bas, la grotte des petits.';
 else if(reef)hint='Passe au-dessus ou sous le récif. Le courant '+(reef.flow>0?'monte.':'descend.');
 else if(!net)hint='Guide '+c.companion+' à droite, vers les deux passes.';
 if(s.air<28&&!s.cut){
  const x=vents.reduce((a,b)=>abs(s.x-a)<abs(s.x-b)?a:b);
  hint='Bulles '+(abs(s.x-x)<1.5?s.y>0?'en dessous':'au-dessus':s.x>x?'à gauche':'à droite')+' !';
 }
 return {stat:s.cut?'Filet · '+Math.floor(100*s.cut/54)+' %':'Air · '+Math.ceil(s.air)+' %',
  hint:s.notice?'Souffle retrouvé. Repars vers la droite.':hint,a:'Palmer',b:net?'Couper':'',...found};
}
export function solve(s,c,alternate=false){
 if(s.rescue)return navigate(s,alternate);
 const u=swimOn(s,c,alternate);
 return s.secret?solveDive(s,u,alternate):u;
}
function swimOn(s,c,alternate=false){
 const net=s.nets[s.stage];
 if(net&&near(s,net))return {b:true};
 const reef=s.reefs.find(r=>s.x>=r.x-9&&s.x<r.x+4);
 const lane=alternate?-4.3:4.3;
 const y=net&&s.x>net.x-8?net.y:reef?lane:s.x>111?lane:0;
 const steer=y-s.y-s.vy*.14;
 return {x:net&&s.x>=net.x?0:1,y:abs(steer)<.22?0:sign(steer),a:true};
}

// A separate ruleset keeps existing dives and their input logs playable.
export function rescueStory(lang){
 return lang==='en'?{
  story:'A call echoes from the cave. Free {companion} and find her calf. Tie the net to the blue anchor first, or risk sending it downstream.',
  chapters:['Free the mother','Answer the calf','Bring the family home'],
  gear:['Shears','Signal lamp','Escort'],
  finaleTitles:['The open sea','The nursery'],
  ending:'At the surface the calf swims ahead. The shoal turns in time with her three notes. For once, her mother follows.',
  alternate:'Back in the nursery, the calf calls. Three small voices answer in the dark. {hero} turns off the lamp.'
 }:{
  story:'Un appel vient de la grotte. Libère {companion} et retrouve son petit. Sans amarre à l’ancre bleue, le filet dérivera vers la passe.',
  chapters:['Libérer la mère','Répondre au petit','Guider la famille'],
  gear:['Cisailles','Lampe à signaux','Escorte'],
  finaleTitles:['Le grand large','La nurserie'],
  ending:'À la surface, le petit prend la tête du banc. Trois notes et les poissons virent ensemble. Pour une fois, sa mère le suit.',
  alternate:'Dans la grotte, le petit lance son appel. Trois petites voix lui répondent dans le noir. {hero} éteint sa lampe.'
 };
}
const springs=[0,26,52,74,104];
export const airVents=s=>s.rescue?springs:vents;
export function cutTarget(s){return s.rescue?rescueNet(s):s.nets[s.stage]}
const beside=(s,x,y,r=1.8)=>hypot(s.x-x,s.y-y)<r;
const atAnchor=s=>beside(s,56,-s.nets[0].y);
const atHook=s=>beside(s,79,s.moored?0:-s.nets[1].y);
const shell=s=>beside(s,3,2.9,1.55)?1:beside(s,3,-2.9,1.55)?-1:0;
const rescueNet=s=>!s.stage?s.nets[0]:s.stage===2&&s.taut&&!s.passed?s.nets[1]:null;
function expedition(s,side,rnd){
 // The two notes must both occur. Each seed has a reproducible call.
 const high=rnd()<.5?1:-1;
 return Object.assign(s,{rescue:true,x:52,anchor:52,nets:[s.nets[0],{x:82,y:side*2.35}],
  tie:0,moored:false,held:false,lamp:0,linked:false,startled:false,noise:0,scares:0,
  mother:{x:65,y:0,face:1},trail:[],song:[high,-high,rnd()<.5?1:-1],notes:0,wrong:0,
  shield:0,taut:false,passed:false,echo:0,turn:0,heard:0});
}
// A short queue of actual positions leads the ray around the reefs, even
// when the player reverses course. Never chase straight through a reef.
function escort(s){
 if(!s.stage||!s.linked||s.taut&&!s.passed)return;
 const m=s.mother,path=s.trail;
 const last=path.at(-1)||m;
 if(hypot(last.x-s.x,last.y-s.y)>.33)path.push({x:s.x,y:s.y});
 if(path.length<=7)return;
 const goal=path[0],dx=goal.x-m.x,dy=goal.y-m.y,d=hypot(dx,dy);
 const v=min(d,.096+min(.072,.009*(path.length-8)));
 if(d>0){m.x+=v*dx/d;m.y+=v*dy/d}
 if(abs(dx)>.06)m.face=sign(dx);
 if(d<=v)path.shift();
}
function reconnect(s){
 s.linked=true;s.startled=false;s.noise=0;s.lamp=52;
 signal(s,440,554,880);
}
function interact(s,u){
 s.boosting=!!u.a;
 const tap=u.b&&!s.held;
 s.held=!!u.b;
 for(const k of ['wrong','lamp','shield','echo','turn'])if(s[k])s[k]--;
 if(!s.stage){
  if(!s.moored&&u.b&&atAnchor(s)){
   s.vx=s.vy=0;
   if(++s.tie===40){s.moored=true;signal(s,294,392)}
   return true;
  }
  if(!s.moored)s.tie=0;
  return false;
 }
 if(!s.linked){
  if(tap&&!u.a)reconnect(s);
  // Stay within signalling distance while waiting for an answer.
  if(!s.linked){s.vx=s.vy=0;return true}
  return false;
 }
 if(tap&&!s.passed)s.lamp=29;
 if(s.stage===1){
  // Match the visible shell with the pitch, even after a wrong answer.
  if(s.x<9&&!s.wrong&&!s.echo&&s.notes===s.heard){
   signal(s,s.song[s.notes]>0?784:392);
   s.heard++;
  }
  const pitch=shell(s);
  if(pitch&&tap){
   if(pitch===s.song[s.notes]){
    s.notes++;s.wrong=0;s.echo=32;
    signal(s,pitch>0?784:392,pitch>0?988:494);
    if(s.notes===3){s.stage=2;s.turn=64;s.air=100;s.anchor=3;signal(s,...s.song.map(p=>p>0?784:392))}
   }else{s.wrong=38;s.heard=s.notes;signal(s,247,196)}
  }
 }else if(!s.passed&&tap&&!s.taut&&atHook(s)){
  if(s.moored){
   s.shield=210;s.lamp=55;signal(s,330,494,659);
  }else{
   s.taut=true;s.lamp=55;
   s.mother.face=1;s.trail.length=0;signal(s,330,440);
  }
 }
 if(u.a&&(u.x||u.y)&&!s.shield&&!s.taut&&!s.passed){
  if(++s.noise>=18){
   s.linked=false;s.startled=true;s.scares++;s.noise=0;s.lamp=0;
   signal(s,330,220);
  }
 }else s.noise=0;
 return false;
}
function afterCut(s){
 if(s.stage===0){
  s.stage=1;s.turn=64;s.mother.face=-1;
 }else{
  s.passed=true;
 }
}
function passage(s){
 // In the current, the mother shelters the family only while the light
 // is on. A loose net instead needs a second pair of fins to tension it.
 if(s.taut&&!s.passed){
  const m=s.mother,y=-s.nets[1].y;
  m.x+=clamp(79-m.x,-.14,.14);m.y+=clamp(y-m.y,-.11,.11);
  s.x=max(s.x,77);
 }else if(s.stage===2&&!s.passed&&s.moored){
  if(s.shield&&s.x>=76&&s.x<84.5){
   // Move ahead of the diver and absorb the opposing current.
   const m=s.mother;
   m.face=1;
   m.x+=clamp(s.x+2.25-m.x,-.16,.19);
   m.y+=clamp(s.y+.52-m.y,-.13,.13);
   s.trail.length=0;
   return;
  }
  if(!s.shield&&s.x>79.3){s.x=max(79.3,s.x-.21);s.vx=min(0,s.vx)}
  if(s.shield&&s.x>=84.5){s.passed=true;s.shield=0;s.anchor=84.5;s.air=100;signal(s,392,659,988)}
 }
 escort(s);
}
function resetEscort(s){
 if(!s.stage)return;
 s.trail.length=0;
 s.shield=s.noise=0;
 if(s.taut&&!s.passed){
  s.anchor=s.x=79;s.y=-s.nets[1].y;
 }else{
  s.mother.x=s.x;s.mother.y=s.y-.85;
 }
}
function guide(s,c){
 const en=c.lang==='en',net=rescueNet(s),boost=en?'Kick':'Palmer',nearNet=net&&near(s,net);
 const air='Air '+Math.ceil(s.air)+' %';
 const status=s.stage===1&&s.x<10?(en?'Song ':'Chant ')+s.notes+'/3 · '+air:air;
 const hud=(fr,uk,a,b,stat=status)=>({hint:en?uk:fr,stat,a:boost,b:en?b:a});
 if(s.status==='won')return {recap:s.moored?(en?'Net secured · Current crossed':'Filet amarré · Courant franchi'):(en?'Net recovered together':'Filet récupéré à deux')};
 if(s.notice)return hud('Air retrouvé. Reprends ta mission.','Air restored. Continue the rescue.','','');
 if(s.cut)return hud('Garde B enfoncé pour couper.','Hold B to cut through.','Couper','Cut',Math.floor(s.cut*100/54)+' %');
 if(s.tie&&!s.moored)return hud('Maintiens B pour amarrer.','Hold B to secure the net.','Amarrer','Tie',Math.floor(s.tie*100/40)+' %');
 if(s.air<24&&(!s.stage||s.linked)&&!(s.taut&&!s.passed)){
  const x=springs.reduce((a,b)=>abs(s.x-a)<abs(s.x-b)?a:b);
  const d=abs(s.x-x)<1.5?s.y>0?0:1:s.x>x?2:3;
  return hud('Air '+['en bas','en haut','à gauche','à droite'][d]+' !','Air '+['below','above','to the left','to the right'][d]+'!','','');
 }
 if(nearNet)return hud('Maintiens B sur le nœud jaune.','Hold B on the yellow knot.','Couper','Cut');
 if(!s.stage){
  if(!s.moored&&atAnchor(s))return hud('Maintiens B pour fixer le filet.','Hold B to secure the net.','Amarrer','Tie');
  if(!s.moored&&s.x<59)return hud('Fixe le filet à l’ancre ou coupe au nœud jaune.','Tie to the blue anchor or cut at the gold knot.','Agir','Act');
  return hud('Rejoins le nœud jaune du filet.','Swim to the yellow knot.','Couper','Cut');
 }
 if(!s.linked){
  if(s.held||s.boosting)return hud('Relâche les boutons, puis appuie sur B.','Release the buttons, then press B.','Appeler','Call');
  return s.startled?hud('Le bruit lui fait peur. B pour rappeler.','Too loud. Press B to call her back.','Appeler','Call'):
   hud('Appuie sur B pour appeler la mère.','Press B to call the mother.','Appeler','Call');
 }
 if(s.stage===1){
  if(s.x>8)return hud('Vers la grotte à gauche, sans accélérer.','Swim left to the cave. No sprinting.','Lampe','Lamp');
  if(s.wrong)return hud('Écoute de nouveau la cloche allumée.','Try the glowing shell again.','Répondre','Answer');
  if(shell(s)===s.song[s.notes])return hud('B pour répondre au petit.','Press B to answer the calf.','Répondre','Answer');
  return s.song[s.notes]>0?hud('Rejoins la cloche du haut.','Swim to the upper shell.','Répondre','Answer'):hud('Rejoins la cloche du bas.','Swim to the lower shell.','Répondre','Answer');
 }
 if(!s.passed){
  if(s.x<71)return hud('Guide la famille à droite, sans accélérer.','Lead the family right. Swim gently.','Lampe','Lamp');
  if(s.moored){
   if(s.shield)return hud('Traverse vite dans son sillage !','Swim right in her wake!','Abri','Shelter',
    (en?'Shelter ':'Abri ')+Math.ceil(s.shield/60)+' s · '+air);
   return atHook(s)?hud('B pour t’abriter derrière la mère.','Press B to shelter behind the mother.','Abri','Shelter'):hud('Rejoins l’abri avant le courant.','Reach the shelter by the current.','Abri','Shelter');
  }
  if(s.taut)return hud('La mère tend le filet. Rejoins le nœud.','The mother pulls. Reach the gold knot.','Couper','Cut');
  return atHook(s)?hud('B pour qu’elle tire sur le crochet.','Press B to let her pull the hook.','Tendre','Pull'):hud('Filet à la dérive. Rejoins le crochet lumineux.','Loose net. Swim to the glowing hook.','Tendre','Pull');
 }
 return hud('À droite, le large en haut, la grotte en bas.','Swim right. Sea above, nursery below.','','');
}
function navigate(s,alternate){
 const to=(x,y,r=.34)=>({x:abs(x-s.x-s.vx*.12)<r?0:sign(x-s.x-s.vx*.12),y:abs(y-s.y-s.vy*.12)<r?0:sign(y-s.y-s.vy*.12)});
 const press={b:!s.held};
 if(!s.stage){
  if(alternate&&!s.moored)return atAnchor(s)?{b:true}:to(56,-s.nets[0].y);
  return near(s,s.nets[0])?{b:true}:to(61,s.nets[0].y);
 }
 if(!s.linked)return press;
 if(s.stage===1&&s.x<8){
  return shell(s)===s.song[s.notes]?press:to(3,2.9*s.song[s.notes]);
 }
 if(s.stage===2&&!s.passed&&s.x>71){
  if(s.shield)return {x:1};
  if(s.taut)return near(s,s.nets[1])?{b:true}:to(82,s.nets[1].y);
  return atHook(s)?press:to(79,s.moored?0:-s.nets[1].y);
 }
 const dir=s.stage===1?-1:1;
 const reef=s.reefs.find(r=>(r.x-s.x)*dir<10&&(r.x-s.x)*dir>-4.5);
 const lane=alternate?-4.48:4.48;
 const y=reef?lane:s.x>121?lane:0;
 return {x:dir,y:abs(y-s.y-s.vy*.14)<.22?0:sign(y-s.y-s.vy*.14),a:s.passed};
}
