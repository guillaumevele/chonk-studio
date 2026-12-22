// A plate on the road opens a hidden cellar beside the track. It shares the
// road's own axes, so nothing is teleported: x simply gets more room there.
// On the last lap the circuit itself joins in and rolls things across the road.
import {lap,track} from './circuits.js';
const {abs,min,max,sin,sign}=Math,dt=1/60,clamp=(n,a,b)=>max(a,min(b,n));
export const mouth=28,length=132,inner=9.9,outer=16.3,middle=(inner+outer)/2,side=-1;
// Stretches free of the arches the road already runs under.
const free={1:[196,524],2:[264,466],3:[229,486]},known=new Map();
export function route(seed,course=1){
 const key=seed+':'+course;if(known.has(key))return known.get(key);
 let best=null;
 // The straightest stretch: both mouths have to be readable at full speed.
 for(let a=free[course][0];a+length<=free[course][1];a+=2){
  let bend=0;for(let q=a-20;q<=a+length;q+=4)bend+=abs(track(q,seed,course).curve)*(q<a+mouth||q>a+length-mouth?2:1);
  if(!best||bend<best.bend)best={bend,a,b:a+length,plate:a-66};
 }
 if(known.size>31)known.clear();
 known.set(key,best);return best;
}
export const freshSecret=()=>({open:false,at:0,in:false,visits:0,near:false,last:0,balls:[],next:0});
const at=d=>((d%lap)+lap)%lap;
// How far the outer wall stands from the centre at this point of the mouth.
export const outside=(r,q)=>8.21+(outer-8.21)*clamp(min(q-r.a,r.b-q)/mouth,0,1);
export const closedIn=(r,q)=>q>r.a+mouth&&q<r.b-mouth;
export const covered=(s,c)=>!!s.secret?.in&&closedIn(route(c.seed,c.rules?.circuit),at(s.d));
// Three pillars to weave through. They start to swing on the last lap.
export const pillars=(s,r)=>[17,36,55].map((d,i)=>({d:r.a+mouth+d,u:middle+(s.stage>=2?1.9*sin(s.age*1.35+i*2.1):(i%2?-1.75:1.75)),i}));

// Returns true when the player is held by the passage instead of the guard rail.
export function ridePassage(s,c,w,ring){
 const z=s.secret,r=route(c.seed,c.rules?.circuit),q=at(s.d);
 z.near=!z.open&&q>r.plate-46&&q<r.plate+3;
 if(!z.open&&abs(q-r.plate)<1.7&&abs(s.x-side*4.6)<2.3){z.open=true;z.at=s.age;ring(392,494,587,784)}
 const u=side*s.x;
 if(!z.open||q<r.a||q>r.b){
  if(z.in){z.in=false;z.visits++;s.boost=max(s.boost,1.7);if(!s.item)s.item='shield';ring(659,784,988,1319)}
  return false;
 }
 if(closedIn(r,q)){
  // The nose of the dividing wall sends a hesitant driver to the nearest side.
  if(!z.in&&u>(inner+8.21)/2){z.in=true;ring(294,220)}
  if(!z.in)return false;
  const edge=clamp(u,inner+w,outer-w);
  if(edge!==u){s.x=side*edge;if((u-edge)*side*s.dx>0){if(abs(s.dx)>3.4&&!s.clash){s.clash=.3;s.v*=.94;ring(140)}s.dx*=-.2}}
  for(const p of pillars(s,r)){
   const gapU=side*s.x-p.u,reach=.62+w;
   if(z.last===p.i+1+z.visits*3||abs(q-p.d)>1.7||abs(gapU)>=reach)continue;
   z.last=p.i+1+z.visits*3;s.x+=side*(sign(gapU)||1)*(reach-abs(gapU));
   if(s.shield){s.shield=0;s.grace=.6;ring(622,830)}else{s.stun=max(s.stun,.5);s.v*=.55;s.clash=.4;ring(150,98)}
   s.hit={x:side*p.u,d:s.d+1,t:s.age,kind:'rail',owner:-1,target:-1};
  }
  return true;
 }
 // Mouths: a funnel on the way in, a gentle hand back to the road on the way out.
 const edge=outside(r,q)-w;
 if(u>edge){s.x=side*edge;if(side*s.dx>-2)s.dx=-side*2}
 return u>8.21-w;
}
// The ramps on both sides count as part of the shortcut for the player's hint.
export const nearPassage=(s,c)=>{if(!s.secret?.open)return false;const r=route(c.seed,c.rules?.circuit),q=at(s.d);return q>r.a-45&&q<r.b+45&&side*s.x>5.6};
export const inPassage=(s,c)=>{const z=s.secret;if(!z?.open)return false;const r=route(c.seed,c.rules?.circuit),q=at(s.d);return q>r.a&&q<r.b&&side*s.x>5.6};

