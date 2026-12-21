import {resident} from './weather.js';
import {enterRoom,stepRoom,roomHUD} from './room.js';
export {view} from './escale-view.js';

const winds=['Nord','Est','Sud','Ouest'];
const notes=['Do','Mi','Sol'];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const find=(s,id)=>s.nodes.find(n=>n.id===id);
const sound=(s,...tones)=>{s.event++;s.sound=tones};
const polar=(angle,r)=>({x:Math.round(Math.sin(angle)*r),z:-Math.round(Math.cos(angle)*r)});

function island(c){
  let seed=c.seed>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const nodes=[],blocks=[];
  function add(kind,label,p,i=''){
    nodes.push({id:kind+i,kind,label,...p,done:false});
  }
  add('friend',c.companion,{x:0,z:0});
  winds.forEach((name,i)=>add('shrine',name,polar(i*Math.PI/2,26),i));
  add('secret',c.stop.treasure,polar((.5+Math.floor(random()*4))*Math.PI/2,28));
  const start={x:0,z:7};
  function place(angle,r,gap){
    for(let i=0;i<80;i++){
      const p=polar(angle+i*.39,r);
      if(dist(start,p)>gap&&nodes.every(n=>dist(n,p)>gap))return p;
    }
    return null;
  }
  const phase=random()*Math.PI*2;
  notes.forEach((name,i)=>add('bell',name,place(phase+i*Math.PI*2/3,14,5),i));
  for(let i=0;i<5;i++)add('item',c.stop.variant==='memory'?String(i+1):c.stop.item,place(phase+.6+i*Math.PI*2/5,20,5),i);
  // Le passage entre deux obstacles reste assez large pour contourner les façades.
  for(const [kind,r,count] of [['house',2.7,6],['tree',1.4,12],['rock',1.2,6]]){
    for(let i=0,tries=0;i<count&&tries<300;tries++){
      const p=polar(random()*Math.PI*2,8+random()*(19-r));
      if(dist(p,start)<r+3||nodes.some(n=>dist(n,p)<r+4.2)||
        blocks.some(b=>dist(b,p)<b.r+r+3.3))continue;
      blocks.push({...p,r,kind});i++;
    }
  }
  const houses=blocks.filter(b=>b.kind==='house');
  return {nodes,blocks,room:null,door:-1,neighbor:-1,smallTalk:false,
    homes:houses.map(()=>({food:false,decor:false,rest:false})),
    locals:houses.map((b,i)=>({x:b.x+1.18*Math.sin(i*2.4),z:b.z+3.67,bx:b.x,bz:b.z,angle:0,speed:0,shelter:1,door:0}))};
}

