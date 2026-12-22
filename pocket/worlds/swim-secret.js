// A brass wheel on the sea bed opens the hold of a lost night ferry. Inside, a
// bell. Ring it and the whale who sank asleep beside it comes back at dusk to
// carry the last stretch. The dive never depends on any of it.
const {abs,hypot,max,min,sin,sign}=Math,clamp=(v,a,b)=>max(a,min(b,v));
export const hatch={x:46.5,y:-5.45},breach=56.6,bell={x:58.3,y:-14.7},pocket={x:43.9,y:-10.6},chest={x:51.8,y:-9.4,arm:3.5};
export const freshDive=()=>({open:false,rung:false,hold:0,visits:0,zap:0,whale:0,night:0,shake:0});
export const below=s=>!!s.secret&&s.y<-5.6;
const by=(s,p,r=1.5)=>hypot(s.x-p.x,s.y-p.y)<r;
export const swing=t=>.78*sin(t*1.45);
export const chestAt=t=>({x:chest.x+chest.arm*sin(swing(t)),y:chest.y-chest.arm*Math.cos(swing(t))});
// Three lanterns of jelly rise and sink across the last stretch, once it is dark.
export const jellies=(s,t=s.time)=>s.stage<2?[]:[83.4,97.6,110.4].map((x,i)=>({x:x+.7*sin(t*.5+i*2),y:3.5*sin(t*(.86+.12*i)+i*2.2+s.reefs[i].y*3)}));
const spaces=(s,limit)=>[[0,limit,-5.45,5.45],
 ...(s.secret.open?[[45,48,-10.4,-5.45],[42,60.4,-17.3,-9.7]]:[]),
 ...(s.secret.rung?[[55.1,58.1,-10.4,-5.45]]:[])];
