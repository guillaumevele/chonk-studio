// Nothing may hang in mid-air by accident. This walks a whole mission with the
// pilot, looks under every character at each sample and asks one question: what
// is holding you up? A pose that belongs in the air (a flap, a leap, a stroke)
// is an answer. So is a surface under the soles. Anything else is reported.
import * as T from 'three';
import {actor,animate} from './actor.js';
import {pilot} from './prove.js';
const airborne=new Set(['fly','leap','swim']);
// Engines seen from the side, where a gap under a foot is plain to the eye.
export const sideOn=['fog','fold','reef','beat','moon','echo','tide'];
let open=0;
function paper(){
 if(open)return open++,close;
 if(globalThis.document)return ()=>{};
 open=1;
 const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>pen}),fonts:{ready:Promise.resolve()}};
 return close;
}
// Two exports may run at once: the last one out puts the page away.
function close(){if(!--open)delete globalThis.document}
export async function grounding(c,{samples=48,peace=false}={}){
 if(!sideOn.includes(c.id))return {id:c.id,checked:false,reason:c.id==='crossing'?'Drawn with page elements this check can’t build. Look with world_preview.':'Seen from above or behind: this check covers side-on worlds.'};
 const restore=paper();
 try{
  const m=await import('./'+c.id+'.js'),run=await pilot(c,{record:true,peace}),s=m.create(c);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,7.5,-7.5,.1,400),key=new T.DirectionalLight();
  camera.position.set(0,0,45);key.position.set(-5,9,7);scene.add(key);
  const hero=actor(c.kind,c.color,null);scene.add(hero);
  const draw=m.view({scene,camera,hero,actor,THREE:T,c,lights(){},release(){}});
  const people=[],solid=[];
  const walk=(o,inside)=>{const person=o.userData.pose!==undefined;if(person)people.push(o);if(o.isMesh&&!inside&&!person&&!o.material.transparent&&!o.material.isShaderMaterial)solid.push(o);for(const k of o.children)walk(k,inside||person)};
  walk(scene,false);
  const ray=new T.Raycaster(),down=new T.Vector3(),up=new T.Vector3(),q=new T.Quaternion(),at=new T.Vector3(),found=new Map();
  const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
  // Props: something must touch each one below, above, behind or beside it.
  const loose=[];draw(s,s.time,0,'play');scene.updateMatrixWorld(true);
  const m4=new T.Matrix4(),box=new T.Box3(),mid=new T.Vector3(),size3=new T.Vector3(),probe=(o,d,far,own,slot)=>{ray.set(o,d);ray.far=far;return ray.intersectObjects(solid.filter(shown),false).some(h=>h.object!==own||h.instanceId!==slot)};
  const D=[[0,-1,0],[0,1,0],[0,0,-1],[1,0,0],[-1,0,0],[0,0,1]].map(d=>new T.Vector3(...d));
  for(const {mesh,code,air} of scene.userData.placed||[]){
   if(air)continue;
   mesh.geometry.computeBoundingBox();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m4);m4.premultiply(mesh.matrixWorld);box.copy(mesh.geometry.boundingBox).applyMatrix4(m4);box.getCenter(mid);box.getSize(size3);
    // Out of the frame, nobody can see what holds it.
    if(mid.y<-6.3||size3.y<.12||Math.abs(mid.x-camera.position.x)-size3.x/2>12.5)continue;
    let held=false;
    for(const [k,d] of D.entries()){const half=[size3.y,size3.y,size3.z,size3.x,size3.x,size3.z][k]/2;
     for(const u of [0,-.42,.42])for(const w of [0,-.35,.35]){if(held)break;const o=mid.clone();if(k<2){o.x+=u*size3.x;o.z+=w*size3.z}else if(k===2||k===5){o.x+=u*size3.x;o.y+=w*size3.y}else{o.y+=u*size3.y;o.z+=w*size3.z}held=probe(o,d,half+(k===2?.9:.22),mesh,i)}}
    if(!held)loose.push({x:Math.round(mid.x*10)/10,y:Math.round(mid.y*10)/10,z:Math.round(mid.z*10)/10,code:String(code).slice(0,60)});
   }
  }
  const every=Math.max(1,Math.floor(run.frames.length/samples));let looks=0;
  for(let i=0;i<run.frames.length;i++){
   m.step(s,run.frames[i],c);draw(s,s.time,1/60,'play');
   if(i%every&&i!==run.frames.length-1)continue;
   scene.updateMatrixWorld(true);
   for(const [n,who] of people.entries()){
    if(!shown(who)||airborne.has(who.userData.pose))continue;
    who.getWorldPosition(at);if(Math.abs(at.x-camera.position.x)>12.5)continue;
    looks++;const size=who.getWorldScale(new T.Vector3()).y,foot=(who.userData.foot??0)*size;let gap=Infinity;
    // Gravity follows the character: some worlds are walked upside down.
    up.set(0,1,0).applyQuaternion(who.getWorldQuaternion(q)).setX(0).setZ(0);up.y=up.y<0?-1:1;down.copy(up).negate();const sole=at.y+up.y*foot;
    // A side view flattens depth: a support slightly behind still reads as one.
    for(const z of [0,-.45,.45,-1,1])for(const x of [0,-.22,.22]){
     ray.set(new T.Vector3(at.x+x*size,sole+up.y*.32,at.z+z),down);ray.far=9;
     const hit=ray.intersectObjects(solid.filter(shown),false)[0];if(hit)gap=Math.min(gap,Math.abs(sole-hit.point.y));
     if(gap<.16)break;
    }
    if(gap>.16){const name=who===hero?'hero':who.name||'friend '+n,old=found.get(name);if(!old||gap>old.gap)found.set(name,{who:name,pose:who.userData.pose,second:Math.round(s.time*10)/10,stage:s.stage,gap:gap===Infinity?null:Math.round(gap*100)/100,times:(old?.times||0)+1});else old.times++}
   }
  }
  // One frame on the lip of a slope is a rounding of the ground, not a flight.
  for(const [k,f] of found)if(f.times<3&&f.gap!==null&&f.gap<.4)found.delete(k);
  return {id:c.id,checked:true,passed:!found.size&&!loose.length,looks,props:(scene.userData.placed||[]).reduce((n,p)=>n+p.mesh.count,0),loose,floating:[...found.values()]};
 }finally{restore()}
}
// One verdict per mission, in the order of the project.
export async function staging(config){
 const list=[];for(const [i,c] of config.games.entries())list.push({mission:i+1,...await grounding(c)});
 return list;
}
