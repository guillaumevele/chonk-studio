// A sea cave crosses the island before the lighthouse. Four paper bells hang in
// it, each holding a note of the waltz. Wake three and the whole coast lights up
// for the last act: at dusk, wish lanterns rise from the sea into your path.
const {abs,max,min,sin,sign,hypot}=Math,clamp=(v,a,b)=>max(a,min(b,v));
export const mouth=735,exit=865,roof=27.5;
export const middle=d=>-24+4.2*sin((clamp(d,mouth,exit)-mouth)*.048);
export const bells=[[757,-4,4.6],[783,3.6,10.6],[810,-3.8,10.2],[836,3.8,4.8]].map(([d,u,y],i)=>({i,d,x:middle(d)+u,y}));
// The camera follows twelve metres back: it has to pass under both arches too.
export function caveLens(s,p){
 const z=s.secret;if(!z||!(z.in||z.visits)||s.stage!==1)return;
 const d=-p.z,near=d<mouth+20?1-clamp((abs(d-mouth)-6)/12,0,1):1-clamp((abs(d-exit)-6)/12,0,1);if(near<=0)return;
 const e=near*near*(3-2*near),u=p.x-middle(d),v=clamp(u,-7,7),top=5.6+9.6*Math.sqrt(1-(v/11.9)**2);
 p.x+=(v-u)*e;if(p.y>top)p.y+=(top-p.y)*e;
}
export const freshCave=()=>({in:false,visits:0,lit:[0,0,0,0],scrape:0,night:0,bump:0,last:-1});
export const inCave=s=>!!s.secret?.in;
export const awake=s=>s.secret.lit.filter(Boolean).length;
export const kind=s=>s.secret?s.stage===2?awake(s)>2?.35:1.3:s.secret.in?.25:1:1;
// Wish lanterns. A lit coast draws them aside into an avenue.
export function lanterns(s,seed){
 if(s.stage!==2)return [];
 const lane=s.route<0?-20:19,open=awake(s)>2;
 return Array.from({length:9},(_,i)=>{
  const r=abs(sin(seed*.71+i*37.3)*917.3)%1,side=i%2?1:-1;
  return {i,d:1386+i*24,x:lane+side*(open?10.5+3*r:1.2+3.6*r)+1.1*sin(s.time*.7+i*2),y:4+(s.time*2.1+i*7.3+r*9)%27};
 });
}
export function flyCave(s,c,ring){
 const z=s.secret;if(z.scrape)z.scrape--;if(z.bump)z.bump--;
 if(s.stage===1&&s.d>mouth-46&&s.d<exit){
  const x=s.x-middle(s.d);
  if(!z.in&&s.d>=mouth&&s.d<mouth+4&&abs(x)<8.6&&s.y<15.5){z.in=true;ring(196,294,392)}
  if(z.in){
   // Wing tips stay clear of the rock.
   const X=clamp(x,-6.6,6.6),Y=clamp(s.y,2.4,13.2);
   if(X!==x||Y!==s.y){if(!z.scrape){z.scrape=26;s.speed*=.82;ring(131,98)}if(X!==x)s.vx=-.35*s.vx-3*sign(x);if(Y!==s.y)s.vy=-.35*s.vy;s.x=middle(s.d)+X;s.y=Y}
   for(const b of bells)if(!z.lit[b.i]&&abs(s.d-b.d)<1.4&&hypot(s.x-b.x,(s.y-b.y)*1.15)<6.4){z.lit[b.i]=1;z.last=s.time;ring(...[[392],[494],[587],[784]][b.i],...(awake(s)===3?[988,1175]:[]))}
  }else if(abs(x)<17&&s.y<roof){
   // Wind climbs a cliff: whoever misses the mouth is carried over the top.
   const aim=abs(x)<8.6&&s.y<15.5&&s.d<mouth;
   if(!aim){s.y+=(roof+1-s.y)*(s.d<mouth?.055:.2);if(s.vy<0)s.vy*=.6}
  }
 }
 if(z.in&&(s.d>=exit||s.stage!==1)){z.in=false;z.visits++;s.speed+=6;ring(523,659,784)}
 if(s.stage===2){
  z.night=min(1,z.night+1/190);
  for(const l of lanterns(s,c.seed))if(!z.bump&&abs(s.d-l.d)<1.6&&abs(s.x-l.x)<4.4&&abs(s.y-l.y)<3){z.bump=40;s.speed*=.72;s.vx=5*sign(s.x-l.x||1);ring(220,165)}
 }
}
export function caveHint(s,c){
 const z=s.secret,en=c.lang==='en',say=(fr,uk)=>en?uk:fr;
 if(z.in)return z.scrape?say('Écarte-toi de la roche.','Ease away from the rock.'):s.time-z.last<1.1&&z.last>=0?say('Une cloche s’éveille · ','A bell wakes · ')+awake(s)+'/4':say('Passe sous les cloches de papier.','Fly through the paper bells.');
 if(s.stage===1&&!s.route&&s.d<mouth-4&&s.d>640){const x=middle(mouth)-s.x;return abs(x)>5?x<0?say('Une grotte chante à gauche. Entre.','A cave is singing on the left. Fly in.'):say('La grotte est juste à droite.','The cave is just to the right.'):s.y>14?say('Descends vers la grotte.','Dive towards the cave.'):say('Droit dans la grotte.','Straight into the cave.')}
 if(s.stage===2&&s.d<1590){
  if(z.bump)return say('Une lanterne ! Contourne la suivante.','A lantern! Steer round the next one.');
  if(s.d<1470)return awake(s)>2?say('La côte s’allume. Suis l’allée de lanternes.','The coast lights up. Follow the lantern avenue.'):say('La nuit tombe. Zigzague entre les lanternes.','Night falls. Weave between the lanterns.');
 }
 return '';
}
export const caveRecap=(s,c)=>c.lang==='en'?s.secret.visits?'Singing cave · Bells '+awake(s)+'/4':'A cave still sings before the lighthouse':s.secret.visits?'Grotte chantante · Cloches '+awake(s)+'/4':'Une grotte chante encore avant le phare';
export function caveAim(s,seed,x,y,alternate){
 const z=s.secret;
 if(s.stage===1&&!alternate&&!s.route){
  if(z.in){const b=bells.find(b=>b.d>s.d-1);if(b){const t=clamp((b.d-s.d)/24,0,1);return [b.x+(middle(s.d)-b.x)*t*.4,b.y]}return [middle(exit),12]}
  if(s.d<mouth)return [middle(mouth),8];
 }
 if(s.stage===2)for(const l of lanterns(s,seed)){
  const gap=l.d-s.d;if(gap<-1||gap>26)continue;
  if(abs(s.x-l.x)<6.4&&abs(s.y-l.y)<4.6)return [l.x+(s.x>=l.x?8:-8),y];
 }
 return [x,y];
}
