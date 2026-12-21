export {view} from './race-view.js';
export const template={
 title:'La corniche des mandarines',place:'Le Grand Prix des Calanques',hero:'Jo',kind:'pilot',companion:'Mina',
 color:'#ed3c29',sky:'#77c8ef',accent:'#ffd45a',seed:247,
 story:'Le garage de Mina ferme ce soir. Pour sa dernière course, choisis son premier kart ou le coupé de son père. Trois tours pour monter sur le podium.',
 chapters:['Remonter le peloton','Prendre la corde','Viser le podium'],
 finaleTitles:['Le kart de poche','Le coupé du dimanche'],
 gear:['Gomme tendre','Plein gaz','Dernier tour'],
 ending:'Mina grimpe sur le podium avec le kart à bout de bras. Cinq enfants veulent en construire un. Le garage rouvrira mercredi, à la sortie de l’école.',
 alternate:'Le père de Mina reconnaît le bruit de son moteur avant de voir la ligne. Le garage pourra fermer. Le dimanche, ils rouleront ensemble.'
};
export const lap=720;
const {sin,cos,abs,min,max}=Math;
export function track(d,seed){
 const t=d*Math.PI*2/lap,f=seed%31*.1;
 const r=114+14*sin(3*t+f)+6*cos(5*t-f);
 const dr=42*cos(3*t+f)-30*sin(5*t-f);
 const x=r*cos(t),z=-r*sin(t),y=5+3*sin(2*t+f)+2*cos(3*t);
 const yaw=t-Math.atan2(dr,r);
 const curve=(r*r+2*dr*dr+r*(126*sin(3*t+f)+150*cos(5*t-f)))/Math.pow(r*r+dr*dr,1.5);
 return {x,z,y,yaw,curve};
}
export function create(c){
 const boxes=Array.from({length:36},(_,i)=>({d:i*60+38,lane:((c.seed+i*5+Math.floor(i/4))%3-1)*3.95}));
 return {stage:0,status:'playing',time:0,event:0,sound:[],fin:'',mode:'garage',prevA:false,prevB:false,dialog:{speaker:c.companion,text:'On part avec quoi ? Le kart vire court. Le coupé va plus vite. En piste, maintiens A pour accélérer.',a:'Kart agile',b:'Coupé sport'},
 kart:true,d:0,x:0,v:0,dx:0,turn:0,boost:0,coast:0,charge:0,age:0,rank:5,lapTime:0,splits:[],boxes,taken:0,burst:null,clash:0,slip:false,
 cars:Array.from({length:4},(_,i)=>({d:6+i*5,x:i%2?3:-3,speed:0}))};
}
const signal=(s,...tones)=>{s.event++;s.sound=tones};
export function step(s,u,c){
 if(s.status!=='playing')return;
 s.time+=1/60;
 if(s.dialog){
   const a=u.a&&!s.prevA,b=u.b&&!s.prevB;s.prevA=u.a;s.prevB=u.b;
   if(a||b){s.kart=!b;s.dialog=null;s.mode='race';signal(s,440,660,880)}
   return;
 }
 s.age+=1/60;
 s.boost=max(0,s.boost-1/60);s.clash=max(0,s.clash-1/60);
 const off=abs(s.x)>6.35,brake=u.b&&!u.a;
 s.slip=!!(u.b&&u.a&&abs(u.x)>.25&&s.v>10);
 if(s.slip)s.charge=min(1.3,s.charge+1/60);
 else if(s.charge){if(s.charge>.42){s.boost=max(s.boost,s.charge);signal(s,550,830)}s.charge=0}
 const top=(s.kart?32:36)+(c.trait==='swift'?1:0)+(s.boost?10:0);
 const wish=brake?0:u.a||u.y>.5?top*(off?.54:1):0;
 s.v+=max(-(brake?27:off?21:10)/60,min((s.kart?14:11)/60+(s.boost?.24:0),wish-s.v));
 const bend=track(s.d,c.seed).curve,side=bend*s.v*s.v*(s.slip?.13:.245);
 s.turn+=(u.x-s.turn)*(s.slip?.081:.17);
 const vx=(s.kart?11.8:10.1)*s.turn*(s.slip?1.18:1)+side;
 s.dx+=(vx*min(1,s.v/7)-s.dx)*(s.slip?.064:s.kart?.137:.103);
 s.x+=s.dx/60;
 if(abs(s.x)>7.55){s.x=Math.sign(s.x)*7.52;s.dx*=-.54;if(!s.clash){s.v*=.72;s.clash=.64;signal(s,117)}}
 const prev=s.d;s.d+=s.v/60;
 for(const b of s.boxes)if(prev<b.d&&s.d>=b.d&&abs(s.x-b.lane)<1.65){
   s.taken++;s.burst={...b,t:s.age};s.boost=[0,1.05,1.48,1.92][c.rules?.turbo??2];signal(s,396,587,784)
 }
 let rank=1;
 for(const [i,r] of s.cars.entries()){
   const target=(s.kart?24:27)+c.difficulty*1.35+i*1.37+1.6*sin(s.age*.57+i);
   r.speed+=Math.min(.19,(target-r.speed)*.05);
   r.d+=r.speed/60;
   const lane=(i%2?3.5:-3.5)+sin(r.d*.034+i)*1.48;
   r.x+=(lane-r.x)*.04;
   if(abs(r.d-s.d)<3.15&&abs(r.x-s.x)<1.86&&s.clash<=0){
     const dir=s.x>r.x?1:-1;s.dx=dir*6;r.x-=dir*1.2;s.clash=.5;
     s.v*=.91;signal(s,176,132);
   }
   if(r.d>s.d)rank++;
 }
 s.rank=rank;
 if(s.d>=(s.stage+1)*lap){
   s.splits.push(s.age-s.lapTime);s.lapTime=s.age;
   if(s.stage===2&&rank>3){s.status='lost';return}
   s.stage++;signal(s,523,659,784);
   if(s.stage===3){s.status='won';s.fin=s.kart?'main':'alt'}
 }
}
export function hud(s,c){
 const d=s.boxes.find(b=>b.d>s.d);
 const hint=s.rank>3&&s.status==='lost'?'Vise le podium. Brise les caisses pour accélérer.':
   s.clash?'Reprends la trajectoire.':abs(s.x)>6.2?'Reviens sur le bitume.':
   s.slip?'Relâche B pour repartir en accélération.':s.boost?'Turbo · '+s.taken+(s.taken===1?' caisse ouverte':' caisses ouvertes'):
   s.age<5?'Maintiens A et dirige avec le stick.':
   d&&d.d-s.d<36?(abs(d.lane-s.x)<1.5?'Garde ta ligne pour la caisse !':d.lane<s.x?'Caisse turbo à gauche':'Caisse turbo à droite'):'A + B en virage pour déraper.';
 return {hint,stat:'Tour '+min(3,s.stage+1)+'/3 · '+s.rank+'/5 · '+Math.round(s.v*3.6)+' km/h',bonus:'Tour en '+(s.splits.at(-1)||0).toFixed(1)+' s',a:'Gaz',b:'Frein'};
}
export function solve(s,c,alternate=false){
 if(s.dialog)return alternate?{b:true}:{a:true};
 const target=s.boxes.find(b=>b.d>s.d)?.lane??0;
 const err=target-s.x-s.dx*.126;
 return {a:true,x:abs(err)<.11?0:Math.sign(err)};
}