// The last lap: fruit, snowballs or drums cross the road, each at its own pace.
export function rollers(seed,course=1){
 const r=route(seed,course),list=[];
 for(let q=74,i=0;q<lap-58;q+=78,i++){
  if(q>r.a-24&&q<r.b+14)continue;
  const n=abs(sin(seed*.37+i*12.9)*4387.13)%1;list.push({q,from:n>.5?1:-1,v:5.4+(n*7%1)*4.2});
 }
 return list;
}
export function rollOut(s,c,pack,ring){
 const z=s.secret;if(s.stage!==2&&!z.balls.length)return;
 const list=rollers(c.seed,c.rules?.circuit);
 while(s.stage===2&&z.next<list.length&&s.d>lap*2+list[z.next].q-64){
  const {q,from,v}=list[z.next++];z.balls.push({d:lap*2+q,x:from*9.2,v:-from*v,t:0,hit:0});ring(110,147);
 }
 for(const b of z.balls){
  b.t+=dt;if(b.hit){b.hit+=dt;continue}
  b.x+=b.v*dt;
  for(const [i,p] of pack.entries()){
   const dd=p.d-b.d-lap*Math.round((p.d-b.d)/lap);
   if(abs(dd)>2.5||abs(p.x-b.x)>2.05||p.grace>0)continue;
   b.hit=dt;p.grace=1.4;
   if(i){p.stun=.5;p.speed*=.62}
   else if(s.shield){s.shield=0;s.boost=max(s.boost,.8);ring(622,830)}
   else{s.stun=.55;s.v*=.58;s.clash=.4;ring(165,104)}
   break;
  }
 }
 if(z.balls.some(b=>abs(b.x)>9.6||b.hit>.5||b.t>5))z.balls=z.balls.filter(b=>abs(b.x)<=9.6&&b.hit<=.5&&b.t<=5);
}
export const secretPace=(s,c)=>!s.secret?0:covered(s,c)?15:inPassage(s,c)?6:0;
export function secretHint(s,c){
 const z=s.secret;if(!z)return '';
 const r=route(c.seed,c.rules?.circuit),q=at(s.d);
 if(z.near)return 'Une plaque brille à gauche. Roule dessus.';
 if(z.open&&s.age-z.at<2.2)return 'Un passage s’ouvre un peu plus loin.';
 if(z.in)return s.stage>=2?'Les piliers bougent. Attends le bon côté.':'Slalome. Le raccourci est étroit.';
 if(z.open&&q>r.a-40&&q<r.a+mouth-8)return 'Passage secret : serre à gauche.';
 if(z.balls.some(b=>!b.hit&&b.d>s.d&&b.d-s.d<48))return 'Dernier tour. Évite ce qui roule.';
 return '';
}
// The reference driver finds the plate, takes the cellar each time and dodges.
export function solveSecret(s,c,target,shy=false){
 const z=s.secret,r=route(c.seed,c.rules?.circuit),q=at(s.d);
 let line=target;
 if(!shy&&!z.open&&q>r.plate-64&&q<r.plate+1.5)line=side*4.6;
 else if(z.open&&q>r.a-44&&q<r.a+4)line=side*6.6;
 else if(z.open&&q>=r.a+4&&q<r.b-mouth){
  const ahead=pillars(s,r).find(p=>p.d>q-1.6);line=side*middle;
  if(ahead){
   const eta=max(0,(ahead.d-q)/max(12,s.v)),u=s.stage>=2?middle+1.9*sin((s.age+eta)*1.35+ahead.i*2.1):ahead.u;
   line=side*(u>middle?u-2.35:u+2.35);line=side*clamp(side*line,inner+1.15,outer-1.15);
  }
 }else if(z.open&&q>=r.b-mouth&&q<=r.b+6&&side*s.x>7)line=side*3;
 for(const b of z.balls){
  const eta=(b.d-s.d)/max(12,s.v);if(b.hit||eta<-.05||eta>1.7)continue;
  const x=b.x+b.v*eta;if(abs(line-x)<3.1)line=clamp(x>0?x-3.5:x+3.5,-5.6,5.6);
 }
 return line;
}
