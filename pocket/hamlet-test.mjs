// node hamlet-test.mjs : the village can be rebuilt on any seed, in both languages, and never has to be.
import assert from 'node:assert/strict';
import {create,step,solve,hud,template} from './worlds/village.js';
import {compile} from './worlds/catalog.js';
import {pilot} from './worlds/prove.js';
const still={x:0,y:0,a:false,b:false};
assert.equal('build' in create({...template,id:'village'}),false,'A village that never asked for it keeps the exact same state');
let runs=0;
for(const build of [false,true])for(const alternate of [false,true])for(const difficulty of [1,2,3])for(const seed of [317,1,2,3,77,521,4021]){
 const c={...template,id:'village',trait:'agile',difficulty,seed,lang:seed%2?'en':'fr',rules:build?{build:'on'}:{}},s=create(c);let n=0;
 for(;s.status==='playing'&&n<40000;n++)step(s,{...still,...solve(s,c,alternate)},c);
 const where=[build?'build':'plain',alternate,difficulty,seed].join(' ');runs++;
 assert.equal(s.status,'won',where);
 if(build){assert(s.build.sites.every(q=>q.step===3),where);assert(hud(s,c).recap,where)}
}
for(const peace of [false,true]){
 const c=compile({mode:'library',name:'Hamlet',projectId:'hamlet',lang:'en',missions:[{id:'village',rules:{build:'on'}}]}).games[0],r=await pilot(c,{peace});
 assert(r.won&&r.restored,JSON.stringify(r));assert(r.built>=3);
}
console.log('HAMLET OK ·',runs,'villages');
