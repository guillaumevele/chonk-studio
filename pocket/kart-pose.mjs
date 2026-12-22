import * as T from 'three';
import {view,create} from './worlds/race.js';
import {actor,animate} from './worlds/actor.js';
import assert from 'node:assert/strict';
// No rasterization. Exercise real scene transforms. Canvas stubs cover only painted textures.
globalThis.matchMedia=()=>({matches:false});
globalThis.Path2D=class {};
const gradient=()=>({addColorStop(){}});
globalThis.document={createElement:()=>({getContext:()=>({
  scale(){},translate(){},fillRect(){},stroke(){},beginPath(){},arc(){},roundRect(){},fill(){},
  createLinearGradient:gradient,createRadialGradient:gradient
})})};
const vector=(...v)=>new T.Vector3(...v);
const grid=[[0,1.42,.12],[.8,.29,-.92],[-.8,.29,-.92],[0,.2,-1.47],[0,1.19,.97]];
const samples=[],resume=[];
for(const [i,seed] of [247,521,733,1,2147483647,19].entries()){
 const c={id:'race',color:['#e54224','#ff9d14','#37d7c9'][i%3],seed,rules:{circuit:i%3+1}};
 const s=create(c),scene=new T.Scene(),hero=actor('pilot',c.color);
 const paint=view({scene,hero,THREE:T,c}),car=hero.parent;
 const project=()=>{
   const {camera}=paint(s,4.1,0,'cover');
   animate(hero,0,4.1);
   scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   const coords=grid.map(p=>vector(...p).applyMatrix4(car.matrixWorld).project(camera)).map(p=>[(p.x+1)*480,(1-p.y)*300]);
   return coords;
 };
 const before=project();samples.push(before);
 Object.assign(s,{d:277,x:3.94,turn:.7,v:27.5,rear:true,kart:false,dialog:null});
 const state=JSON.stringify(s);
 resume.push(project());
 assert.equal(JSON.stringify(s),state);
 const {camera}=paint(s,4.2,0,'play');
 assert(camera.up.distanceTo(vector(0,1,0))<1e-7);
}
const gap=arr=>Math.max(...arr.flatMap(a=>a.map(([x,y],j)=>Math.hypot(x-samples[0][j][0],y-samples[0][j][1]))));
console.log('Projection 960x600',JSON.stringify({centres:samples.slice(0,3).map(p=>p[0]),maxPx:gap(samples),maxResumePx:gap(resume)}));
assert(gap(samples)<.05,'Cover orientation depends on road grade');
assert(gap(resume)<.05,'An ongoing race moved the garage pose');
