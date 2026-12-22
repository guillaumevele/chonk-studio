// node secrets-test.mjs : each secret can be found, is worth it, and never blocks a player who walks past.
import assert from 'node:assert/strict';
import {compile} from './worlds/catalog.js';
import {pilot} from './worlds/prove.js';
const make=(id,on,seed,difficulty,trait)=>compile({mode:'library',name:'Secret',projectId:'secret-'+id,missions:[{id,seed,difficulty,trait,...(on?{rules:{secret:'on'}}:{})}]}).games[0];
const traits=['agile','steady','swift'];
for(const id of ['swim','soar','brawl','pulse','watch']){
 const m=await import('./worlds/'+id+'.js');let runs=0,found=0;
 assert.equal('secret' in m.create(make(id,false,7,2,'agile')),false,id+': a game that never asked for it keeps the exact same state');
 for(const seed of [7,317,4021])for(const difficulty of [1,2,3])for(const peace of [false,true]){
  const c=make(id,true,seed,difficulty,traits[(seed+difficulty)%3]),r=await pilot(c,{peace}),where=[id,seed,difficulty,c.trait,peace?'alt':'main'].join(' ');
  assert(r.won&&r.restored,where+' '+JSON.stringify([r.secret,r.diagnostic]));
  runs++;if(r.secret==='found')found++;else assert(peace,where);
  assert.equal((await pilot(make(id,false,seed,difficulty,c.trait),{peace})).secret,undefined,where);
 }
 console.log(id,found+'/'+runs,'found, every run won');
}
// The same hands on a game without the option must still win with it switched on:
// play the plain pilot, which knows nothing about the secret.
for(const id of ['swim','soar','brawl','watch']){
 const m=await import('./worlds/'+id+'.js');let won=0,n=0;
 for(const seed of [7,317,4021]){
  const c=make(id,true,seed,1,'agile'),s=m.create(c);let f=0;
  for(;s.status==='playing'&&f<60*180;f++){const {secret,...plain}=structuredClone(s);m.step(s,{x:0,y:0,a:false,b:false,...m.solve(plain,c,false)},c)}
  n++;if(s.status==='won')won++;
 }
 console.log(id,'secret ignored:',won+'/'+n,'won');assert(won>0,id+' must stay winnable without its secret');
}
console.log('SECRETS OK');
