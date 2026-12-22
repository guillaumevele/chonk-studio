export {view} from './forge-view.js';

export const template={
  title:'Le cœur de bronze',place:'La fonderie des nuages',hero:'Nell',kind:'mechanic',companion:'Orso',
  color:'#34d7d3',sky:'#352954',accent:'#ffbd68',seed:397,
  story:'Le four surchauffe au-dessus de la ville. Orso en défend la porte. Dans sa poitrine de bronze, Nell reconnaît la berceuse de sa mère.',
  chapters:['Repousser les scarabées','Faire sauter les verrous','Décider du sort d’Orso'],
  ending:'Le dernier coup de Nell éteint le four. Dans le silence, elle reprend la chanson. En bas, une fenêtre s’allume, puis cent.',
  alternate:'Quatre notes sur le bronze. Orso reconnaît Nell et ferme le four de sa main. Ils chantent ensemble jusqu’au matin.'
};

const dist=(s,p)=>Math.hypot(s.x-p.x,s.z-p.z);
const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
function note(s,...tones){s.event++;s.sound=tones}
function impact(s,p,color){
  s.burst={x:p.x,z:p.z,color};s.hit=18;
}
function wave(s,c){
  const n=c.seed+7*s.wave;
  s.bugs=[-1,1].map((side,i)=>({
    x:side*(6+n%3),z:2+side*(2+n%2),hp:3,wind:0,rest:24+i*24,hurt:0,yaw:0
  }));
}
export function create(c){
  const s={time:0,tick:0,status:'playing',stage:0,fin:'',mode:'hunt',event:0,sound:[],
    x:0,z:4,yaw:Math.PI,speed:0,life:5,hurt:0,guard:0,dash:0,dx:0,dz:0,rest:0,attack:0,
    swing:1,held:false,wait:0,wave:0,bugs:[],hit:0,burst:null,locks:0,beats:0,style:'',resonance:0,
    arm:c.seed%2?1:-1,target:{x:0,z:0},clock:0,cracked:false,combo:0};
  wave(s,c);return s;
}
function damage(s,p){
  if(s.guard&&s.style==='guard'){
    restore(s);
    return;
  }
  if(s.hurt||s.guard||s.dash)return;
  s.hurt=66;impact(s,s,0xff532a);note(s,105,66);
  const k=1.1/Math.max(.1,dist(s,p));
  s.x=clamp(s.x+(s.x-p.x)*k,8.5);s.z=2+clamp(s.z-2+(s.z-p.z)*k,4);
  if(!--s.life){s.life=5;s.hurt=130;s.x=0;s.z=5}
}
function restore(s){
  s.life=Math.min(5,s.life+1);s.resonance=27;
  impact(s,s,0x68ffea);note(s,392,587);
}
function move(s,u,c){
  const x=u.x,z=-u.y,len=Math.hypot(x,z);
  if(u.b&&!s.held&&!s.rest){
    s.rest=c.trait==='agile'?32:42;
    if(len){
      s.dash=12;s.dx=x/len;s.dz=z/len;
    }else s.guard=(c.trait==='steady'?28:22)+(s.style==='guard'?9:0);
  }
  const pace=c.trait==='swift'?.132:.11;
  s.speed=len||s.dash?1:0;
  if(len)s.yaw=Math.atan2(x,z);
  s.x=clamp(s.x+(s.dash?s.dx*.29:pace*x/Math.max(1,len)),8.5);
  s.z=2+clamp(s.z-2+(s.dash?s.dz*.29:pace*z/Math.max(1,len)),4);
  if(u.a&&!s.attack&&!s.dash&&!s.guard&&s.mode!=='tune'){
    s.attack=23;s.swing*=-1;
    const p=s.stage===0?nearest(s):s.target;
    if(p&&dist(s,p)<3)s.yaw=Math.atan2(p.x-s.x,p.z-s.z);
  }
}
function nearest(s){
  return s.bugs.reduce((a,b)=>!a||dist(s,b)<dist(s,a)?b:a,null);
}
function hunt(s,c){
  for(const p of s.bugs){
    if(p.hurt)p.hurt--;
    if(p.rest)p.rest--;
    const d=dist(s,p);
    if(s.attack===20&&d<(s.style==='pulse'?4.4:2.35)){
      p.hp--;p.hurt=14;p.wind=0;p.rest=30;impact(s,p,0xffc767);note(s,180,320);
      continue;
    }
    if(p.wind){
      if(!--p.wind){if(d<1.86)damage(s,p);p.rest=58}
    }else if(!p.hurt){
      p.yaw=Math.atan2(s.x-p.x,s.z-p.z);
      if(d>1.16){
        const speed=.034+c.difficulty*.006;
        p.x+=Math.sin(p.yaw)*speed;p.z+=Math.cos(p.yaw)*speed;
      }else if(!p.rest)p.wind=46-c.difficulty*4;
    }
  }
  s.bugs=s.bugs.filter(p=>p.hp);
  if(!s.bugs.length){
    if(++s.wave===1){
      const style=c.rules?.style??'choice';
      if(style==='choice'){s.mode='style';s.speed=0;note(s,330,494);return}
      s.style=style;
    }
    if(s.wave<3){s.wait=72;return}
    s.stage=1;s.mode='locks';s.life=5;s.wait=96;note(s,196,294,392);
  }
}
function finish(s){
  s.fin=s.mode==='tune'?'alt':'main';s.mode='end';s.stage=3;s.status='won';note(s,330,440,554,660);
}
// Un poing se lève, verrouille sa cible, tombe puis reste coincé dans la dalle.
function press(s,c){
  const t=++s.clock;
  if(t===1){s.arm*=-1;s.cracked=false;s.combo=0}
  const dodge=s.style==='dodge'&&s.mode!=='tune';
  if(dodge&&t===1)s.sealed=false;
  if(t<=46){s.target.x=s.x;s.target.z=s.z}
  const d=dist(s,s.target);
  if(t===100){
    // A hit on the ground exposes a lock. Stepping out or dashing both work.
    if(dodge)s.sealed=d<2.35;
    impact(s,s.target,0xff8a37);note(s,72,48);
    if(d<2.35){
      if(s.guard&&s.mode==='tune'){
        if(s.style==='guard')restore(s);
        s.cracked=true;impact(s,s.target,0x68ffea);
        note(s,[294,370,440,587][s.beats++],880);
      }else damage(s,s.target);
    }
  }
  if(t>=102&&t<189&&!s.cracked&&!s.sealed&&s.mode!=='tune'&&s.attack===20&&d<(s.style==='pulse'?4.4:2.85)){
    s.combo++;impact(s,s.target,0x8effed);note(s,220,440);
    if(s.combo>=(c.rules?.armor??2)){
      s.cracked=true;
      if(s.stage===1)s.locks++;
      else s.beats++;
      note(s,260,390,520);
    }
  }
  if(t>=220-c.difficulty*6){
    s.clock=0;
    if(s.locks===4&&s.stage===1){
      s.stage=2;s.mode='choice';s.wait=112;s.life=5;note(s,294,370,440);
    }else if(s.beats===4)finish(s);
  }
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time=++s.tick/60;
  for(const k of ['attack','guard','dash','hurt','rest','hit','resonance'])if(s[k])s[k]--;
  if(s.wait){
    if(!--s.wait&&!s.stage)wave(s,c);
    s.speed=0;
  }else if(s.mode==='style'){
    if(!s.held&&u.a!==u.b){
      s.style=u.b?'guard':'pulse';s.mode='hunt';s.wait=72;note(s,u.b?587:220,440);
    }
  }else if(s.mode==='choice'){
    if(!s.held&&u.a!==u.b){s.mode=u.b?'tune':'break';note(s,u.b?587:147)}
  }else{
    move(s,u,c);
    if(!s.stage)hunt(s,c);else press(s,c);
  }
  s.held=u.b||((s.mode==='choice'||s.mode==='style')&&u.a);
}
export function hud(s,c){
  const tune=s.mode==='tune',choice=s.mode==='choice',t=s.clock;
  if(s.mode==='style')return {stat:'Choisis ton style',hint:'A étend la frappe · B soigne à chaque parade',a:'Onde',b:'Garde'};
  const hint=choice?'Que faire de '+c.companion+' ? A brise, B sauve':
    !s.stage?(s.style==='guard'?'B sans bouger pour te soigner en parant':s.style==='pulse'?'Maintiens A pour frapper toute la zone':'Approche des scarabées et maintiens A'):
    s.cracked?(tune?c.companion+' reprend la mélodie…':'Le métal cède. Prépare la suite.'):
    s.style==='dodge'&&!tune&&t<46?'Attends la cible, puis sors du cercle.':
    s.style==='dodge'&&!tune&&t>=46&&t<100?'Sors du cercle maintenant !':
    s.sealed?'Verrou fermé. Évite le prochain coup.':
    t>=100?(tune?'Reste dans le cercle au prochain coup':'Près du poing, maintiens A pour frapper'):
    tune?(t>=80?'Maintenant ! B sans bouger':'Reste au centre. Pare quand le cercle bleuit'):
    t>=46?'Sors du cercle avec le stick et B':'B seul pour parer, stick et B pour esquiver';
  const count=!s.stage?'Nuée '+Math.min(3,s.wave+1)+'/3':s.stage===1?'Verrous '+s.locks+'/4':
    choice?c.companion:(tune?'Notes ':'Fractures ')+s.beats+'/4';
  return {stat:'Vie '+s.life+'/5 · '+count,hint,a:choice?'Briser':tune?'':s.style==='pulse'?'Onde':'Frapper',b:choice?'Sauver':s.style==='guard'?'Garde':tune?'Parer':'Parade'};
}
export function solve(s,c,alternate=false){
  if(s.wait)return {};
  if(s.mode==='style'||s.mode==='choice')return s.held?{}:alternate?{b:true}:{a:true};
  const go=(p,r)=>dist(s,p)>r?{x:Math.sign(p.x-s.x),y:Math.sign(s.z-p.z)}:{};
  if(!s.stage)return {...go(nearest(s),s.style==='pulse'?3.75:1.55),a:true};
  if(s.mode==='tune')return {b:s.clock===86};
  if(s.style==='guard'&&s.clock===78)return {b:true};
  if(s.style!=='guard'&&s.clock===51)return {x:s.x>0?-1:1,b:true};
  if(s.clock>=100&&!s.cracked)return {...go(s.target,s.style==='pulse'?3.75:2.1),a:true};
  return {};
}