// Slide along the walls of whichever room the diver is in.
export function confine(s,x,y,limit){
 let best=null;
 for(const [a,b,lo,hi] of spaces(s,limit)){
  if(s.x<a-.01||s.x>b+.01||s.y<lo-.01||s.y>hi+.01)continue;
  const p=[clamp(x,a,b),clamp(y,lo,hi)],d=hypot(p[0]-x,p[1]-y);
  if(!best||d<best.d)best={p,d};
 }
 if(best)[s.x,s.y]=best.p;else{s.x=clamp(x,0,limit);s.y=clamp(y,-5.45,5.45)}
}
// Both levers ask for the same gesture as the nets: come close, hold B.
export function work(s,u,ring){
 const z=s.secret;if(z.shake)z.shake--;if(z.zap)z.zap--;
 const job=!z.open&&by(s,hatch)?'open':z.open&&!z.rung&&by(s,bell,1.9)?'rung':'';
 if(!job||!u.b){z.hold=0;return false}
 s.vx=s.vy=0;
 if(++z.hold<36)return true;
 z.hold=0;z[job]=true;z.shake=80;
 if(job==='rung'){s.air=100;z.visits++;ring(196,294,392,587)}else ring(247,330,494);
 return true;
}
export const pull=s=>s.secret.rung&&s.stage===2&&s.secret.whale>s.x-8?2.6:0;
export const thrift=s=>s.secret.rung?.72:1;
export function haunt(s,ring){
 const z=s.secret;
 if(below(s)){
  if(by(s,pocket,1.8)){if(s.air<90)ring(440,660);s.air=100}
  const c=chestAt(s.time),dx=s.x-c.x,dy=s.y-c.y,d=hypot(dx,dy);
  if(d<1.65){confine(s,s.x+dx/(d||1)*(1.65-d),s.y+dy/(d||1)*(1.65-d),126);if(!z.zap){z.zap=40;s.vx=3.4*sign(dx||1);s.vy=2*sign(dy||-1);ring(131,98)}}
 }
 if(s.stage<2)return;
 z.night=min(1,z.night+1/150);
 if(z.rung){if(!z.whale){z.whale=s.x-17;ring(98,147,220)}z.whale+=clamp(s.x+1.5-z.whale,0,.15)}
 for(const j of jellies(s))if(!z.zap&&hypot(s.x-j.x,s.y-j.y)<1.55){
  z.zap=55;s.air=max(6,s.air-16);s.vx=-4.5*sign(j.x-s.x||1);s.vy=4*sign(s.y-j.y||1);ring(233,175);
 }
}
export function diveHint(s,c){
 const z=s.secret,en=c.lang==='en',say=(fr,uk,b,stat)=>({hint:en?uk:fr,...(b!==undefined?{b}:{}),...(stat?{stat}:{})});
 const turn=en?'Turn':'Tourner',toll=en?'Ring':'Sonner',rate=n=>Math.floor(100*n/36)+' %';
 if(z.hold)return z.open?say('Garde B. La cloche se réveille.','Hold B. The bell is waking.',toll,rate(z.hold)):say('Garde B. La trappe cède.','Hold B. The hatch is giving way.',turn,rate(z.hold));
 if(!z.open&&s.stage===0&&abs(s.x-hatch.x)<7&&s.x>42)return by(s,hatch)?say('Maintiens B pour tourner le volant.','Hold B to turn the wheel.',turn):say('Une lueur monte du sable. Descends voir.','Light rises from the sand. Swim down.');
 if(z.open&&!z.rung&&s.y>-5.6&&abs(s.x-hatch.x)<6)return say('L’épave est ouverte. Descends.','The wreck is open. Swim down.');
 if(below(s)&&!z.rung){
  if(by(s,bell,1.9))return say('Maintiens B pour sonner la cloche.','Hold B to ring the bell.',toll);
  if(s.air<34)return say('Une poche d’air luit en haut à gauche.','An air pocket glows at the top left.');
  return s.x<54?say('Passe sous la caisse qui se balance.','Slip under the swinging crate.',''):say('La cloche brille au fond, à droite.','The bell shines at the far right.','');
 }
 if(below(s))return say('La coque s’est ouverte. Remonte par la brèche.','The hull has split. Rise through the breach.','');
 if(s.stage===2){
  if(z.zap&&!below(s))return say('Les méduses piquent. Laisse-les passer.','Jellies sting. Let them drift by.');
  if(jellies(s).some(j=>j.x>s.x&&j.x-s.x<6))return say('Une méduse monte et descend. Choisis ton moment.','A jelly rises and falls. Pick your moment.');
  if(pull(s)&&s.x<106)return say('La baleine a entendu. Nage dans son sillage.','The whale heard you. Swim in her wake.');
 }
 return null;
}
export const diveRecap=(s,c)=>s.secret.rung?(c.lang==='en'?'Wreck found · Bell rung':'Épave trouvée · Cloche sonnée'):(c.lang==='en'?'A light still glows under the sand':'Une lueur dort encore sous le sable');
export function solveDive(s,u,alternate){
 const z=s.secret,to=(x,y,r=.3)=>({x:abs(x-s.x-s.vx*.12)<r?0:sign(x-s.x-s.vx*.12),y:abs(y-s.y-s.vy*.12)<r?0:sign(y-s.y-s.vy*.12)});
 if(!alternate&&s.stage===0&&s.x>42.4&&(!z.rung||below(s))){
  if(!z.open)return by(s,hatch,1.3)?{b:true}:to(hatch.x,-5.2);
  if(!z.rung){
   if(s.y>-10.6&&s.x<50)return abs(s.x-hatch.x)<1.1?to(hatch.x,-13):to(hatch.x,s.y>-5.5?-5:s.y);
   if(by(s,bell,1.6))return {b:true};
   return s.x<55?(s.y>-15.4?to(s.x,-16.4):to(57,-16.4)):to(bell.x,bell.y);
  }
  return abs(s.x-breach)<1?to(breach,-3):to(breach,-13);
 }
 if(s.stage===2){
  const near=jellies(s,s.time+.35).find(j=>j.x>s.x-.6&&j.x-s.x<4.6&&abs(j.y-s.y)<2.6);
  if(near)return {...u,x:near.x-s.x<2.7?-1:0,a:false};
 }
 return u;
}