export function create(c){
  const quota=2+c.difficulty;
  const stride=1+Math.floor(c.seed/5)%4;
  return {...island(c),x:0,z:7,dx:0,dz:-1,moving:false,stage:0,time:0,status:'playing',
    event:0,sound:[],fin:'',keepsake:false,prevA:false,prevB:false,dialog:null,
    mode:'meet',targets:['friend'],near:null,detour:false,count:0,quota,
    pattern:Array.from({length:quota},(_,i)=>(c.seed+i*stride)%5+1),
    destination:'',echo:[],played:0,
    route:'',wind:0,clue:'',order:[],rung:0,mistakes:0};
}
function markers(s){
  if(s.detour)s.targets=['secret'];
  else if(s.mode==='relay')s.targets=[s.destination];
  else if(['gather','riddle','music'].includes(s.mode)){
    const kind={gather:'item',riddle:'shrine',music:'bell'}[s.mode];
    s.targets=s.nodes.filter(n=>n.kind===kind&&!n.done).map(n=>n.id);
  }else s.targets=['friend'];
}
function choose(s,c,alt){
  s.route=alt?'alt':'main';
  s.wind=(c.seed+(alt?2:0))%4;
  const w=s.wind;
  const riddles=[
    ['L’étoile polaire me montre.','Le soleil se lève de mon côté.','À midi, en France, le soleil est de mon côté.','Le soleil se couche chez moi.'][w],
    'Je fais face au sanctuaire '+winds[(w+2)%4]+', de l’autre côté du village.',
    'Depuis la place, regarde vers le '+winds[(w+3)%4].toLowerCase()+'. Prends à droite.'
  ];
  s.clue=riddles[(Math.floor(c.seed/4)+c.difficulty)%3];
  const first=(Math.floor(c.seed/12)+Number(alt))%3;
  const stride=alt?2:1;
  s.order=[first,(first+stride)%3,(first+2*stride)%3];
  s.mode='riddle';s.stage=2;
}
function tune(s,c){
  const [a,b,d]=s.order.map(i=>notes[i]);
  if(s.mistakes||c.difficulty===1||c.trait==='steady')return [a,b,d].join(' · ');
  if(c.difficulty===2)return 'Commence par '+a+', termine par '+d+'.';
  return 'À lire de droite à gauche : '+[d,b,a].join(' · ');
}
function talk(s,speaker,text,a='Continuer',b=''){
  s.dialog={speaker,text,a,b};s.moving=false;
}
function recall(s,c,wrong=false){
  const line=wrong?'Ce n’est pas le bon colis. Voici les numéros qui restent, dans l’ordre.':'Retiens l’ordre des colis. Loin des colis, appuie sur A pour le revoir.';
  talk(s,c.companion,line+' '+s.pattern.slice(s.count).join(' · '),'Compris');
}
function ring(s){
  const note=s.order[s.rung++];
  find(s,'bell'+note).done=true;
  const tone=[523,659,784][note];
  if(s.rung===3){s.mode='home';sound(s,tone,784,1047)}
  else sound(s,tone);
}
function duet(s,wrong=false){
  const line=wrong?'Réessaie depuis le début. ':'Rejoue ces notes. ';
  talk(s,'En duo',line+s.echo.map(v=>v?'Sol':'Do').join(' · ')+'  ('+s.played+'/'+s.echo.length+')','Do','Sol');
  if(!s.played)sound(s,...s.echo.map(v=>v?784:523));
}
function interact(s,c,n){
  const t=c.stop;
  if(n.kind==='secret'){
    s.keepsake=n.done=true;s.detour=false;
    talk(s,t.treasure,t.secret,'Garder le souvenir');
    sound(s,523,659,784,1047);
  }else if(s.mode==='meet'){
    talk(s,c.companion,t.request,'Je m’en occupe');
    sound(s,392,523);
  }else if(s.mode==='gather'){
    if(t.variant==='memory'&&Number(n.label)!==s.pattern[s.count]){
      recall(s,c,true);sound(s,330,247);return;
    }
    n.done=true;
    if(t.variant==='relay'){
      s.destination=s.nodes.filter(p=>p.kind==='shrine').sort((a,b)=>dist(n,a)-dist(n,b))[0].id;
      s.mode='relay';
    }else if(++s.count===s.quota)s.mode='deliver';
    sound(s,440,523+s.count*55);
  }else if(s.mode==='relay'){
    s.mode=++s.count===s.quota?'deliver':'gather';
    sound(s,523,659,784);
  }else if(s.mode==='deliver'){
    talk(s,c.companion,t.variant==='relay'?'Tout est livré. Et maintenant ?':'Tu les as tous trouvés. Et maintenant ?',t.optionA,t.optionB);
    sound(s,523,659);
  }else if(s.mode==='riddle'){
    if(n.id!=='shrine'+s.wind){
      s.mistakes++;
      talk(s,n.label,'Ce sanctuaire est muet. Cherche du côté '+winds[s.wind].toLowerCase()+' de l’île.','Repartir');
      sound(s,294,220);
    }else{
      n.done=true;s.mode='music';s.mistakes=0;
      talk(s,'La pierre gravée','Fais sonner les trois cloches. '+tune(s,c),'En route');
      sound(s,...s.order.map(i=>[523,659,784][i]));
    }
  }else if(s.mode==='music'){
    if(n.id==='bell'+s.order[s.rung]){
      if(t.variant==='duet'){
        const motif=c.seed+5*s.order[s.rung]+Number(s.route==='alt');
        s.echo=Array.from({length:c.difficulty+2},(_,i)=>!!(motif&(1<<i)));
        s.played=0;duet(s);
      }else ring(s);
    }else{
      s.mistakes++;sound(s,330,247);
      talk(s,'Un faux accord','La prochaine note est '+notes[s.order[s.rung]]+'. Les cloches déjà accordées gardent leur note.');
    }
  }else if(s.mode==='home'){
    s.stage=3;s.status='won';s.fin=s.route;n.done=true;s.moving=false;
    sound(s,523,659,784,1047);
  }
  markers(s);
}
function stroll(s,c){
 for(const [i,p] of s.locals.entries()){
   const state=resident(s.time,c,i),angle=s.time*(.84+i*.045)+i*2.4;
   const nearDoor=Math.abs(p.x-p.bx)<.25;
   const ratio=p.shelter+Math.max(-.014,Math.min(.014,state.outside-p.shelter));
   const x=p.bx+1.18*Math.sin(angle)*ratio*ratio,z=p.bz+2.31+1.36*ratio;
   const limit=Math.max(1,Math.hypot(x-p.x,z-p.z)/.034);
   const dx=(x-p.x)/limit,dz=(z-p.z)/limit;
   const next={x:p.x+dx,z:p.z+dz};
   p.speed=0;
   if(dist(next,s)<1.29&&dist(next,s)<=dist(p,s)+.0001)continue;
   p.x=next.x;p.z=next.z;p.shelter=ratio;
   p.speed=Math.min(1,Math.hypot(dx,dz)*44);
   if(p.speed>.04)p.angle=Math.atan2(dx,dz);
   p.door=nearDoor?Math.max(state.door,ratio>0&&ratio<.35?1:0):0;
 }
}
const names=['Léo','Iris','Ada','Marin','Nino','Camille'];
function move(s,u,c){
  const x=u.x||0,z=-(u.y||0),length=Math.hypot(x,z);
  s.moving=length>.12;
  if(!s.moving)return;
  s.dx=x/length;s.dz=z/length;
  const speed=(c.trait==='swift'?3.95:3.65)*Math.min(1,length)/60;
  const beforeX=s.x,beforeZ=s.z;
  s.x+=s.dx*speed;s.z+=s.dz*speed;
  function repel(p,r){
    const d=dist(s,p);
    if(d>0&&d<r){
      s.x=p.x+(s.x-p.x)*r/d;
      s.z=p.z+(s.z-p.z)*r/d;
    }
  }
  for(const p of s.locals)if(p.shelter>.01)repel(p,1.26);
  for(const p of s.blocks)repel(p,p.r);
  for(const n of s.nodes)if(n.kind!=='item'||!n.done)repel(n,1.1);
  const scale=Math.max(1,Math.hypot(s.x,s.z)/30);
  s.x/=scale;s.z/=scale;
  // A wall can push the player back into a neighbour. Reject that step, never move the resident.
  if(s.locals.some(p=>p.shelter>.01&&dist(s,p)<1.26-1e-9)){
    s.x=beforeX;s.z=beforeZ;s.moving=false;
  }
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  const a=!!u.a&&!s.prevA,b=!!u.b&&!s.prevB;
  s.prevA=!!u.a;s.prevB=!!u.b;
  if(s.smallTalk){
    if(a||b){s.dialog=null;s.smallTalk=false}
    return;
  }
  if(s.room){
    const act=stepRoom(s,u,a,b);
    if(act&&act!=='exit'){
      const home=s.homes[s.room.index],field={kitchen:'food',bed:'rest',bench:'decor'}[act];
      const message=home[field]?'Tu as déjà pris soin de ce coin de la maison.':{
        kitchen:'La marmite frémit. Tu laisses un bol de soupe pour le retour de ton voisin.',
        bench:'Tu remplaces la mèche. La lanterne éclaire toute la table.',
        bed:'Après un somme, tu ouvres les rideaux. La lumière entre dans la pièce.'
      }[act];
      home[field]=true;s.smallTalk=true;talk(s,c.hero,message);
    }
    return;
  }
  if(s.dialog){
    if(!a&&!(b&&s.dialog.b))return;
    const choice=!!s.dialog.b;
    s.dialog=null;
    if(s.echo.length){
      if(b!==s.echo[s.played]){
        s.played=0;duet(s,true);
      }else if(++s.played===s.echo.length){
        s.echo=[];ring(s);markers(s);
      }else{
        duet(s);sound(s,b?784:523);
      }
      return;
    }else if(choice){
      choose(s,c,b);
      talk(s,c.companion,b?c.stop.replyB:c.stop.replyA,'Lire l’indice');
    }else if(s.mode==='meet'){
      s.stage=1;s.mode='gather';
      if(c.stop.variant==='memory')recall(s,c);
      if(c.stop.variant==='relay')talk(s,c.companion,'Porte chaque colis au sanctuaire indiqué avant de prendre le suivant.','En route');
    }
    markers(s);sound(s,523);
    return;
  }
  stroll(s,c);move(s,u,c);
  const near=s.nodes.find(n=>dist(s,n)<(c.trait==='agile'?2.65:2.2)&&
    (s.targets.includes(n.id)||(s.mode!=='meet'&&n.kind==='secret'&&!s.keepsake)));
  s.near=near?.id||null;
  s.door=s.locals.findIndex(p=>Math.abs(p.bx-s.x)<1.52&&s.z-p.bz>1.82&&s.z-p.bz<4.64);
  s.neighbor=s.locals.findIndex(p=>p.shelter>.8&&dist(p,s)<2.33);
  const porch=!near&&s.door>=0&&s.neighbor===s.door;
  if(b&&!porch&&!s.keepsake&&s.mode!=='meet'){
    s.detour=!s.detour;markers(s);sound(s,659,523);
    s.near=null;return;
  }
  if(a&&near){interact(s,c,near);s.near=null}
  else if(a&&s.door>=0)enterRoom(s,s.door);
  else if((a||b&&porch)&&s.neighbor>=0){
    const h=s.homes[s.neighbor];s.smallTalk=true;
    talk(s,names[s.neighbor],h.food?'Merci pour la soupe. Elle est encore chaude !':h.decor?'Je vois ma fenêtre depuis le quai grâce à toi.':'Ma porte est ouverte. Tu peux te reposer ou rallumer la lanterne.');
  }
  else if(a&&!s.detour&&s.mode==='gather'&&c.stop.variant==='memory')recall(s,c);
}
export function hud(s,c){
  if(s.room)return roomHUD(s);
  if(!s.near&&s.door>=0){
    const who=names[s.door],both=s.neighbor===s.door;
    return {a:'Entrer',b:both?'Parler':'',hint:both?'A pour entrer, B pour parler à '+who+'.':'A pour entrer chez '+who+'.',stat:'Maison '+(s.door+1)};
  }
  if(!s.near&&s.neighbor>=0)return {a:'Parler',b:'',hint:'A pour parler à '+names[s.neighbor]+'.',stat:'Rencontre'};
  const n=find(s,s.near),chest=find(s,'secret');
  const direction=(chest.z<0?'nord':'sud')+'-'+(chest.x<0?'ouest':'est');
  const hint=s.detour?'Cherche le coffre sur la côte '+direction+'.':{
    meet:'Va parler à '+c.companion+' sur la place.',
    gather:c.stop.variant==='memory'?'Suis l’ordre des numéros.':c.stop.variant==='relay'?'Prends un colis à livrer.':'Ramasse '+s.quota+' colis pour '+c.companion+'.',
    relay:'Livre ce colis au sanctuaire '+find(s,s.destination)?.label+'.',
    deliver:c.stop.variant==='relay'?'Retourne voir '+c.companion+'.':'Rapporte les colis à '+c.companion+'.',
    riddle:s.mistakes?'Sanctuaire '+winds[s.wind]:s.clue,
    music:tune(s,c),home:'Retrouve '+c.companion+' sur la place.'
  }[s.mode];
  const stat=s.detour?'Souvenir':['gather','relay'].includes(s.mode)?c.stop.item+' · '+s.count+'/'+s.quota:
    s.mode==='music'?'Cloches · '+s.rung+'/3':s.mode==='riddle'?'Sanctuaire':c.companion;
  const action={friend:s.mode==='deliver'&&c.stop.variant!=='relay'?'Donner':'Parler',item:'Prendre',shrine:s.mode==='relay'?'Livrer':'Lire',bell:'Sonner',secret:'Ouvrir'};
  const memory=!s.detour&&s.mode==='gather'&&c.stop.variant==='memory';
  return {hint,stat,a:s.dialog?'':action[n?.kind]||(memory?'Revoir':''),b:s.dialog||s.mode==='meet'||s.keepsake?'':s.detour?'Quête':'Souvenir'};
}

