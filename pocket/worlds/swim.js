export {view} from './swim-view.js';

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
 return {time:0,status:'playing',stage:0,fin:'',event:0,sound:[],x:0,y:0,vx:0,vy:0,face:1,
  reefs,nets:[{x:61,y:2*side},{x:69,y:-2*side}],cut:0,air:100,anchor:0,notice:0,misses:0};
}
function signal(s,...notes){s.event++;s.sound=notes}
const near=(s,n)=>hypot(s.x-n.x,s.y-n.y)<2.05;
export function step(s,u,c){
 if(s.status!=='playing')return;
 s.time+=1/60;
 if(s.notice)s.notice--;
 const net=s.nets[s.stage];
 if(net&&u.b&&near(s,net)){
  s.vx=s.vy=0;
  if(++s.cut===54){
   s.cut=0;s.stage++;s.air=100;s.anchor=net.x;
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
 s.vx+=(u.x*thrust-s.vx)*drag;
 s.vy+=(u.y*thrust+tide*(c.trait==='steady'?.5:1)-s.vy)*drag;
 if(u.x)s.face=sign(u.x);
 s.x=clamp(s.x+s.vx/60,0,net?net.x+1.35:126);
 s.y=clamp(s.y+s.vy/60,-5.45,5.45);
 for(const reef of s.reefs){
  const dx=s.x-reef.x,dy=s.y-reef.y;
  if(abs(dx)<3.3&&abs(dy)<reef.r){
   if(3.3-abs(dx)<reef.r-abs(dy)){
    s.x=reef.x+sign(dx)*3.3;s.vx=0;
   }else{s.y=reef.y+sign(dy)*reef.r;s.vy=0}
  }
 }
 const vent=vents.find(x=>hypot(s.x-x,s.y)<1.9);
 if(vent!==undefined){
  if(s.air<90)signal(s,440,660);
  s.air=100;s.anchor=vent;
 }else{
  s.air-=((boost?1.55:1)*(5+c.difficulty*.7))/60;
  if(s.air<=0){
   s.x=s.anchor;s.y=s.nets.find(n=>n.x===s.anchor)?.y??0;s.air=100;
   s.vx=s.vy=0;s.notice=105;s.misses++;signal(s,294,220);
   return;
  }
 }
 if(!net&&s.x>=124&&abs(s.y)>=2.3){
  s.stage=3;s.status='won';s.fin=s.y>0?'main':'alt';signal(s,330,494,659,988);
 }
}
export function hud(s,c){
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
  hint:s.notice?'Souffle retrouvé. Repars vers la droite.':hint,a:'Palmer',b:net?'Couper':''};
}
export function solve(s,c,alternate=false){
 const net=s.nets[s.stage];
 if(net&&near(s,net))return {b:true};
 const reef=s.reefs.find(r=>s.x>=r.x-9&&s.x<r.x+4);
 const lane=alternate?-4.3:4.3;
 const y=net&&s.x>net.x-8?net.y:reef?lane:s.x>111?lane:0;
 const steer=y-s.y-s.vy*.14;
 return {x:net&&s.x>=net.x?0:1,y:abs(steer)<.22?0:sign(steer),a:true};
}
