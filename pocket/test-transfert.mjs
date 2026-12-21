import assert from 'node:assert/strict';
import {compile} from './worlds/catalog.js';
import {render,saveKey} from './worlds/render.js';
import {progress} from './worlds/progress.js';
import {expand} from './worlds/expand.js';
import {variants} from './worlds/prove.js';
import {readFileSync as read} from 'node:fs';
import * as bloom from './worlds/bloom.js';
const p={name:'Les îles',mode:'campaign',projectId:'iles',missions:[
 {id:'soar',routes:[{to:2,when:'main',label:'La montagne',gift:'agile'},{to:3,when:'alt',label:'Le vallon',gift:'swift'}]},
 {id:'forge',routes:[{to:3,label:'Descendre',gift:'steady'}]},
 {id:'bloom'}]};
const project=expand(p,{before:[1,3]});
assert.deepEqual(project.prior.slots.map(t=>t.at),[1,2,4]);
assert.equal(project.projectId,p.projectId);
const original=compile(p);
const key=saveKey(original),mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
const notes=[],load=c=>progress(c,saveKey(c),m=>notes.push(m),storage);
const prior=load(original);
const fake={create:()=>({status:'playing'})};
function win(store,i,fin){
 const episode=store.setup(i,fake);
 Object.assign(episode.state,{status:'won',fin});
 episode.checkpoint();
}
win(prior,0,'main');prior.open(1,0);win(prior,1,'main');prior.open(2,1);
const side=prior.setup(2,bloom);
for(let f=0;f<31;f++){
 const u={x:-1,y:0,a:false,b:false};
 side.append(u);bloom.step(side.state,u,side.c);
}
side.checkpoint();
win(prior,0,'alt');prior.open(2,0);
const run=prior.setup(2,bloom);
for(let f=0;f<80;f++){
 const u={x:1,y:0,a:false,b:false};
 run.append(u);bloom.step(run.state,u,run.c);
}
run.checkpoint();
const source=mem.get('pocket.u1.'+key);
const book=async p=>JSON.parse((await render(compile(p))).match(/<script type="application\/json" id="project"[^>]+>(.*?)<\/script>/s)[1]);
const c=await book(project);
assert.deepEqual(variants(c,4).sort(),['steady','swift']);
const after=load(c);
assert.equal(after.initial,4);
assert(!after.get(3).won);assert(after.accessible(3));assert(after.accessible(4));assert(!after.accessible(2));
const restored=after.setup(4,bloom);
assert(restored.resumed);assert.deepEqual(restored.state,run.state);assert.equal(restored.c.trait,'swift');
assert.equal(load(c).initial,4);assert.equal(notes.length,1);
assert.equal(mem.get('pocket.u1.'+key),source);
assert.equal(load(original).initial,2);
win(after,1,'main');after.open(2,1);win(after,2,'alt');after.open(3,2);win(after,3,'main');after.open(4,3);
assert.deepEqual(load(c).setup(4,bloom).state,side.state);
win(after,1,'alt');after.open(3,1);win(after,3,'main');after.open(4,3);
assert.deepEqual(load(c).setup(4,bloom).state,run.state);
assert.equal(mem.get('pocket.u1.'+key),source);
mem.clear();
const fresh=load(c);
assert(!fresh.accessible(1));
win(fresh,0,'main');fresh.open(1,0);win(fresh,1,'main');fresh.open(2,1);win(fresh,2,'alt');fresh.open(3,2);
win(fresh,3,'main');fresh.open(4,3);
assert.equal(load(c).setup(4,bloom).c.trait,'steady');
win(fresh,1,'alt');fresh.open(3,1);win(fresh,3,'main');fresh.open(4,3);
assert.equal(load(c).setup(4,bloom).c.trait,'swift');
const changed=structuredClone(project);changed.missions[4].seed=777;
mem.clear();mem.set('pocket.u1.'+key,source);
const updated=load(await book(changed));
assert.equal(updated.initial,4);assert(updated.get(1).won);assert(!updated.setup(4,bloom).resumed);
const demo=expand();assert.equal(demo.prior.key,saveKey(compile(JSON.parse(read('roman-v.json')))));
assert.throws(()=>expand(demo));
const doubled=expand(project);
assert.equal(doubled.missions.length,10);
assert.equal(new Set(doubled.missions.filter(m=>m.id==='escale').map(m=>m.seed)).size,7);
console.log('Transfert OK. Sauvegarde antérieure, victoire, reprise exacte, deux traits convergents, révision, nouvelle partie, mémoire intacte.');
