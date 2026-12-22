import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {powers} from './race-hud.js';

// The same enamel badge on every side, with the inventory icon baked once.
function enamel(T,tone,shape){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 function tile(inset,radius,fill){
   ctx.beginPath();ctx.roundRect(inset,inset,256-2*inset,256-2*inset,radius);
   ctx.fillStyle=fill;ctx.fill();
 }
 const ink='#14203b';
 tile(0,0,tone);
 tile(7,28,ink);
 tile(14,24,tone);
 // A pale insert keeps the navy glyph readable after mipmapping.
 tile(35,21,'#fffbea');
 const gloss=ctx.createLinearGradient(0,0,96,256);
 for(const [at,col] of [[0,'#ffffff'],[.43,'#ffffffb0'],[.44,tone+'24'],[1,tone+'98']])gloss.addColorStop(at,col);
 tile(35,21,gloss);
 ctx.scale(8,8);ctx.translate(4,4);
 ctx.strokeStyle=ink;ctx.lineWidth=3.1;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(new Path2D(shape));
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshPhongMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.48,
   color:0xb6b8bf,specular:0x878d97,shininess:24,flatShading:true});
}

function beacon(T,tone){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),glow=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [t,col] of [[0,'#110e2ed9'],[.46,'#10182b90'],[.54,tone+'77'],[.59,tone],[.62,tone+'60'],[1,tone+'00']])glow.addColorStop(t,col);
 ctx.fillStyle=glow;ctx.fillRect(0,0,128,128);
 // Four short reflections on the outer edge of the landing ring.
 ctx.strokeStyle=tone;ctx.lineWidth=5;
 for(let i=0;i<4;i++){
   const angle=i*Math.PI/2;
   ctx.beginPath();ctx.arc(64,64,46,angle-.34,angle+.34);ctx.stroke();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
}

export function raceCrates(T,scene,road){
 const {sin,cos,PI}=Math;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const hull=new RoundedBoxGeometry(1.63,1.63,1.63,1,.21);
 const plane=new T.PlaneGeometry(3.55,3.55);
 const badges=Object.fromEntries(Object.entries(powers).map(([id,[,tone,shape]])=>
   [id,[enamel(T,tone,shape),beacon(T,tone)]]));
 // Two boxes at most in 112 m. A deck can end and start with the same power.
 const slots=Object.fromEntries(Object.entries(badges).map(([kind,[mat,base]])=>[kind,Array.from({length:2},()=>{
   const cube=new T.Mesh(hull,mat),pool=new T.Mesh(plane,base);
   scene.add(cube,pool);
   return {cube,pool};
 })]));
 const all=Object.values(slots).flat();
 const shard=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),28);
 shard.frustumCulled=false;scene.add(shard);
 const tmp=new T.Object3D(),color=new T.Color();
 let kind;
 return (s,cover)=>{
   const still=motion.matches,sign=s.rear?-1:1;
   for(const {cube,pool} of all)cube.visible=pool.visible=false;
   if(!cover)for(const b of s.boxes){
     const delta=(b.d-s.d)*sign;
     if(b.open||delta<0||delta>=112)continue;
     const pair=slots[b.kind],{cube,pool}=pair[pair[0].cube.visible?1:0];
     const p=road(b.d,b.lane),q=road(b.d+1,b.lane);
     const phase=s.age*2.35+b.d*.071;
     const lift=still?0:.095*sin(phase);
     cube.visible=pool.visible=true;
     cube.position.set(p.x,p.y+1.36+lift,p.z);
     cube.rotation.set(still?0:.09*cos(phase),p.yaw+.235+(still?0:.31*sin(.67*phase)),still?0:.068*sin(phase),'YXZ');
     pool.position.set(p.x,p.y+.043,p.z);
     pool.rotation.set(Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z))-PI/2,p.yaw,0,'YXZ');
     pool.scale.setScalar(1-lift*.45);
   }
   const hit=s.burst,f=hit?s.age-hit.t:1;
   shard.visible=!cover&&!still&&f>=0&&f<.39;
   if(!shard.visible)return;
   if(kind!==hit.kind){
     kind=hit.kind;
     for(let i=0;i<shard.count;i++)shard.setColorAt(i,color.set(i%4<2?powers[kind][1]:0xfffaeb));
     shard.instanceColor.needsUpdate=true;
   }
   // The shards split into two fans around the car, then lose height and size.
   const p=road(hit.d,hit.lane),u=f/.39,fade=1-u*u;
   for(let i=0;i<shard.count;i++){
     const side=i%2?1:-1,r=1-(1-u)**2;
     const dx=side*(.57+r*(1.12+(i%7)*.32)),dz=cos(i*7)*(.48+f*4)-f*19;
     const dy=Math.max(.08,.98+sin(i*4)*.43+f*(1+i%8)-18*f*f);
     tmp.position.set(p.x+dx*cos(p.yaw)+dz*sin(p.yaw),p.y+dy,p.z+dz*cos(p.yaw)-dx*sin(p.yaw));
     tmp.rotation.set(f*7+i,p.yaw+side*(.7+f*5),i+side*f*8,'YXZ');
     tmp.scale.set(.075+.04*(i%3),.085,.18+.12*(i%2)).multiplyScalar(fade);
     tmp.updateMatrix();shard.setMatrixAt(i,tmp.matrix);
   }
   shard.instanceMatrix.needsUpdate=true;
 };
}
