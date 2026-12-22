import assert from 'node:assert/strict';
import {template,create,step,solve,lap,track} from './worlds/race.js';
const config={...template,id:'race',trait:'agile',difficulty:2,rules:{turbo:2,circuit:1},routes:[]};
const go={a:true,b:false,x:0,y:0};
const idle={a:false,b:false,x:0,y:0};
function grid(c=config,alt=false){
 const s=create(c);
 step(s,alt?{...idle,b:true}:go,c);
 assert.equal(s.dialog,null);
 return s;
}
function probe(){
 const state=grid();
 const opponent=state.cars[0];
 Object.assign(state,{x:0,d:40,v:30});
 Object.assign(opponent,{x:1.85,d:40,speed:30});
 const x0=opponent.x;
 step(state,{...go,x:1},config);
 const shift=Math.abs(opponent.x-x0);
 // A car wrapping across the start line occupies the same physical road.
 const seam=grid();
 Object.assign(seam,{x:0,d:lap-.45,v:30});
 Object.assign(seam.cars[0],{x:1.85,d:.3,speed:30});
 step(seam,{...go,x:1},config);
 const rails=grid();
 let bumps=0,edge=0;
 for(let i=0;i<180;i++){
  const p=rails.clash;
  step(rails,{...go,x:1},config);
  if(!p&&rails.clash)bumps++;
  edge=Math.max(edge,Math.abs(rails.x));
 }
 const trace=grid();
 const prizes=new Set();
 for(let i=0;i<1450;i++){
  const k=trace.taken;
  step(trace,{...idle,...solve(trace,config)},config);
  if(trace.taken!==k)prizes.add(trace.item||(trace.boost?'boost':'?'));
 }
 const metrics={lateralJump:shift,seamContact:seam.clash>0,bumps,edge,prizes:[...prizes]};
 console.log('probe',JSON.stringify(metrics));
 assert(shift<.35,'Opponent jumps laterally');
 assert(metrics.seamContact,'Missing collision across finish line');
 assert(Math.abs(seam.x-seam.cars[0].x)>=1.98,'Still overlapped at the lap boundary');
 assert(edge<=7.3,'Body exceeds rail line');
 assert.equal(bumps,1,'Uninterrupted wall contact repeatedly penalized');
 assert.equal(prizes.size,4,'Not all four items obtainable');
}
probe();
// The same side-by-side pass was previously reported every 19 frames.
function strategy(c,alt,action){
 const s=grid(c,alt),seen=new Set(),contacts=[];
 while(s.status==='playing'&&s.age<180){
  const h=s.hit,u=solve(s,c,alt);
  step(s,{...idle,...u,y:action?u.y:0},c);
  for(const [i,r] of s.cars.entries()){
   if(Math.abs(r.d-s.d)>6||Math.abs(r.x-s.x)>2.6)seen.delete(i);
  }
  if(s.hit!==h&&s.hit?.kind==='contact'){
   const i=s.hit.owner;
   contacts.push(i);
   assert(!seen.has(i),'Multiple impact sounds during one pass at '+s.age);
   seen.add(i);
  }
 }
 return {time:s.age,rank:s.rank,hits:contacts.length};
}
for(const [circuit,seed,difficulty,turbo] of [[1,247,1,2],[2,521,2,1],[3,733,3,3]])for(const alt of [false,true]){
 const c={...config,seed,difficulty,rules:{circuit,turbo}};
 const use=strategy(c,alt,true),hold=strategy(c,alt,false);
 console.log('strategy',seed,alt,JSON.stringify({use,hold}));
 assert(use.time<hold.time,'Never using items beats active play');
}
const tick=(s,command=go,n=1,c=config)=>{
 for(let i=0;i<n;i++)step(s,command,c);
};
const use={...go,y:1};
function mechanics(){
 // Bumper contact transfers velocity along the road, without teleporting the opponent sideways.
 const convoy=grid();
 Object.assign(convoy,{d:24,v:32});
 Object.assign(convoy.cars[0],{d:27.83,x:0,speed:5});
 tick(convoy);
 assert(convoy.v<32&&convoy.cars[0].speed>12&&Math.abs(convoy.cars[0].x)<.05);
 // Rival-to-rival contacts and wall pinning must resolve without moving the player.
 const passing=grid();
 Object.assign(passing.cars[0],{x:-7.19,d:96,speed:19});
 Object.assign(passing.cars[1],{x:-5.3,d:96,speed:19});
 tick(passing);
 assert(passing.cars[0].x>=-7.21&&passing.cars[1].x-passing.cars[0].x>=1.989);
 assert.equal(passing.clash,0);
 const s=grid();
 const b=s.boxes[0];
 s.d=b.d-.1;s.x=b.lane;s.v=25;
 tick(s,use);
 assert.equal(s.item,'boost');
 tick(s,use,3);assert.equal(s.item,'boost','Holding an action must not waste a new prize');
 tick(s);tick(s,use);
 assert(!s.item&&s.boost>1);
 const times=[];
 for(const turbo of [1,2,3]){
  const t=grid();
  t.item='boost';tick(t,use,1,{...config,rules:{turbo}});
  times.push(t.boost);
 }
 assert(times[0]<times[1]&&times[1]<times[2]);
 const full=grid();
 Object.assign(full,{d:37.9,item:'shield',v:18});
 tick(full);
 assert(full.boost>0&&full.item==='shield','New crate replaced held item');
 full.d=37.95;tick(full);
 assert.equal(full.taken,1,'Duplicate crate after a contact');
 const free=grid();
 Object.assign(free,{d:400,item:'pulse'});
 tick(free,use);tick(free,idle,104);
 assert(!free.shots.length&&!free.cars.some(r=>r.stun),'Missed shot must expire');
 const p=grid();
 Object.assign(p,{item:'pulse',v:20});
 Object.assign(p.cars[0],{d:8.2,x:0,speed:14});
 tick(p,use);assert.equal(p.shots.length,1);tick(p,go,8);
 assert(p.cars[0].stun>0&&p.cars[0].speed<11&&p.hit.kind==='pulse');
 assert(!p.shots.length);
 const trap=grid();
 Object.assign(trap,{item:'trap',v:30,x:-3,d:30});
 Object.assign(trap.cars[0],{d:18,speed:23});
 tick(trap,use);tick(trap,go,23);
 assert.equal(trap.hit?.kind,'trap');assert(trap.cars[0].stun>0);
 const testCounter=(method)=>{
  const t=grid();
  Object.assign(t,{v:26,d:180,x:-3,age:6,nextShot:0});
  Object.assign(t.cars[0],{speed:24,d:163,x:-3});
  tick(t);
  const w=t.warning;
  assert(w&&w.owner===0&&w.t-t.age>1,'Counter without readable warning');
  if(method==='block'){t.item='shield';tick(t,use)}
  for(let i=0;i<118;i++){
   tick(t,{...go,x:method==='dodge'&&t.x<2?1:t.x>-3&&method!=='dodge'?-1:0});
   if(t.warning)assert.equal(t.warning.x,w.x);
  }
  assert(!t.warning);
  if(method==='block')assert(t.hit?.kind==='shield'&&!t.stun&&!t.shield);
  else if(method==='dodge')assert(!t.stun&&t.hit?.kind!=='pulse');
  else assert(t.hit?.kind==='pulse'&&t.hit.target===-1&&t.stun>0);
 };
 for(const method of ['none','block','dodge'])testCounter(method);
 const look=grid();
 tick(look,go,64);const previous=look.d;
 tick(look,{...go,y:-1},6);
 assert(look.rear&&look.d>previous);tick(look);assert(!look.rear);
 const drift=grid();
 Object.assign(drift,{v:28,d:94});
 tick(drift,{...go,b:true,x:-1},30);assert(drift.slip);
 tick(drift);assert(drift.boost>0&&!drift.slip);
 const v=drift.v;
 tick(drift,{...idle,b:true},10);assert(drift.v<v);
 const fourth=grid();
 Object.assign(fourth,{stage:2,d:3*lap-.05,v:10});
 fourth.cars.forEach((car,i)=>{car.d=3*lap+15+10*i});
 tick(fourth);
 assert.equal(fourth.status,'lost','Missing podium must still lose');
 console.log('PASS inventory, trigger edge, no double claim, turbo levels, shot, trap, shield, dodge, warning, rear, drift, brake');
}
mechanics();

