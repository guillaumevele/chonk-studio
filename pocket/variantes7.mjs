import {compile} from './worlds/catalog.js';
import {saveKey,render} from './worlds/render.js';
import {progress} from './worlds/progress.js';
import * as stop from './worlds/escale.js';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const shape={mode:'library',name:'Garage'};
const m=turbo=>({id:'race',seed:533,difficulty:2,rules:{turbo}});
const game=compile({...shape,missions:[m(1),m(3)]});
assert.deepEqual(game.games.map(g=>g.rules.turbo),[1,3]);
assert.throws(()=>compile({...shape,missions:[m(1),{...m(1),title:'Autre nom'}]}),/Même parcours/);
const rpg=workbench=>({id:'rpg',episode:{biome:'harbor',workbench}});
assert.deepEqual(compile({...shape,missions:[rpg(false),rpg(true)]}).games.map(g=>g.saga.workbench),[false,true]);
assert.throws(()=>compile({...shape,missions:[rpg(false),rpg(false)]}),/Même parcours/);
const story=compile(JSON.parse(read('roman-long.json')));
const book=JSON.parse((await render(story)).match(/id="project"[^>]+>(.*?)<\/script>/s)[1]);
const prior='pocket.u1.'+saveKey(story,1,1),key=saveKey(story);
assert.equal('pocket.u1.'+book.upgradeKey,prior);
assert.notEqual(saveKey(story,1,1),key);
const original=JSON.stringify({index:1,levels:{
 0:{won:true,keepsake:true,paths:['main','alt'],last:{fin:'main'},history:[[20200,31]]},
 1:{from:0,history:[[20200,74]]}
},alternates:{'0-1':[[20200,17]],'1-0':[[20200,19]]}});
const mem=new Map([[prior,original]]),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)},notes=[];
const load=()=>progress(book,key,t=>notes.push(t),storage);
const a=load();
assert.equal(a.initial,1);assert(a.get(0).won&&a.get(0).keepsake);
assert.deepEqual(a.get(0).paths,['main','alt']);assert(!a.setup(0,stop).resumed);
assert.deepEqual(a.get(1).history,[[20200,74]]);
assert.equal(mem.get(prior),original);
const data=JSON.parse(mem.get('pocket.u1.'+key));
assert.deepEqual(data.alternates,{'1-0':[[20200,19]]});
assert.equal(notes.length,1);load();assert.equal(notes.length,1);
console.log('OK deux turbos, vrai doublon refusé et migration VI vers VII, historique, carnet et chemins conservés.');
