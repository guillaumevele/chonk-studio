import {compile,switches} from './worlds/catalog.js';
import {saveKey} from './worlds/render.js';
import assert from 'node:assert/strict';
for(const [id,name] of Object.entries({village:'climate',race:'turbo',swim:'current',brawl:'supplies',pulse:'volley'})){
 const m=await import('./worlds/'+id+'.js');
 assert.deepEqual(switches[id],[name]);
 const report=[];
 for(const n of [1,2,3]){
  const game=compile({mode:'library',name:id,missions:[{id,rules:{[name]:n}}]});
  const c=game.games[0],s=m.create(c);
  let sample='';
  for(let f=0;f<10800&&s.status==='playing';f++){
    const u=m.solve(s,c,false);
    m.step(s,{x:0,y:0,a:false,b:false,...u},c);
    if(f%30===0)sample+=JSON.stringify([s.weather,s.day,s.hp,s.taken,s.boost,s.y,s.supplies,s.warn?.fan]);
  }
  assert.equal(s.status,'won',id+' '+n);
  report.push({key:saveKey(game),sample});
 }
 assert.equal(new Set(report.map(x=>x.key)).size,3);
 assert(new Set(report.map(x=>x.sample)).size>=2,'Réglage sans effet '+id);
 assert.throws(()=>compile({mode:'library',name:id,missions:[{id,rules:{[name]:4}}]}));
 console.log(id,name,'OK');
}
