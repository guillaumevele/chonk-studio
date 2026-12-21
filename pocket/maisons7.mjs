import * as sim from './worlds/escale.js';
import {compile} from './worlds/catalog.js';
import {progress} from './worlds/progress.js';
import {seekRoom} from './worlds/room.js';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const book=compile(JSON.parse(read('roman-long.json'))),c=book.games[0];
assert.equal(c.id,'escale');
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const game=sim.create(c),p=game.locals[0];
console.log(c.seed,p.bx,p.bz);
const control=u=>({x:0,y:0,a:false,b:false,...u});
// Approach the narrow gap between the porch and a resident from a valid position.
const wall={x:p.bx,z:p.bz};
Object.assign(game,{x:p.x-1.04,z:p.bz+2.9});
assert(d(game,p)>1.26&&d(game,wall)>2.7);
for(let f=0;f<40;f++){
 sim.step(game,control({x:1,y:.3}),c);
 assert(d(game,p)>=1.26-1e-8,'Chevauchement sur le perron '+d(game,p));
 assert(d(game,wall)>=2.7-1e-8);
}
const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
const setup=()=>progress(book,'VII',e=>{throw Error(e)},storage).setup(0,sim);
let run=setup(),s=run.state,contact=false,inputs=[];
function frame(cmd={}){
 const u=control(cmd),before=s.locals.map(p=>({...p}));
 run.append(u);sim.step(s,u,run.c);inputs.push(u);
 for(const [i,p] of s.locals.entries()){
  assert(d(p,before[i])<=.03400001,'Téléportation');
  if(p.shelter>.01)assert(d(s,p)>=1.26-1e-8,'Contact '+d(s,p));
  if(d(s,p)<=1.261)contact=true;
 }
}
const tap=u=>{frame();frame(u);frame()};
for(let i=0;i<320&&!(s.door===0&&s.neighbor===0);i++)frame({x:1});
console.log(s.x,s.z,s.door,s.neighbor);
assert.equal(s.door,0);assert.equal(s.neighbor,0);
assert.deepEqual([sim.hud(s,c).a,sim.hud(s,c).b],['Entrer','Parler']);
tap({b:true});assert(s.smallTalk);assert(!s.detour);tap({a:true});
const outdoors=[s.x,s.z];
tap({a:true});assert(s.room);
const visit=id=>{
 for(let j=0;j<320&&s.room?.near!==id;j++)frame(seekRoom(s,id));
 assert.equal(s.room.near,id);tap({a:true});
};
for(const id of ['kitchen','bench','bed']){
 visit(id);assert(s.smallTalk);tap({a:true});
 run.checkpoint();const next=setup();assert(next.resumed);assert.deepEqual(next.state,s);run=next;s=next.state;
}
assert.deepEqual(s.homes[0],{food:true,decor:true,rest:true});
visit('exit');assert(!s.room);assert.deepEqual([s.x,s.z],outdoors);
tap({a:true});assert(s.room);tap({b:true});assert(!s.room);assert.deepEqual([s.x,s.z],outdoors);
if(process.argv[2])write(process.argv[2],JSON.stringify(inputs));
for(let f=0;f<6600;f++){
 const p=s.locals[0];
 frame({x:Math.sign(p.x-s.x),y:Math.sign(s.z-p.z)});
}
assert(contact);
console.log('OK voisin, seuil, cuisine, établi, lit, reprise, deux sorties, 6600 trames de contact.');
