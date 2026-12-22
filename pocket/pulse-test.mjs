import assert from 'node:assert/strict';
import {compile} from './worlds/catalog.js';
import * as pulse from './worlds/pulse.js';
import {progress} from './worlds/progress.js';

const idle={x:0,y:0,a:false,b:false};
const config=(difficulty,volley)=>compile({mode:'library',name:'Aurores',missions:[{id:'pulse',seed:397,difficulty,rules:{volley}}]});
const c=config(2,2).games[0];
function intercept(s,count){
  for(let i=0;i<count;i++)s.hits.push({x:s.x,y:pulse.floorY+1,vx:0,vy:-.12});
  pulse.step(s,{...idle,b:true},c);
  assert.equal(s.charge,Math.min(count,3));
  assert.equal(s.health,s.maxHp);
}
for(const count of [1,2,3,4]){
  const s=pulse.create(c);
  s.inv=0;
  intercept(s,count);
  assert.equal(s.shots.length,0);
  pulse.step(s,idle,c);
  assert.equal(s.shots.filter(p=>p.prism).length,Math.min(count,3)*2+1);
  assert.equal(s.charge,0);
  assert.equal(s.flare,22);
  for(let i=0;i<45;i++)pulse.step(s,idle,c);
  assert(s.foes.some(f=>f.hp<f.maxHp)||s.foes.length<5,'Counterfire hits without pressing A');
  assert.equal(s.flare,0);
}
{
  const s=pulse.create(c);
  s.energy=1;intercept(s,1);
  pulse.step(s,{...idle,b:true},c);
  assert(s.lock&&!s.guarding&&s.flare,'Depletion releases the volley');
  for(let i=0;i<98;i++)pulse.step(s,idle,c);
  pulse.step(s,{...idle,b:true},c);
  assert(s.guarding&&s.energy>0,'Shield recovered');
}
let routes=0,restores=0,charges=0,shots=0,hits=0,elapsed=0,unshielded=0;
for(const difficulty of [1,2,3])for(const volley of [1,2,3])for(const alt of [false,true]){
  const book=config(difficulty,volley),game=book.games[0];
  const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const resume=()=>progress(book,'pulse',m=>{throw Error(m)},storage).setup(0,pulse);
  let live=resume(),s=live.state;
  const phases=new Set(),modes=new Set(),checks=new Set();
  for(let i=0;i<10800&&s.status==='playing';i++){
    const u=pulse.solve(s,game,alt);
    pulse.step(s,u,game);live.append(u);
    if(s.stage===2&&!s.choice)phases.add(s.queenPhase);
    if(s.warn)modes.add(s.warn.fan);
    if(s.flare===22)charges++;
    hits=Math.max(hits,s.hits.length);shots=Math.max(shots,s.shots.length);
    const check=s.choice?'choice':s.echo?'echo':s.charge?'charged':s.flare?'volley':s.warn?'warning':'';
    if(check&&!checks.has(check)){
      live.checkpoint();live=resume();assert(live.resumed);
      assert.deepEqual(live.state,s);s=live.state;
      checks.add(check);restores++;
    }
  }
  assert.equal(s.status,'won');assert.equal(s.fin,alt?'alt':'main');
  assert.deepEqual([...phases],[1,2,3]);
  assert.deepEqual([...modes].sort(),volley===1?[false]:volley===3?[true]:[false,true]);
  for(const key of ['choice','warning','echo','charged','volley'])assert(checks.has(key),key);
  elapsed+=s.time;routes++;
  const plain=pulse.create(game);
  for(let i=0;i<10800&&plain.status==='playing';i++){
    const input=pulse.solve(plain,game,alt);if(!plain.choice)input.b=false;
    pulse.step(plain,input,game);
  }
  assert.equal(plain.status,'won');unshielded+=plain.time;
}
console.log({routes,restores,charges,shots,hits,seconds:elapsed/routes,withoutShield:unshielded/routes});
assert(charges>0&&elapsed<unshielded);
