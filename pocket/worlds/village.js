export {view} from './village-view.js';
import {enterRoom,stepRoom,roomHUD,seekRoom} from './room.js';

export const template={
  title:'Les voisins de la Roseraie',gear:['Canotier','Tablier','Tournesol'],place:'Le hameau des Trois Jardins',
  hero:'Lou',kind:'fox',companion:'Lison',color:'#e98043',sky:'#9cd5ec',accent:'#ffd166',seed:317,
  story:'La table de la place est vide depuis le départ de mamie. Avec Lison et Malo, fais revivre son jardin et invente une fête à vous trois.',
  chapters:['Première récolte','Des cadeaux pour chacun','La fête du hameau'],
  finaleTitles:['La grande tablée','Le bal des fleurs'],
  ending:'Malo soulève le couvercle. C’est la soupe de mamie, avec un peu plus de poivre. Lison ajoute trois assiettes pour les voisins qui passent.',
  alternate:'Lison accroche la dernière guirlande à ta fenêtre. Malo lance un air de valse. Au matin, les pétales dessinent encore vos pas sur la place.'
};

const crops=['carrot','flower'];
const names={carrot:'Carotte',flower:'Fleur'};
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const site=(s,id)=>s.nodes.find(n=>n.id===id);
const sound=(s,...tones)=>{s.event++;s.sound=tones};
const weather=(c,day)=>c.rules?.climate===1?'sun':c.rules?.climate===3||(day+c.seed)%3===0?'rain':'sun';
const plots=s=>s.nodes.filter(n=>n.kind==='plot');
const friends=s=>s.nodes.filter(n=>n.kind==='friend');
const actions={
  home:['Entrer',''],friend:['Parler','Offrir'],party:['Fête','Bilan'],
  empty:['Carotte','Fleur'],ripe:['Récolter',''],growing:['Observer','']
};
function action(n){
  return n.kind!=='plot'?n.kind:n.ripe?'ripe':n.crop?'growing':'empty';
}
function talk(s,mode,speaker,text,a='Continuer',b=''){
  s.mode=mode;s.dialog={speaker,text,a,b};s.moving=false;
}

export function create(c){
  const difficulty=c.difficulty||1;
  const s={time:0,status:'playing',stage:0,fin:'',event:0,sound:[],dialog:null,prevA:false,prevB:false,
    mode:'walk',x:0,z:3,dx:0,dz:-1,moving:false,day:1,weather:weather(c,1),decor:'',ready:false,
    bag:{carrot:0,flower:0},harvest:0,goal:6+difficulty,affection:3+difficulty,recipient:'',
    homes:[{food:false,decor:false,rest:false}],room:null,
    near:null,targets:[],nodes:[
      {id:'home',kind:'home',label:'Maison',x:0,z:-7},
      {id:'party',kind:'party',label:'Place',x:0,z:7,r:1.6},
      ...[-5,0,5].map((x,i)=>({kind:'plot',id:'plot'+i,x,z:0,r:1.3,label:'Jardin',crop:'',ripe:false})),
      ...[c.companion,'Malo'].map((label,i)=>({kind:'friend',id:'friend'+i,label,
        x:i?11:-11,z:i?3:-3,r:1.15,likes:crops[(c.seed+i)%2],bond:0,given:0,visits:0}))
    ]};
  update(s);
  return s;
}

