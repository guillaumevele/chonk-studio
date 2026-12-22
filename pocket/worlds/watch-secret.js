// Under a grate in the middle of the quay: the gallery where tram 13 was left,
// its passengers still seated. Three fuses and a dynamo wake it. On the last wave
// the fog rolls in and that tram runs through the station, over everything on the
// rails. It rings for whoever woke it, and never hurts them.
const {abs,atan2,sin,cos,hypot,max,min,sign}=Math;
const wrap=v=>atan2(sin(v),cos(v));
export const grate={x:0,z:-2.6,r:1.35},rail=-3.4,half=1.55,length=10.4;
export const fuses=[{x:-2.02,y:1.75,z:-5.4,from:3},{x:1.13,y:1.72,z:-14.4,from:-8.3},{x:-3.7,y:1.8,z:-24.4,from:-20.7}];
export const dynamo={x:0,z:-28.2,r:3},ladder={x:2.7,z:-25.4};
export const lift=45,crank=75,toll=170,speed=.4;
export const freshUnder=()=>({visits:0,hold:0,lit:0,flare:0,spin:0,gold:false,seen:0,go:0,mist:0,run:0,swept:0});
const gap=(s,p)=>hypot(p.x-s.x,p.z-s.z),turn=(s,p)=>wrap(atan2(p.x-s.x,s.z-p.z)-s.yaw);
export const under=s=>s.mode==='under';
export const knocking=s=>!!s.secret&&!s.secret.visits&&s.stage<2;
export const onGrate=s=>knocking(s)&&!under(s)&&!!s.beacon&&gap(s,grate)<grate.r;
// The gallery, then the aisle of the tram, then the engine room.
export const room=z=>z>-8.4?1.55:z>-20.6?.4:3.2;
const period=c=>640-40*c.difficulty;
// Where the front of tram 13 is on this pass, or null when it is out of sight.
export function tramAt(s,c){
 const z=s.secret;if(!z)return null;
 if(s.stage<2||!z.run)return {front:-11,parked:true,warn:0,n:0};
 const p=period(c),n=Math.floor(z.run/p),t=z.run%p-toll;
 if(!n&&t<0)return {front:-11,parked:true,warn:t>-110?1:0,n};
 const front=-11+(n?t*speed:t<67?t*t*.003:13.4+(t-67)*speed);
 return front<-78||front>78?null:{front,parked:false,warn:t>-110&&front<13+length?1:0,n};
}
const inside=(p,t,m=0)=>abs(p.x-rail)<half+m&&p.z<t.front+m&&p.z>t.front-length-m;
// A passing tram stops a shot, exactly where it is drawn.
export function shielded(s,f,c){
 const t=s.secret&&s.stage===2?tramAt(s,c):null;if(!t||t.parked)return false;
 const dx=f.x-s.x,dz=f.z-s.z;let a=0,b=1;
 for(const [o,d,lo,hi] of [[s.x,dx,rail-half,rail+half],[s.z,dz,t.front-length,t.front]]){
  if(!d){if(o<lo||o>hi)return false;continue}
  const u=(lo-o)/d,v=(hi-o)/d;a=max(a,min(u,v));b=min(b,max(u,v));
 }
 return a<=b;
}
export const fuseInSight=s=>{
 const f=fuses[s.secret.lit];if(!f||s.z>f.from)return false;
 const d=gap(s,f);return d<8.5&&abs(turn(s,f))<atan2(.4,d)+.05;
};
// Returns true when the tick belongs to the gallery, or to the grate.
export function descend(s,u,c,ring){
 const z=s.secret;if(z.go)z.go--;if(z.flare)z.flare--;
 if(!under(s)){
  if(s.beacon&&knocking(s))z.seen++;
  if(!onGrate(s)||!u.b){z.hold=max(0,z.hold-2);return false}
  s.priorB=true;if(!(z.hold%12))ring(98+z.hold*2);
  if(++z.hold<lift)return true;
  z.back={x:grate.x,z:grate.z+.4,yaw:s.yaw,beacon:s.beacon};z.hold=0;z.go=36;z.visits=1;
  s.mode='under';s.beacon=null;s.x=0;s.z=1.2;s.yaw=0;s.aim=-1;s.combo=s.chain=0;ring(196,147,98);return true;
 }
 s.yaw=wrap(s.yaw+(u.x||0)*(u.a?.042:.056));
 const move=(u.y||0)*(c.trait==='agile'?.088:.074),nx=s.x+move*sin(s.yaw),nz=max(-25.7,min(2,s.z-move*cos(s.yaw)));
 // Walking into a narrower part slides you to its doorway first.
 const w=room(nz);
 if(abs(nx)<=w+.09){s.z=nz;s.x=max(-w,min(w,nx))}else s.x+=max(-.06,min(.06,-sign(nx)*(abs(nx)-w)));
 if(u.a&&!s.delay){
  s.delay=14;s.fire=6;const f=fuseInSight(s);ring(110,...(f?[]:[82]));
  if(f){s.hit=12;z.flare=60;z.lit++;ring([294,370,440][z.lit-1],[587,740,880][z.lit-1])}
 }
 s.priorB=!!u.b;
 if(z.lit===3&&!z.gold&&gap(s,dynamo)<dynamo.r){
  if(u.b){z.spin++;if(!(z.spin%10))ring(73+z.spin);if(z.spin>=crank){z.gold=true;z.flare=90;ring(262,392,523,784)}}
  else z.spin=max(0,z.spin-1);
 }
 s.aim=fuseInSight(s)?0:-1;
 if(z.gold&&gap(s,ladder)<.95){
  const b=z.back;delete z.back;s.mode='';z.go=36;s.x=b.x;s.z=b.z;s.yaw=b.yaw;s.beacon=b.beacon;s.aim=-1;s.health=s.maxHp;ring(330,440,659);
 }
 return true;
}
export function haunt(s,c,ring,strike){
 const z=s.secret;z.mist=s.stage===2&&!s.choice?min(1,z.mist+1/110):max(0,z.mist-1/70);
 if(s.stage<2||s.choice)return;
 z.run++;const t=tramAt(s,c),k=z.run%period(c)-toll;
 if([-100,-76,-52,-28].includes(k))ring(...(z.gold?[1047,1319]:[523,494]));
 if(k===0)ring(65,98,131);
 if(!t||t.parked)return;
 for(const f of s.foes)if(f.ran!==t.n&&inside(f,t,.35)){
  f.ran=t.n;const last=f.hp;strike(f,f.captain?5:f.hp);if(last&&!f.hp)z.swept++;
  else{f.x=rail+sign(f.x-rail||1)*(half+.8);f.stun=50;f.attack=0}
 }
 if(inside(s,t,.3)){
  const side=s.x>=rail?1:-1;s.x=rail+side*(half+.75);
  if(!z.gold&&!s.inv){s.health--;s.inv=60;s.hurt=22;s.combo=s.chain=0;ring(98,65)}
 }
}
export function underHint(s,c){
 const z=s.secret,en=c.lang==='en',say=(fr,uk,o={})=>({hint:en?uk:fr,...o}),fire=en?'Fire':'Tir';
 const way=p=>{const a=turn(s,p);return abs(a)<.35?'':a<0?(en?'Turn left. ':'À gauche. '):(en?'Turn right. ':'À droite. ')};
 if(under(s)){
  const stat=z.gold?'Tram 13':z.lit<3?(en?'Fuses ':'Fusibles ')+z.lit+'/3':(en?'Dynamo ':'Dynamo ')+Math.floor(100*z.spin/crank)+(en?'%':' %');
  const o={stat,a:fire,b:z.lit===3&&!z.gold?(en?'Crank':'Lancer'):undefined,bonus:en?'Below the quay':'Sous le quai'};
  if(z.gold)return say(z.flare?'Le tram 13 se réveille. Ses passagers aussi.':way(ladder)+'Remonte par l’échelle.',z.flare?'Tram 13 wakes up. So do its passengers.':way(ladder)+'Climb back up the ladder.',o);
  if(z.lit===3)return gap(s,dynamo)<dynamo.r?say('Maintiens B pour lancer la dynamo.','Hold B to start the dynamo.',o):say(way(dynamo)+'Avance vers la dynamo.',way(dynamo)+'Walk to the dynamo.',o);
  const f=fuses[z.lit];
  if(z.lit===2&&s.z>-20.7&&s.z<-9.5)return say('Ils attendent leur arrêt. Continue.','They are waiting for their stop. Keep going.',o);
  if(s.z>f.from)return say('Avance, le courant revient.','Walk on, the power is coming back.',o);
  return say(way(f)+'A · Tire sur le fusible qui brille.',way(f)+'A · Shoot the glowing fuse.',o);
 }
 if(s.beacon&&knocking(s)){
  if(onGrate(s))return say('Maintiens B pour soulever la grille.','Hold B to lift the grate.',{b:en?'Lift':'Soulever',stat:z.hold?Math.floor(100*z.hold/lift)+' %':undefined});
  if(z.seen<300&&!s.beacon.hold)return say(way(grate)+'Quelqu’un frappe sous la grille.',way(grate)+'Someone knocks under the grate.');
 }
 if(s.stage===2&&!s.choice){
  const t=tramAt(s,c);
  if(t?.warn&&!s.hurt)return z.gold?say('Le tram 13 arrive. Attire-les sur les rails.','Tram 13 is coming. Lure them onto the rails.'):say('La cloche ! Quitte les rails.','The bell! Get off the rails.');
  if(z.run<210&&!s.hurt)return say('La brume se lève. Vise les yeux.','The fog rolls in. Aim for the eyes.');
 }
 return null;
}
export const underRecap=(s,c)=>{
 const z=s.secret,en=c.lang==='en';
 return z.gold?(en?'Tram 13 runs again':'Le tram 13 roule de nouveau')+(z.swept?(en?' · '+z.swept+' swept away':' · '+z.swept+(z.swept>1?' balayés':' balayé')):''):en?'Someone still knocks under the grate':'Quelqu’un frappe encore sous la grille';
};
export function solveUnder(s,c,alternate){
 const z=s.secret,still={x:0,y:0,a:false,b:false};
 const face=(p,o)=>{const a=turn(s,p);return {...still,x:abs(a)<.033?0:sign(a),...o(abs(a))}};
 const walk=p=>face(p,a=>({y:a<.3?1:0}));
 if(under(s)){
  if(z.gold)return walk(ladder);
  if(z.lit===3)return gap(s,dynamo)<dynamo.r-.3?{...still,b:true}:walk(dynamo);
  const f=fuses[z.lit];
  if(s.z<=f.from&&gap(s,f)<8)return face(f,()=>({a:fuseInSight(s)}));
  return abs(s.x)>.25&&s.z>-8?walk({x:0,z:min(s.z-1,-7.6)}):walk({x:0,z:s.z-3});
 }
 if(!alternate&&s.beacon&&knocking(s)&&!s.choice)return gap(s,grate)<1?{...still,b:true}:walk(grate);
 if(s.stage===2&&!z.gold&&!s.choice){
  const t=tramAt(s,c);if(t?.warn&&abs(s.x-rail)<half+.9){const side=s.x>=rail?1:-1;return face({x:s.x+side*3,z:s.z},a=>({y:a<.7?1:0}))}
 }
 return null;
}
