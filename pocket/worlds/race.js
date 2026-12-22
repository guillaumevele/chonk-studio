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
import {lap,track} from './circuits.js';
import {freshSnow,traction,compactSnow} from './snow.js';
import {freshPit,pitting,stepPit,pitPace,ridePit,pitHud,pitLoose,solvePit} from './pit.js';
import {freshSecret,ridePassage,inPassage,nearPassage,covered,rollOut,secretPace,secretHint,solveSecret} from './race-secret.js';
export {lap,track};
const {sin,abs,min,max,sign}=Math;
const dt=1/60,clamp=(n,a,b)=>max(a,min(b,n)),decay=v=>max(0,v-dt);
const gap=(d,origin)=>d-origin-lap*Math.round((d-origin)/lap);
const signal=(s,...tones)=>{s.event++;s.sound=tones};
const decks=[['boost','pulse','shield','trap'],['pulse','boost','trap','shield'],['shield','pulse','trap','boost'],['trap','shield','boost','pulse']];
const effects={
 boost:'Turbo · Accélère en ligne droite.',
 pulse:'Tir · Vise un rival devant toi.',
 shield:'Bouclier · Bloque un tir et accélère.',
 trap:'Piège · Ralentis ton poursuivant.'
};
const hit=(s,car,kind,owner,target)=>{s.hit={x:car.x,d:car.d,t:s.age,kind,owner,target}};
export function create(c){
 const course=c.rules?.circuit??1;
 const boxes=Array.from({length:36},(_,i)=>{
   const row=i>>2,deck=decks[row?(c.seed+row+course)%4:0];
   const lane=i===0?0:((c.seed+i*5+row+course-1)%3-1)*3.95;
   return {d:i*60+38,lane,kind:deck[i%4]};
 });
 return {stage:0,status:'playing',time:0,event:0,sound:[],fin:'',mode:'garage',prevA:false,prevB:false,
   dialog:{speaker:c.companion,text:'Trois tours pour le podium. Garde A pour accélérer. A et le stick vers le haut activent ta caisse. En bas, regarde derrière.',a:'Kart agile',b:'Coupé sport'},
   kart:true,d:0,x:0,v:0,dx:0,turn:0,boost:0,charge:0,age:0,rank:5,lapTime:0,splits:[],boxes,taken:0,burst:null,clash:0,slip:false,
   item:'',trigger:false,rear:false,shield:0,stun:0,grace:0,rail:0,hit:null,shots:[],warning:null,nextShot:5,
   ...(course===2&&c.rules?.snow==='tracks'?{snow:freshSnow()}:{}),
  ...(c.rules?.pit==='crew'?{pit:freshPit()}:{}),
  ...(c.rules?.secret==='on'?{secret:freshSecret()}:{}),
   cars:Array.from({length:4},(_,i)=>({d:6+i*5,x:i%2?3:-3,speed:0,dx:0,stun:0,grace:0,touch:false,kart:i%2===1}))};
}
function activate(s,c){
 const kind=s.item;
 s.item='';
 if(kind==='boost'){
   s.boost=max(s.boost,[0,1.05,1.48,1.92][c.rules?.turbo??2]);
   signal(s,396,587,784);
 }else if(kind==='shield'){
   s.shield=4;s.stun=0;signal(s,440,554,659);
 }else{
   const pulse=kind==='pulse';
   s.shots.push({kind,owner:-1,d:s.d+(pulse?2.45:-2.45),x:s.x,life:pulse?1.7:5});
   signal(s,...(pulse?[660,392]:[294,220]));
 }
}
// One rival at a time aims at the player's current lane. Once shown it never follows a dodge.
function counter(s,c){
 if(s.warning){
   const {owner,x,t}=s.warning,r=s.cars[owner],distance=gap(s.d,r.d);
   if(distance<4||distance>51||r.stun){s.warning=null;s.nextShot=s.age+2}
   else if(s.age>=t){
     s.shots.push({kind:'pulse',owner,d:r.d+2.35,x:r.x,aim:x,life:1.55});
     s.warning=null;s.nextShot=s.age+11-c.difficulty;
     signal(s,392,262);
   }
 }else if(s.age>=s.nextShot){
   const owner=s.cars.findIndex(r=>!r.stun&&gap(s.d,r.d)>7&&gap(s.d,r.d)<32&&abs(s.x-r.x)<3);
   if(owner>=0){
     s.warning={owner,x:s.x,t:s.age+1.25};
     signal(s,311,392);
   }
 }
}
function weapons(s,pack){
 for(const shot of s.shots){
   shot.life-=dt;
   if(shot.kind==='pulse'){
     shot.d+=65*dt;
     if(shot.owner>=0)shot.x+=clamp(shot.aim-shot.x,-.44,.44);
   }
   for(const [i,p] of pack.entries()){
     if(i-1===shot.owner||abs(gap(p.d,shot.d))>(p.kart?1.8:2.38)||abs(p.x-shot.x)>1.29)continue;
     shot.life=0;
     if(p.grace>0)break;
     if(i===0&&s.shield){
       s.shield=0;s.grace=.75;s.boost=max(s.boost,.9);
       hit(s,p,'shield',shot.owner,-1);signal(s,622,830);
     }else{
       p.stun=shot.kind==='trap'?.88:.67;
       p.grace=1.65;
       if(i===0)s.v*=.62;else p.speed*=.54;
       hit(s,p,shot.kind,shot.owner,i-1);
       if(i===0)signal(s,185,117);
       else if(shot.owner===-1){s.boost=max(s.boost,.42);signal(s,554,740)}
     }
     break;
   }
 }
 if(s.shots.some(p=>p.life<=0))s.shots=s.shots.filter(p=>p.life>0);
}
// Half extents of the bumpers and wheels in motors.js, including the player's steering yaw.
const width=p=>(p.kart?.98:1.01)+(p.turn?abs(p.turn)*(p.kart?.22:.32):0);
const length=p=>p.kart?1.51:2.08;
const limit=p=>8.21-width(p);
function rail(s){
 const edge=limit(s);
 if(abs(s.x)<edge-.24)s.rail=0;
 if(abs(s.x)<=edge)return;
 const side=sign(s.x),normal=max(0,s.dx*side);
 s.x=edge*side;
 s.dx-=side*normal*(s.rail?1:1.24);
 if(!s.rail&&normal>.6){
   s.v*=1-min(.18,.016*normal);
   s.clash=.42;hit(s,s,'rail',-1,-1);signal(s,117);
 }
 s.rail=side;
}
function contact(s,c,pack){
 // The shortest distance wraps at the start line, but rankings use unwrapped distances.
 // Resolve the least penetration first. A rail transfers the balance to the other car.
 for(let pass=0;pass<5;pass++){
   let active=false;
   for(let i=0;i<pack.length;i++)for(let j=i+1;j<pack.length;j++){
     const a=pack[i],b=pack[j],dd=gap(b.d,a.d);
     if(abs(dd)>8)continue;
     const dx=b.x-a.x,side=width(a)+width(b)-abs(dx);
     if(side<=.00001)continue;
     const bend=track(a.d+dd/2,c.seed,c.rules?.circuit).curve;
     const scale=max(.55,1+bend*(a.x+b.x)*.5);
     const along=(length(a)+length(b))/scale-abs(dd);
     if(along<=.00001)continue;
     active=true;
     let impact;
     if(side<along*scale){
       const dir=sign(dx)||1;
       const moveA=min(side,limit(a)+dir*a.x),moveB=min(side,limit(b)-dir*b.x);
       const left=clamp(side/2,side-moveB,moveA);
       a.x-=dir*left;b.x+=dir*(side-left);
       impact=max(0,(a.dx-b.dx)*dir);
       const impulse=impact*(i===0&&b.touch?.5:.61);
       a.dx-=dir*impulse;b.dx+=dir*impulse;
     }else{
       const dir=sign(dd)||1;
       a.d-=dir*along*.5;b.d+=dir*along*.5;
       const speed=i?a.speed:s.v;
       impact=max(0,(speed-b.speed)*dir);
       const impulse=impact*(i===0&&b.touch?.5:.54);
       if(i)a.speed=max(0,speed-dir*impulse);else s.v=max(0,speed-dir*impulse);
       b.speed=max(0,b.speed+dir*impulse);
     }
     if(i===0&&!b.touch){
       b.touch=true;
       if(impact>.6&&!s.clash){
         s.clash=.31;hit(s,s,'contact',j-1,-1);signal(s,176,132);
       }
     }
   }
   if(!active)return;
 }
}
function rivals(s,c){
 for(const [i,r] of s.cars.entries()){
   r.stun=decay(r.stun);r.grace=decay(r.grace);
   // The lead pair can outrun a stock kart on harder settings. Their pace
   // comes from the course, never from rubber-banding to the player's lead.
   const base=[25,27,29,30.65][i]+(s.kart?0:3.85);
   const bend=abs(track(r.d+11,c.seed,c.rules?.circuit).curve);
   const target=base+c.difficulty*(i<2?1:2.05)+1.85*sin(s.age*.57+i)-min(2.6,bend*42);
   const surface=s.snow&&traction(s.snow,r,c.seed);
   const desired=(r.stun?target*.6:target)*(surface?.pace??1);
   r.speed+=clamp((desired-r.speed)*.05,-.36,.19);
   const home=(i%2?3.5:-3.5)+sin(r.d*.034+i)*1.48;
   let line=home;
   const distance=gap(s.d,r.d);
   // Hysteresis: a single bump lasts until the pair clears a real gap.
   // While rubbing, steer out into an open lane instead of grinding indefinitely.
   if(abs(distance)>6.2||abs(r.x-s.x)>4.1)r.touch=false;
   if(r.touch){
     const side=abs(s.x)>4?(s.x>0?-1:1):sign(r.x-s.x)||sign(home);
     line=s.x+side*3.4;
   }else if(distance>2&&distance<18&&abs(home-s.x)<2.35){
     line=s.x+(s.x>0?-2.65:2.65);
   }
   const steer=clamp((line-r.x)*2.1,-5.7,5.7);
   r.dx+=(steer-r.dx)*.075*(surface?.grip??1);
   r.x=clamp(r.x+r.dx*dt,-limit(r),limit(r));
   r.d+=r.speed*dt;
 }
}
export function step(s,u,c){
 if(s.status!=='playing')return;
 s.time+=dt;
 if(s.dialog){
   const a=u.a&&!s.prevA,b=u.b&&!s.prevB;s.prevA=u.a;s.prevB=u.b;
   if(a||b){s.kart=!b;s.dialog=null;s.mode='race';signal(s,440,660,880)}
   return;
 }
 if(pitting(s)){
  if(stepPit(s,u,(...tones)=>signal(s,...tones)))signal(s,440,660,880);
  return;
 }
 s.age+=dt;
 s.rear=u.y<-.6;
 s.boost=decay(s.boost);s.clash=decay(s.clash);s.shield=decay(s.shield);s.stun=decay(s.stun);s.grace=decay(s.grace);
 const trigger=!!u.a&&u.y>.6;
 if(trigger&&!s.trigger&&s.item)activate(s,c);
 s.trigger=trigger;
 const off=abs(s.x)>6.35&&!inPassage(s,c),brake=u.b&&!u.a;
 s.slip=!!(u.b&&u.a&&abs(u.x)>.25&&s.v>10);
 const surface=s.snow&&traction(s.snow,s,c.seed);
 if(s.slip)s.charge=min(1.3,s.charge+dt*(surface?.charge??1));
 else if(s.charge){if(s.charge>.42){s.boost=max(s.boost,s.charge);signal(s,550,830)}s.charge=0}
 const top=(s.kart?32:36)+(c.trait==='swift'?1:0)+(s.boost?10:0)+pitPace(s)+secretPace(s,c);
 const wish=brake?0:u.a||u.y>.5?top*(surface?.pace??1)*(off?.54:1)*(s.stun?.62:1):0;
 s.v+=clamp(wish-s.v,-(brake?27:off?21:10)*dt,(s.kart?14:11)*dt+(s.boost?.24:0));
 // Let the player learn the accelerator and the first pickup on a stable grid.
 // Lateral cornering load builds progressively after the last starting marker.
 const bend=track(s.d,c.seed,c.rules?.circuit).curve;
 const side=bend*s.v*s.v*(s.slip?.13:.245)*clamp((s.d-38)/20,0,1)*(covered(s,c)?.4:1);
 s.turn+=(u.x-s.turn)*(s.slip?.081:.17);
 const vx=(s.kart?11.8:10.1)*s.turn*(s.slip?1.18:1)+side;
 s.dx+=(vx*min(1,s.v/7)-s.dx)*(s.slip?.064:s.kart?.137:.103)*(surface?.grip??1);
 s.x+=s.dx*dt;
 if(!s.secret||!ridePassage(s,c,width(s),(...tones)=>signal(s,...tones)))rail(s);
 const prev=s.d;s.d+=s.v*dt;
 ridePit(s,lap,(...tones)=>signal(s,...tones));
 rivals(s,c);
 const pack=[s,...s.cars];
 contact(s,c,pack);
 if(s.secret)rollOut(s,c,pack,(...tones)=>signal(s,...tones));
 if(s.snow)compactSnow(s.snow,s.secret&&covered(s,c)?s.cars:pack);
 for(const b of s.boxes)if(!b.open&&prev<b.d&&s.d>=b.d&&abs(s.x-b.lane)<1.65){
   b.open=true;s.taken++;s.burst={...b,t:s.age};
   if(!s.item)s.item=b.kind;else s.boost=max(s.boost,.085);
   signal(s,396,587);
 }
 counter(s,c);weapons(s,pack);
 s.rank=1+s.cars.filter(r=>r.d>s.d).length;
 if(s.d>=(s.stage+1)*lap){
   s.splits.push(s.age-s.lapTime);s.lapTime=s.age;
   if(s.stage===2&&s.rank>3){s.status='lost';return}
   s.stage++;signal(s,523,659,784);
   if(s.stage===3){s.status='won';s.fin=s.kart?'main':'alt'}
 }
}
export function hud(s,c){
 if(pitting(s))return pitHud(s);
 const b=s.boxes.find(b=>!b.open&&b.d>s.d);
 const hint=s.status==='lost'?'Vise le podium. Garde un turbo pour la fin.':pitLoose(s)?pitLoose(s):
   s.rear?'Vue arrière · relâche pour revenir.':
   secretHint(s,c)||(s.stun?'Impact ! Garde ta trajectoire.':
   s.clash?'Reprends la trajectoire.':abs(s.x)>6.2&&!nearPassage(s,c)?'Reviens sur le bitume.':
   s.slip?'Relâche B pour repartir en accélération.':
   s.shield?'Bouclier actif · '+s.shield.toFixed(1)+' s':
   s.item?effects[s.item]:
   s.age<3?'Maintiens A et dirige avec le stick.':
   b&&b.d-s.d<30?(abs(b.lane-s.x)<1.5?'Garde ta ligne !':b.lane<s.x?'Caisse à gauche':'Caisse à droite'):
   s.boost?'Turbo actif':s.stage?'Garde le doigt sur Vue arrière.':'A + B en virage pour déraper.');
 return {hint,stat:'Tour '+min(3,s.stage+1)+'/3 · '+s.rank+'/5 · '+Math.round(s.v*3.6)+' km/h',bonus:'Tour en '+(s.splits.at(-1)||0).toFixed(1)+' s',a:'Gaz',b:'Frein'};
}
export function solve(s,c,alternate=false){
 if(s.dialog)return alternate?{b:true}:{a:true};
 if(pitting(s))return solvePit(s);
 const target=s.boxes.find(b=>b.d>s.d)?.lane??0;
 const line=s.secret&&!alternate&&s.kart?solveSecret(s,c,target):s.secret?solveSecret({...s,secret:{...s.secret,open:false}},c,target,true):target;
 const err=line-s.x-s.dx*.126;
 return {a:true,x:abs(err)<.11?0:sign(err),y:s.item&&!s.trigger?1:0};
}
