// Behind a boarded door in the third street: the workshop where the market's
// automata were built. Its drums teach a rhythm, its gloves hit harder. After the
// blackout the lanterns come down, on everyone: a falling lantern breaks a guard.
const {abs,hypot,max,min,sin,sign}=Math;
export const door={street:2,x:35.2,z:-3.85},den={x:33,left:27.6,right:38.4};
export const drums=[{x:29.7,z:-1.9},{x:33,z:-2.4},{x:36.3,z:-1.9}];
export const beats=7,drop=60;
export const freshDen=()=>({wall:3,visits:0,gold:false,hits:0,knock:0,which:-1,fall:[],next:80,n:0,dark:0,flash:0,fires:[]});
export const litDrum=(s,seed)=>{let last=-1,k=0;for(let i=0;i<=s.secret.hits;i++){k=(Math.floor(abs(sin(seed*.37+i*4.7))*997)%3);if(k===last)k=(k+1)%3;last=k}return k};
export const strength=s=>s.secret?.gold?1:0;
const by=(s,p,r)=>hypot(s.x-p.x,s.z-p.z)<r;
export const atDoor=s=>s.street===door.street&&s.mode!=='den'&&abs(s.x-door.x)<1.7&&s.z<-2.2;
// Called by every punch. Returns true when the fist lands on something of ours.
export function strike(s,c,power,ring){
 const z=s.secret;
 if(atDoor(s)&&z.wall>0){z.wall=max(0,z.wall-(power?3:1));z.knock=16;s.fx.push({x:door.x,z:-3.7,type:z.wall?'hit':'wood',age:0});ring(...(z.wall?[110,165]:[98,196,392,587]));return true}
 if(s.mode!=='den')return false;
 const i=drums.findIndex(p=>abs(p.x-s.x)<(power?2.6:1.75)&&abs(p.z-s.z)<1.5);
 if(i<0)return false;
 z.which=i;z.knock=16;
 if(z.gold||i!==litDrum(s,c.seed)){ring([98,123,147][i]);return true}
 z.hits++;ring([147,196,247][i],[294,392,494][i]);
 if(z.hits===beats){z.gold=true;z.flash=70;s.life=7;ring(392,523,659,1047)}
 return true;
}
export function roam(s,u,ring){
 const z=s.secret;if(z.knock)z.knock--;if(z.flash)z.flash--;
 if(s.mode==='go'&&s.street===door.street&&!z.wall&&!z.visits&&abs(s.x-door.x)<1.1&&s.z<-3.4&&(u.y||0)>0){
  s.mode='den';s.x=den.left+1.2;s.z=1.4;s.face=1;s.charge=s.queued=s.attack=0;s.keep=[s.left,s.right];[s.left,s.right]=[den.left,den.right];ring(196,247,294);return;
 }
 if(s.mode==='den'&&s.x>=den.right-.05&&(u.x||0)>0){
  z.visits++;s.mode='go';[s.left,s.right]=s.keep;delete s.keep;s.x=door.x;s.z=-2.9;s.face=1;s.charge=s.queued=0;ring(330,440,587);
 }
}
export function blackout(s,c,ring,hurt){
 const z=s.secret;
 if(s.stage<2)return;
 z.dark=s.mode==='fight'?min(1,z.dark+1/45):max(0,z.dark-1/90);
 z.fires=z.fires.filter(f=>++f.t<150);
 if(s.mode!=='fight'){z.fall=[];return}
 if(--z.next<=0){
  z.next=150-c.difficulty*16;z.n++;
  const r=abs(sin(c.seed*.13+z.n*7.7)*713.3)%1,r2=abs(sin(c.seed*.31+z.n*3.1)*413.9)%1;
  z.fall.push({x:max(s.left+.6,min(s.right-.6,s.x+(r-.5)*3)),z:max(-3.5,min(3.5,s.z+(r2-.5)*2.4)),t:0});ring(784,740);
 }
 for(const f of z.fall)if(++f.t===drop){
  z.fires.push({x:f.x,z:f.z,t:0});s.fx.push({x:f.x,z:f.z,type:'wood',age:0});ring(82,110,220);
  for(const p of s.foes)if(p.hp&&hypot(p.x-f.x,p.z-f.z)<1.75){
   if(p.big&&!p.open){p.open=83;p.wind=0;p.rest=98}
   p.hp=max(0,p.hp-2);p.hurt=18;p.wind=p.arm=0;p.v=sign(p.x-f.x||1)*.12;if(!p.hp)s.fx.push({x:p.x,z:p.z,type:'out',age:0});
  }
  if(!s.dash&&!s.hurt&&hypot(s.x-f.x,s.z-f.z)<1.4)hurt();
 }
 z.fall=z.fall.filter(f=>f.t<drop);
}
export function denHint(s,c){
 const z=s.secret,en=c.lang==='en',say=(fr,uk,a,stat)=>({hint:en?uk:fr,...(a!==undefined?{a}:{}),...(stat?{stat}:{})}),hit=en?'Punch':'Frapper';
 if(s.mode==='den'){
  if(z.gold)return say(z.flash?'Les gants d’or sont à toi. Chaque coup frappe plus fort.':'Sors à droite. La rue t’attend.',z.flash?'The golden gloves are yours. Every punch hits harder.':'Leave on the right. The street is waiting.',hit,en?'Golden gloves':'Gants d’or');
  return say('Frappe le tambour qui s’allume.','Punch the drum that lights up.',hit,(en?'Rhythm ':'Rythme ')+z.hits+'/'+beats);
 }
 if(s.street===door.street&&!z.visits){
  if(z.wall&&atDoor(s))return say('La porte craque. Frappe encore.','The door is cracking. Hit it again.',hit);
  if(s.mode==='go')return z.wall?say('De la lumière passe sous une porte clouée.','Light leaks under a boarded door.'):say('Le passage est ouvert. Monte dans la lumière.','The way is open. Walk up into the light.');
 }
 if(z.fall.some(f=>by(s,f,1.8)))return say('Une lanterne tombe ! Sors du cercle.','A lantern is falling! Leave the circle.');
 if(s.stage===2&&s.mode==='fight'&&z.n<3)return say('Panne de courant. Attire-les sous les lanternes.','Blackout. Lure them under the lanterns.');
 return null;
}
export const denRecap=(s,c)=>c.lang==='en'?s.secret.gold?'Workshop found · Golden gloves':'Light still leaks under a boarded door':s.secret.gold?'Atelier trouvé · Gants d’or':'Une porte clouée laisse encore passer la lumière';
export function solveDen(s,c,u,alternate){
 const z=s.secret,to=(x,zz)=>({x:abs(x-s.x)>.25?sign(x-s.x):0,y:abs(zz-s.z)>.25?-sign(zz-s.z):0}),tap={a:!s.charge&&!s.attack};
 if(s.mode==='den'){
  if(z.gold)return {x:1};
  const p=drums[litDrum(s,c.seed)];return abs(p.x-s.x)<1.2&&abs(p.z-s.z)<1?tap:to(p.x,p.z+.6);
 }
 if(!alternate&&s.mode==='go'&&s.street===door.street&&!z.visits){
  if(z.wall)return abs(s.x-door.x)<.8&&s.z<-2.6?tap:to(door.x,-3.1);
  return abs(s.x-door.x)>.6?to(door.x,-3.1):{y:1};
 }
 const f=z.fall.find(f=>f.t>18&&by(s,f,1.75));
 if(f&&s.mode==='fight'&&!s.retry){const side=s.x-f.x>=0?1:-1,x=(side>0?s.right-s.x:s.x-s.left)<1.2?-side:side;return {x,y:s.z>f.z?(s.z>3?1:-1):(s.z<-3?-1:1),b:f.t>drop-12&&!s.held&&!s.rest}}
 return u;
}
