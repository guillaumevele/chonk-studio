import {lap,track} from './worlds/circuits.js';
import assert from 'node:assert/strict';
for (const id of [1,2,3]){
 let cmax=0,smin=10,smax=0;
 for(const seed of [1,247,340,2147483647,...Array.from({length:47},(_,j)=>j*977+3)]){
   for(let i=-1;i<lap*2;i++){
    const p=track(i*.5,seed,id),b=track(i*.5+.5,seed,id);
    const step=Math.hypot(b.x-p.x,b.z-p.z)*2;
    smin=Math.min(smin,step);smax=Math.max(smax,step);cmax=Math.max(cmax,Math.abs(p.curve));
    assert.deepEqual(p,track(i*.5+lap,seed,id));assert(p.y>0);
   }
 }
 console.log(id,{cmax,smin,smax});
 assert(smin>.999&&smax<1.001);assert(cmax<.07);
}