// Pilote hors navigateur. La grille ne sert qu’à contourner le décor avec le pavé à huit directions.
function path(s,goal){
  const start={x:Math.round(s.x),z:Math.round(s.z)},queue=[start],seen=new Set();
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(dist(p,goal)<=2){
      const route=[];
      for(let q=p;q;q=q.parent)route.push({x:q.x,z:q.z});
      return route;
    }
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const q={x:p.x+dx,z:p.z+dz,parent:p},key=q.x*100+q.z;
      if(seen.has(key))continue;
      seen.add(key);
      if(Math.hypot(q.x,q.z)>29.5||s.blocks.some(b=>dist(q,b)<b.r+.65)||
        s.nodes.some(n=>dist(q,n)<1.75)||s.locals.some(v=>Math.hypot(q.x-v.bx,q.z-v.bz-3.5)<2.64))continue;
      queue.push(q);
    }
  }
  return [];
}
let pilot;
export function solve(s,c,alternate=false,seek=alternate){
  if(s.dialog){
    if(s.prevA||s.prevB)return {};
    return (s.echo.length?s.echo[s.played]:alternate&&s.dialog.b)?{b:true}:{a:true};
  }
  if(seek&&s.stage===1&&!s.keepsake&&!s.detour)return s.prevB?{}:{b:true};
  const key=[c.seed,c.stop.variant,s.mode,s.count,s.rung,s.detour,alternate].join('/');
  if(!pilot||pilot.key!==key||!pilot.route.length||dist(s,pilot.route.at(-1))>1.6){
    const goal=s.detour?find(s,'secret'):s.mode==='riddle'?find(s,'shrine'+s.wind):
      s.mode==='gather'&&c.stop.variant==='memory'?find(s,'item'+(s.pattern[s.count]-1)):
      s.mode==='music'?find(s,'bell'+s.order[s.rung]):
      s.targets.map(id=>find(s,id)).sort((a,b)=>dist(s,a)-dist(s,b))[0];
    pilot={key,id:goal.id,route:path(s,goal)};
  }
  if(dist(s,find(s,pilot.id))<2.18)return s.prevA?{}:{a:true};
  const route=pilot.route;
  while(route.length&&dist(s,route.at(-1))<.09)route.pop();
  const p=route.at(-1)||find(s,pilot.id);
  const axis=d=>Math.abs(d)<.055?0:Math.sign(d);
  return {x:axis(p.x-s.x),y:axis(s.z-p.z)};
}
