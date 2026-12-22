import {strict as assert} from 'node:assert';
import {compile} from './worlds/catalog.js';
import * as flight from './worlds/soar.js';
import {progress} from './worlds/progress.js';
import {scoreVol} from './worlds/podium.js';
const neutral={a:false,b:false,x:0,y:0};
let routes=0,restores=0;
for(const difficulty of [1,2,3])for(const wind of [1,2,3])for(const alt of [false,true]){
  const book=compile({mode:'library',name:'Vol',missions:[{id:'soar',difficulty,rules:{wind}}]});
  const c=book.games[0];
  const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const resume=()=>progress(book,'flight',m=>{throw Error(m)},storage).setup(0,flight);
  let live=resume(),s=live.state;
  const advance=u=>{flight.step(s,u,c);live.append(u)};
  advance({...neutral,loop:true});
  assert.equal(s.loop,null,'no loop on takeoff');
  let peak=0,inverted=false;
  for(let f=0;f<7200&&s.status==='playing';f++){
    const u=flight.solve(s,c,alt);
    if(!s.stage&&s.d>=(s.index?s.gates[s.index-1][0]:0)+62)u.loop=true;
    advance(u);
    if(s.loop){
      peak=Math.max(peak,s.y-s.loop.y);
      if(Math.cos(s.pitch)<-.98)inverted=true;
      if(s.loop.tick===79){
        live.checkpoint();live=resume();assert.deepEqual(live.state,s);s=live.state;restores++;
      }
    }
  }
  assert.equal(s.loops,3);
  assert(peak>17&&inverted);assert.equal(s.status,'won');assert.equal(s.fin,alt?'alt':'main');
  assert.equal(s.misses,0);assert.equal(scoreVol(s)-scoreVol({...s,loops:0}),900);routes++;
  const edge=flight.create(c);edge.d=edge.gates[0][0]-18;flight.step(edge,{...neutral,loop:true},c);
  assert.equal(edge.loop,null);assert.equal(edge.loops,0);
}
console.log({routes,restores,loops:3,bonus:900});
// Camera projection at the two speed limits. Check both wings throughout the loop.
import * as T from 'three';
{
  const c=compile({mode:'library',name:'Vol',missions:[{id:'soar'}]}).games[0];
  const scene=new T.Scene(),hero=new T.Group();
  const draw=flight.view({scene,hero,THREE:T,c});
  const project=(s)=>{
    const cam=draw(s,s.time,1/60,'play').camera;
    cam.updateMatrixWorld();hero.parent.updateMatrixWorld();
    const span=cam.projectionMatrix.elements[5]/-hero.parent.position.clone().applyMatrix4(cam.matrixWorldInverse).z;
    const tips=[-5.36,5.36].map(x=>new T.Vector3(x,.37,-.5).applyMatrix4(hero.parent.matrixWorld).project(cam));
    return {span,extent:Math.max(...tips.flatMap(t=>[Math.abs(t.x),Math.abs(t.y)])),fov:cam.fov};
  };
  let minCrown=1,maxExtent=0,joins=0;
  for(const speed of [13,39])for(const x of [-14,14]){
    const s={...flight.create(c),x,y:9,d:60,speed};
    const start=project(s);
    for(let i=1;i<=192;i++){
      flight.step(s,{...neutral,loop:i===1},c);
      const frame=project(s);
      if(i===96)minCrown=Math.min(minCrown,frame.span/start.span);
      maxExtent=Math.max(maxExtent,frame.extent);
      if(i===192){assert(!s.loop);assert(Math.abs(frame.span-start.span)<1e-6);joins++}
    }
  }
  console.log({minCrown,maxExtent,joins});
  assert(minCrown>=.68,'The plane should stay legible at the top of the loop');
  assert(maxExtent<.98,'A wing left the frame');
}

// Ribbon clearance on the return to chase view, including reduced motion.
{
  const {view,create,step,template}=flight;
  const scene=new T.Scene(),hero=new T.Group(),c={...template,difficulty:2}
  const reduce={matches:false}
  const original=globalThis.matchMedia;
  globalThis.matchMedia=()=>reduce;
  try {
  const paint=view({scene,hero,THREE:T,c})
  const strips=scene.children.filter(m=>m.isMesh&&m.geometry.attributes.color?.itemSize===4)
  assert.equal(strips.length,2)
  const v=()=>new T.Vector3()
  let width=0,frames=0,kept=0
  for(const x of [-10,10])for(const speed of [13,39])for(const low of [false,true]){
   reduce.matches=low
   const s={...create(c),x,y:9,d:60,speed}
   for(let i=1;i<=192;i++){
    step(s,{x:0,y:0,a:false,b:false,loop:i===1},c)
    const cam=paint(s,s.time,1/60,'play').camera
    cam.updateMatrixWorld()
    if(low||i===192){assert.equal(cam.zoom,1);assert(strips.every(m=>!m.visible));continue}
    if(i>=147)frames++
    for(const m of strips){
     const {position:p,color}=m.geometry.attributes
     for(let j=0;j<=m.geometry.drawRange.count/24;j++){
      const a=5*j
      if(color.getW(a+2)*m.material.opacity<.01)continue
      if(i===96)kept++
      const u=v().fromBufferAttribute(p,a).project(cam)
      const w=v().fromBufferAttribute(p,a+4).project(cam)
      if(Math.abs(u.x)>1.1||Math.abs(u.y)>1.1||u.z>1||u.z<0)continue
      width=Math.max(width,175*Math.hypot(u.x-w.x,(u.y-w.y)/1.6))
     }
    }
   }
  }
  console.log({width,frames,kept})
  assert(width<12&&kept>100)
  }finally{
    if(original===undefined)delete globalThis.matchMedia;
    else globalThis.matchMedia=original;
  }
}