// Le conseil, les repères et le pilote suivent les mêmes règles. Les autres lieux restent ouverts.
function advice(s){
  if(s.ready)return ['party','Sur la place, lance la fête quand tu veux.'];
  const beds=plots(s),people=friends(s);
  const ripe=beds.find(p=>p.ripe);
  if(ripe)return [ripe.id,'Récolte les plants mûrs avec A.'];
  const available=people.filter(n=>n.bond<s.affection&&n.given!==s.day);
  const gift=available.find(n=>s.bag[n.likes]);
  if(gift)return [gift.id,'Offre à '+gift.label+' '+(gift.likes==='carrot'?'une carotte.':'une fleur.')];
  if(!s.decor&&s.harvest)return ['home','Entre et peins ton toit à l’établi.','a','bench'];
  const empty=beds.find(p=>!p.crop);
  if(empty){
    const stock=k=>s.bag[k]+beds.filter(p=>p.crop===k).length;
    const missing=people.find(n=>n.bond<s.affection&&!stock(n.likes));
    if(missing||s.harvest+beds.filter(p=>p.crop).length<s.goal){
      const crop=missing?.likes||(stock('carrot')<=stock('flower')?'carrot':'flower');
      return [empty.id,'Sème '+(crop==='carrot'?'une carotte avec A.':'une fleur avec B.'),crop==='carrot'?'a':'b'];
    }
  }
  return ['home','Entre dans la maison et va au lit.','a','bed'];
}
function update(s){
  const people=friends(s);
  if(s.stage===0&&s.harvest)s.stage=1;
  if(s.stage===1&&people.every(n=>n.bond>0))s.stage=2;
  s.ready=!!s.decor&&s.day>=4&&s.harvest>=s.goal&&people.every(n=>n.bond>=s.affection);
  s.targets=[advice(s)[0]];
}
function report(s){
  return 'Jour '+s.day+' (4 minimum) · Récoltes '+s.harvest+'/'+s.goal+' · '+
    friends(s).map(n=>n.label+' '+n.bond+'/'+s.affection).join(' · ')+' · Toit '+({blue:'bleu',red:'rouge'}[s.decor]||'à peindre');
}
function visit(s,n){
  const lines=n.id==='friend0'?[
    'Je répare les guirlandes de ta grand-mère.',
    'J’ai trouvé nos initiales sous la grande table.',
    'Ce soir, j’accroche les lampions à ta fenêtre.'
  ]:[
    'Je cherche le cahier de recettes de ta grand-mère.',
    'La recette de sa soupe était cachée dans un livre de musique.',
    'J’ai gardé le premier bol pour toi.'
  ];
  const mood=n.bond>=s.affection?2:n.bond?1:0;
  const aside=n.visits++%2?(s.weather==='rain'?'La pluie donne une double récolte.':'Une nuit suffit pour faire pousser tes graines.'):lines[mood];
  talk(s,'note',n.label,aside+' '+(n.likes==='flower'?'J’adore les fleurs.':'J’adore les carottes.')+' Amitié '+n.bond+'/'+s.affection+'.');
}
function interact(s,n,b){
  sound(s,440);
  switch(action(n)){
    case 'empty':
      n.crop=crops[Number(b)];n.label=names[n.crop];sound(s,392,494);break;
    case 'growing':
      talk(s,'note',n.label,'La pousse sera mûre demain. Va dormir à la maison, au nord.');break;
    case 'ripe':
      s.bag[n.crop]+=s.weather==='rain'?2:1;
      s.harvest++;n.crop='';n.ripe=false;n.label='Jardin';sound(s,523,659,784);break;
    case 'friend':
      if(!b)visit(s,n);
      else if(n.given===s.day)talk(s,'note',n.label,'Tu m’as déjà fait un cadeau aujourd’hui. Reviens demain, je serai là.');
      else if(!s.bag.carrot&&!s.bag.flower)talk(s,'note',n.label,'Ton panier est vide. Sème au jardin, dors à la maison, puis récolte.');
      else{
        s.recipient=n.id;
        talk(s,'gift',n.label,'Mon cadeau préféré ? '+(n.likes==='carrot'?'Une carotte croquante.':'Une fleur du jardin.'),
          'Carotte ('+s.bag.carrot+')','Fleur ('+s.bag.flower+')');
      }
      break;
    case 'home':
      enterRoom(s,0);
      break;
    case 'party':
      if(b||!s.ready)talk(s,'note','Préparatifs',report(s));
      else talk(s,'invite','La fête du hameau','Lison et Malo sont prêts. On invite tout le village ?','Oui','Plus tard');
      break;
  }
  update(s);
}
function answer(s,c,b){
  const mode=s.mode;
  s.dialog=null;s.mode='walk';
  sound(s,523);
  if(mode==='paint'){
    s.homes[0].decor=true;
    s.decor=b?'red':'blue';sound(s,523,784);
  }else if(mode==='sleep'&&!b){
    s.homes[0].rest=true;
    s.weather=weather(c,++s.day);
    for(const p of plots(s))p.ripe=!!p.crop;
    sound(s,392,523,659);
  }else if(mode==='gift'){
    const n=site(s,s.recipient),k=crops[Number(b)];
    if(!s.bag[k])talk(s,'note',n.label,'Tu n’en as plus dans ton panier. Tu peux revenir avec un autre cadeau.');
    else{
      s.bag[k]--;n.given=s.day;
      const favorite=k===n.likes;
      n.bond=Math.min(6,n.bond+(favorite?2:1));
      const reply=favorite?(k==='carrot'?'Quelle belle carotte ! Je vais en faire des rubans.':'Je la glisse dans mon carnet, entre deux pages.'):'Merci, tu as pensé à moi !';
      talk(s,'note',n.label,reply+' Amitié '+n.bond+'/'+s.affection+'.');
      sound(s,523,659,784);
    }
  }else if(mode==='invite'&&!b){
    talk(s,'finale',c.companion,'On sort les marmites ou les instruments ?','Grande tablée','Bal des fleurs');
  }else if(mode==='finale'){
    s.fin=b?'alt':'main';s.stage=3;s.status='won';sound(s,523,659,784,1047);
  }
  update(s);
}

