// The pit stop before the lights. Three jobs, three different hands, one line each.
// Nothing here can lose the race: a rushed job comes back later, in the open.
const dt=1/60,quarter=Math.PI/2;
export const green=[.66,.84],quarters=6,strokes=6;
const settle=.55;

export const freshPit=()=>({job:0,time:0,rest:0,level:.12,held:false,burp:0,angle:null,turns:0,side:0,wipes:0,good:[],done:false,frost:0,loose:null,home:false});
export const pitting=s=>!!s.pit&&!s.pit.done;

function finish(p,ok){p.good.push(ok);p.rest=settle}

function pump(p,u,ring){
  if(p.burp>0){p.burp=Math.max(0,p.burp-dt);return}
  if(u.a){
    p.level+=dt*.46;p.held=true;
    if(p.level>=1){p.level=.3;p.held=false;p.burp=.5;ring(150,110)}
    return;
  }
  if(!p.held){p.level=Math.max(.12,p.level-dt*.05);return}
  p.held=false;
  if(p.level>=green[0]&&p.level<=green[1]){finish(p,true);ring(523,784)}
  else if(p.level>green[1]){p.level=.5;ring(196)}
}

function screw(p,u,ring){
  if(Math.hypot(u.x,u.y)<.4)return;
  const a=Math.atan2(u.y,u.x),before=p.angle;p.angle=a;
  if(before===null)return;
  let turn=before-a;turn-=Math.round(turn/(2*Math.PI))*2*Math.PI;
  if(Math.abs(turn)>quarter*1.55)return;
  const old=Math.floor(p.turns);
  p.turns=Math.max(0,p.turns+turn/quarter);
  if(Math.floor(p.turns+1e-6)>old)ring(330+Math.floor(p.turns)*38);
  if(p.turns>=quarters-1e-6){p.turns=quarters;finish(p,true);ring(659,988)}
}

function wipe(p,u,ring){
  const side=u.x>.4?1:u.x<-.4?-1:0;
  if(!side||side===p.side)return;
  p.side=side;p.wipes++;ring(side>0?587:494);
  if(p.wipes>=strokes){finish(p,true);ring(784,1047)}
}

// Returns true on the frame the crew lets go of the car.
export function stepPit(s,u,ring){
  const p=s.pit,skip=u.b&&!s.prevB;
  s.prevA=u.a;s.prevB=u.b;p.time+=dt;
  if(p.rest>0){
    p.rest-=dt;
    if(p.rest>0)return false;
    p.rest=0;p.job++;
    if(p.job<3)return false;
    p.done=true;p.frost=p.good[2]?0:1;
    if(p.good.every(Boolean))s.boost=1.1;
    return true;
  }
  if(skip){finish(p,false);ring(262,220);return false}
  [pump,screw,wipe][p.job](p,u,ring);
  return false;
}

// What the stop changes once the race is on.
export const pitPace=s=>s.pit?(s.pit.good[0]?1:0)-(s.pit.loose&&!s.pit.home?7:0):0;
export function ridePit(s,lap,ring){
  const p=s.pit;if(!p)return;
  if(p.frost)p.frost=Math.max(0,p.frost-dt/22);
  if(!p.good[1]&&!p.loose&&s.d>lap*1.18){
    p.loose={d:s.d+3,x:s.x,v:s.v+13,age:0,from:s.x};ring(392,294,196);return;
  }
  const w=p.loose;if(!w||p.home)return;
  w.age+=dt;w.v+=(Math.max(6,s.v*.55)-w.v)*dt*1.1;w.d+=w.v*dt;
  w.x=w.from*Math.exp(-w.age)+Math.sin(w.age*1.35)*1.5;
  const near=w.age>.7&&w.d-s.d<2.6&&Math.abs(w.x-s.x)<1.7;
  if(near||w.age>9){p.home=true;s.boost=Math.max(s.boost,near?1.2:0);if(near)ring(523,659,784);else ring(440)}
}

const last=(p,yes,no)=>p.good.at(-1)?yes:no;
const lines={
  fr:{pump:'Maintiens A. Relâche dans le vert.',burp:'Trop d’air. On recommence.',wheel:'Tourne la croix vers la droite pour serrer.',visor:'Gauche, droite : essuie la visière.',
    pumped:'Pneu parfait.',tight:'Roue serrée.',clear:'On y voit clair.',rushed:'Bon. Ça ira.',go:'Ça ira',hold:'Gonfler',loose:'Ta roue ! Rattrape-la.',jobs:['Pneu','Roue','Visière']},
  en:{pump:'Hold A. Let go in the green.',burp:'Too much air. Again.',wheel:'Turn the pad clockwise to tighten.',visor:'Left, right: wipe the visor.',
    pumped:'Perfect pressure.',tight:'Wheel tight.',clear:'Clear view.',rushed:'Fine. That will do.',go:'Good enough',hold:'Pump',loose:'Your wheel! Catch it.',jobs:['Tyre','Wheel','Visor']}
};
export function pitHud(s,en=false){
  const p=s.pit,t=lines[en?'en':'fr'],n=Math.min(p.job,2);
  const hint=p.rest>0?last(p,[t.pumped,t.tight,t.clear][n],t.rushed):p.burp>0?t.burp:[t.pump,t.wheel,t.visor][n];
  return{hint,stat:`${n+1}/3 · ${t.jobs[n]}`,bonus:'',a:n===0&&!p.rest?t.hold:'',b:p.rest?'':t.go};
}
export const pitLoose=(s,en=false)=>s.pit?.loose&&!s.pit.home?lines[en?'en':'fr'].loose:'';

// The reference hands used by the tests and the preview.
export function solvePit(s){
  const p=s.pit,still={x:0,y:0,a:false,b:false};
  if(p.rest>0||p.burp>0)return still;
  if(p.job===0)return{...still,a:p.level<(green[0]+green[1])/2};
  if(p.job===1){const a=-Math.floor(p.time*9)*quarter;return{...still,x:Math.round(Math.cos(a)),y:Math.round(Math.sin(a))}}
  return{...still,x:Math.floor(p.time*7)%2?1:-1};
}