for(const [seed,circuit] of [[247,1],[521,2],[733,3]])for(const alt of [false,true]){
 const c={...config,seed,rules:{circuit}},s=grid(c,alt);
 while(s.d<38&&s.age<5)tick(s,go,1,c);
 assert(s.taken===1&&s.item==='boost','First crate must be available on the grid');
 console.log('first',seed,circuit,alt,s.x,s.item);
}
const meter={races:0,wins:0,losses:0,peakStep:0,overlap:0,warnings:0,hits:0,playerHits:0,wall:0,tiers:[0,0,0,0,0]};
const runners=process.argv.includes('--long')?[1,19,31,45,82,113,187,247,340,533,2301,2147483647]:[1,247,533];
const hazards=[],margins=[[],[],[]];
for(const circuit of [1,2,3])for(const seed of runners)for(const alt of [false,true])for(const difficulty of [1,2,3]){
 const c={...config,seed,difficulty,rules:{circuit,turbo:1+(seed+difficulty)%3}};
 const s=grid(c,alt),replay=grid(c,alt);
 const pack=[s,...s.cars];
 for(let i=0;i<10800&&s.status==='playing';i++){
  const u={...idle,...solve(s,c,alt)};
  const old=pack.map(p=>p.x),warn=s.warning,h=s.hit;
  step(s,u,c);
  step(replay,u,c);
  if(!warn&&s.warning)meter.warnings++;
  if(h!==s.hit){
   if(s.hit.owner===-1&&s.hit.target!==-1)meter.hits++;
   if(s.hit.target===-1&&s.hit.kind==='pulse')meter.playerHits++;
   if(s.hit.kind==='rail')meter.wall++;
  }
  for(const [j,p] of pack.entries()){
   assert(Number.isFinite(p.d+p.x));
   assert(Math.abs(p.x)<7.3);
   meter.peakStep=Math.max(meter.peakStep,Math.abs(p.x-old[j]));
   for(let k=0;k<j;k++){
    const q=pack[k];
    const d=p.d-q.d,delta=d-lap*Math.round(d/lap);
    if(Math.abs(delta)>8)continue;
    const contact=track(q.d+delta/2,c.seed,circuit).curve;
    const depth=(q.kart?1.50:2.07)+(p.kart?1.50:2.07)-Math.abs(delta)*(1+contact*(p.x+q.x)/2);
    const lateral=(q.kart?.97:1)+(p.kart?.97:1)-Math.abs(q.x-p.x);
    meter.overlap=Math.max(meter.overlap,Math.min(lateral,depth));
   }
  }
 }
 assert.deepEqual(replay,s);
 meter.races++;meter.tiers[s.rank-1]++;
 margins[difficulty-1].push(Math.round(s.d-Math.max(...s.cars.map(r=>r.d))));
 if(s.status==='won'&&s.fin===(alt?'alt':'main')&&s.splits.length===3)meter.wins++;
 else {meter.losses++;if(hazards.length<5)hazards.push({seed,circuit,alt,difficulty,rank:s.rank,status:s.status})}
}
console.log('grid',JSON.stringify(meter),hazards);
for(const list of margins)console.log('lead in metres min, mean, max',Math.min(...list),Math.round(list.reduce((a,b)=>a+b)/list.length),Math.max(...list));
assert(meter.peakStep<.5&&meter.overlap<.035);
assert(!meter.losses);
assert(meter.warnings>0&&meter.hits>0);
assert(meter.tiers[0]&&meter.tiers[1]&&meter.tiers[2],'The difficulty settings should change the race outcome');
const {pilot}=await import('./worlds/prove.js');
for(const [circuit,seed,difficulty,turbo] of [[1,247,1,2],[2,521,2,1],[3,733,3,3]]){
 for(const peace of [false,true]){
  const c={...config,seed,difficulty,rules:{circuit,turbo}};
  const report=await pilot(c,{peace});
  console.log('cup',seed,'ending',report.ending,'steps',report.steps,'checkpoints',report.checkpoints);
  assert(report.won&&report.restored);
 }
}