function move(s,u,c){
  const x=u.x||0,z=-(u.y||0),length=Math.hypot(x,z);
  s.moving=length>.12;
  if(!s.moving)return;
  s.dx=x/length;s.dz=z/length;
  const speed=(c.trait==='swift'?4.8:4.3)*Math.min(1,length)/60;
  const oldX=s.x;
  s.x=Math.max(-15,Math.min(15,s.x+speed*s.dx));
  s.z=Math.max(-11,Math.min(11,s.z+speed*s.dz));
  if(Math.abs(s.x)<2.5&&s.z< -7){
    if(Math.abs(oldX)>=2.5)s.x=Math.sign(oldX)*2.5;
    else s.z=-7;
  }
  for(const n of s.nodes){
    const d=distance(s,n);
    if(d<n.r){
      s.x=n.x+(s.x-n.x)*n.r/d;
      s.z=n.z+(s.z-n.z)*n.r/d;
    }
  }
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  const a=!!u.a&&!s.prevA,b=!!u.b&&!s.prevB;
  s.prevA=!!u.a;s.prevB=!!u.b;
  if(s.dialog){
    if(a||(b&&s.dialog.b))answer(s,c,b&&!!s.dialog.b);
    return;
  }
  if(s.room){
    const use=stepRoom(s,u,a,b);
    if(use==='bench'){
      talk(s,'paint','Établi','Quelle couleur pour les tuiles de ta maison ?','Bleu du lac','Rouge coquelicot');
    }else if(use==='bed'){
      talk(s,'sleep','Lit','Tes plants seront mûrs demain matin. Tu garderas tout ton panier.','Dormir','Rester debout');
    }else if(use==='kitchen'){
      const home=s.homes[0];
      if(!home.food){
        home.food=true;s.bag.carrot++;
        talk(s,'note','Cuisine','Dans le panier de mamie, il reste une carotte pour tes voisins. Tu la prends.');
      }else talk(s,'note','Cuisine','Sur le carnet de mamie, une note au crayon. « Les jours de pluie, la récolte est double. »');
      update(s);
    }
    return;
  }
  move(s,u,c);
  const n=s.nodes.find(p=>distance(s,p)<2.4);
  s.near=n?.id||null;
  if(n&&(a||(b&&actions[action(n)][1])))interact(s,n,b&&!!actions[action(n)][1]);
}
export function hud(s){
  if(s.room)return roomHUD(s);
  const n=site(s,s.near),[a,b]=n?actions[action(n)]:['',''];
  const stat='Jour '+s.day+' · Carottes '+s.bag.carrot+' · Fleurs '+s.bag.flower;
  return {stat,hint:advice(s)[1],a:s.dialog?'':a,b:s.dialog?'':b};
}

// Le pilote rejoint le voisinage du lieu conseillé en contournant les parcelles.
function walk(s,goal){
  const queue=[{x:Math.round(s.x),z:Math.round(s.z)}],seen=new Set();
  for(const p of queue){
    if(distance(p,goal)<=2.25){
      const route=[];
      for(let q=p;q;q=q.parent)route.push({x:q.x,z:q.z});
      return route;
    }
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const q={x:p.x+dx,z:p.z+dz,parent:p},key=q.x*100+q.z;
      if(seen.has(key))continue;
      seen.add(key);
      if(Math.abs(q.x)>14||Math.abs(q.z)>10||(Math.abs(q.x)<3&&q.z<=-7))continue;
      if(s.nodes.some(n=>distance(q,n)<n.r+.5))continue;
      queue.push(q);
    }
  }
  return [];
}
let pilot;
export function solve(s,c,alternate=false){
  if(s.prevA||s.prevB)return {};
  if(s.dialog){
    const b=s.mode==='gift'?site(s,s.recipient).likes==='flower':alternate&&['paint','finale'].includes(s.mode);
    return b?{b:true}:{a:true};
  }
  const [id,,button,furniture]=advice(s),goal=site(s,id);
  if(s.room)return seekRoom(s,furniture||'exit');
  if(distance(s,goal)<2.35)return button==='b'||goal.kind==='friend'?{b:true}:{a:true};
  if(pilot?.id!==id||!pilot.route.length||distance(s,pilot.route.at(-1))>1.6)pilot={id,route:walk(s,goal)};
  const route=pilot.route;
  while(route.length&&distance(s,route.at(-1))<.1)route.pop();
  const p=route.at(-1)||goal;
  const axis=d=>Math.abs(d)<.06?0:Math.sign(d);
  return {x:axis(p.x-s.x),y:axis(s.z-p.z)};
}
